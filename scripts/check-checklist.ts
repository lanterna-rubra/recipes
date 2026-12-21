/**
 * The part of the review checklist in CONTRIBUTING.md that a program can decide, for every recipe
 * of every package. What is left of the checklist is a reviewer's: whether a recipe is one thing,
 * whether its messages help, whether its defaults are the common practice.
 *
 *   provider-in-id        a recipe that declares one provider names it in its id or its package
 *                         does in its subject, and a name that names a provider belongs to a
 *                         recipe that declares that provider alone;
 *   runtime-dependencies  a package has no dependency at run time but the SDK;
 *   runtime-imports       recipe code imports from the SDK and from files of its own package;
 *   id-version            no part of an id is a version number;
 *   description           a recipe has a description, and it is not its title again;
 *   param-default         every parameter has a default;
 *   deterministic         recipe code reads no wall clock, no randomness, no environment, and
 *                         reaches for no network or file but through `ctx`;
 *   test-pass, test-fail  the recipe's test has a case that passes and a case that fails;
 *   test-not-applicable   and, when the recipe says what it applies to, a case that is `not_applicable`;
 *   maturity              a recipe that is not yet stable says so with the tag `experimental`, and
 *                         in no other way: a recipe without the tag is stable.
 *
 * A recipe that has a reason to break one of these says so where a reviewer will read it, in a
 * comment in one of its own files:
 *
 *   // checklist: allow test-fail — the recipe only tells what a repository is; it has no failing result
 *
 * The reason is required, and an allowance that allows nothing is a problem itself.
 *
 *   bun run checklist
 */
import { existsSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

import { EXPERIMENTAL, isFields, list, type Manifest, manifestOf, packagesDir, recipesOf, subjects } from "./manifests.ts";

const RULES = [
  "provider-in-id",
  "runtime-dependencies",
  "runtime-imports",
  "id-version",
  "description",
  "param-default",
  "deterministic",
  "test-pass",
  "test-fail",
  "test-not-applicable",
  "maturity",
] as const;
type Rule = (typeof RULES)[number];

/** The providers a recipe can declare, as an id spells them. */
const PROVIDERS = ["github", "azure-devops"];
/** What recipe code may import: the SDK without its test helpers, and files of its own package. */
const SDK_IMPORTS = new Set(["@lanterna-rubra/sdk", "@lanterna-rubra/sdk/parsers"]);
const SDK = "@lanterna-rubra/sdk";
/** What recipe code may use of the runtime: parsers, which answer the same for the same text. */
const BUN_ALLOWED = new Set(["JSONC", "TOML", "YAML", "semver"]);
/** Other words for how settled a recipe is. One word says it, so that the index and a policy's author read one thing. */
const OTHER_MATURITY = /^(stable|unstable|alpha|beta|preview|draft|wip|incubating|experiment|experimental[-_ ]?.+|.+[-_ ]experimental)$/i;

/** What makes a result depend on more than the repository and the parameters, as it reads once comments and types are gone. */
const NOT_DETERMINISTIC: [RegExp, string][] = [
  [/\bDate\.now\b/, "reads the wall clock with Date.now: use ctx.clock"],
  [/\bnew Date\b(?!\s*\(\s*[^)\s])/, "reads the wall clock with new Date(): use ctx.clock"],
  [/\bperformance\.now\b/, "reads a clock with performance.now"],
  [/\bMath\.random\b/, "uses Math.random"],
  [/\bcrypto\.(?:randomUUID|getRandomValues|randomBytes|randomInt)\b/, "uses randomness from crypto"],
  [/\bprocess\./, "reads the process it runs in: nothing outside ctx"],
  [/\bimport\.meta\.(?:env|dir|dirname|path|file|filename|url)\b/, "reads where it runs from: nothing outside ctx"],
  [/(?<![.\w$])fetch\s*\(/, "calls fetch: use ctx.http"],
  [/(?<![.\w$])(?:setTimeout|setInterval)\s*\(/, "waits on a timer"],
];

interface Problem {
  rule: Rule;
  message: string;
}

/** The code a recipe runs: TypeScript that is neither a test nor a fixture. */
const codeFiles = (dir: string): string[] =>
  [...new Bun.Glob("**/*.ts").scanSync({ cwd: dir, onlyFiles: true })]
    .filter((file) => !file.endsWith(".test.ts") && !file.split("/").some((part) => part === "fixtures" || part === "node_modules"))
    .sort();

const transpiler = new Bun.Transpiler({ loader: "ts" });

/** What is wrong with one file of recipe code: where it imports from, and what it reaches for. */
function codeProblems(packageDir: string, file: string, source: string): Problem[] {
  const problems: Problem[] = [];
  const name = relative(packageDir, file);
  for (const imported of transpiler.scanImports(source)) {
    if (imported.path.startsWith(".")) {
      const target = resolve(dirname(file), imported.path);
      if (!target.startsWith(packageDir + sep) || target.split(sep).includes("node_modules"))
        problems.push({ rule: "runtime-imports", message: `${name} imports ${imported.path}, a file outside its package` });
    } else if (!SDK_IMPORTS.has(imported.path)) {
      problems.push({ rule: "runtime-imports", message: `${name} imports ${imported.path}: recipe code imports from ${SDK} alone` });
    }
  }
  // Comments and types are gone from what the transpiler writes, so a comment that names a clock is not one.
  const plain = transpiler.transformSync(source);
  for (const [pattern, what] of NOT_DETERMINISTIC) {
    if (pattern.test(plain)) problems.push({ rule: "deterministic", message: `${name} ${what}` });
  }
  for (const used of new Set([...plain.matchAll(/(?<![.\w$])Bun\.([A-Za-z_$][\w$]*)/g)].map((match) => match[1] ?? ""))) {
    if (!BUN_ALLOWED.has(used))
      problems.push({ rule: "deterministic", message: `${name} uses Bun.${used}: of the runtime, recipe code uses parsers alone` });
  }
  return problems;
}

/** What is wrong with a recipe's test: the results no case of it expects. */
function testProblems(source: string | undefined, manifest: Manifest): Problem[] {
  if (source === undefined) return [];
  const expects = (status: string) => new RegExp(`\\bexpect:\\s*["'\`]${status}["'\`]`).test(source);
  const problems: Problem[] = [];
  if (!expects("pass")) problems.push({ rule: "test-pass", message: 'no case of its test expects "pass"' });
  if (!expects("fail")) problems.push({ rule: "test-fail", message: 'no case of its test expects "fail"' });
  if ((manifest.appliesTo || manifest.providers.length > 0) && !expects("not_applicable")) {
    const why = manifest.appliesTo ? "it declares appliesTo" : "it declares providers";
    problems.push({ rule: "test-not-applicable", message: `${why}, and no case of its test expects "not_applicable"` });
  }
  return problems;
}

/** What a recipe's own description of itself breaks. */
function manifestProblems(manifest: Manifest, subject: string): Problem[] {
  const problems: Problem[] = [];
  // The name a catalog gives the recipe is its package's subject and its id: either may name the provider.
  const named = PROVIDERS.filter((provider) => [subject, manifest.id].some((part) => new RegExp(`(^|-)${provider}(-|$)`).test(part)));
  for (const provider of named) {
    if (manifest.providers.length !== 1 || manifest.providers[0] !== provider)
      problems.push({ rule: "provider-in-id", message: `its name names ${provider}, and it does not declare providers: [${provider}]` });
  }
  const [only] = manifest.providers;
  if (manifest.providers.length === 1 && only !== undefined && !named.includes(only))
    problems.push({ rule: "provider-in-id", message: `it is about ${only} alone, and neither its id nor its package says so` });

  const version = manifest.id.split("-").find((part) => /^v?\d+(\.\d+)*$/.test(part));
  if (version !== undefined) problems.push({ rule: "id-version", message: `its id holds a version number, "${version}"` });

  if (manifest.description === "") problems.push({ rule: "description", message: "it has no description" });
  else if (manifest.description === manifest.title) problems.push({ rule: "description", message: "its description is its title again" });

  for (const name of manifest.withoutDefault) problems.push({ rule: "param-default", message: `its parameter ${name} has no default` });

  for (const tag of manifest.tags) {
    if (tag !== EXPERIMENTAL && (tag.toLowerCase() === EXPERIMENTAL || OTHER_MATURITY.test(tag)))
      problems.push({
        rule: "maturity",
        message: `its tag "${tag}" says how settled it is in a way of its own: a recipe that is not yet stable has the tag ${EXPERIMENTAL}, and a stable one has none`,
      });
  }
  return problems;
}

/** The rules a recipe's files say it may break, each with the reason given. */
function allowances(sources: string[], fail: (message: string) => void): Map<Rule, string> {
  const allowed = new Map<Rule, string>();
  for (const source of sources) {
    for (const match of source.matchAll(/\bchecklist:\s*allow\s+(\S+)[ \t]*(?:[—–:-]+[ \t]*)?(.*)$/gm)) {
      const rule = match[1] as Rule;
      const reason = (match[2] ?? "").replace(/\*\/\s*$/, "").trim();
      if (!RULES.includes(rule)) fail(`"checklist: allow ${rule}" names no rule of the checklist (${RULES.join(", ")})`);
      else if (reason === "") fail(`"checklist: allow ${rule}" gives no reason`);
      else allowed.set(rule, reason);
    }
  }
  return allowed;
}

const failures: string[] = [];
const allowedNotes: string[] = [];
let count = 0;

for (const subject of subjects()) {
  const packageDir = join(packagesDir, subject);

  // The package: nothing is installed beside it at run time but the SDK.
  const manifest = (await Bun.file(join(packageDir, "package.json")).json()) as Record<string, unknown>;
  for (const field of ["dependencies", "optionalDependencies", "bundledDependencies", "bundleDependencies"]) {
    const names = isFields(manifest[field]) ? Object.keys(manifest[field]) : list(manifest[field]);
    if (names.length > 0) failures.push(`${subject}: package.json has ${field} (${names.join(", ")}) [runtime-dependencies]`);
  }
  const peers = isFields(manifest.peerDependencies) ? Object.keys(manifest.peerDependencies) : [];
  for (const peer of peers.filter((name) => name !== SDK))
    failures.push(`${subject}: package.json asks for ${peer} beside ${SDK} [runtime-dependencies]`);

  const recipes = recipesOf(subject);
  const recipeDirs = recipes.map((recipe) => recipe.id);
  const code = codeFiles(packageDir);

  for (const { id, dir, file } of recipes) {
    const fail = (message: string) => failures.push(`${subject}: ${id}: ${message}`);
    count++;

    let described: Manifest;
    try {
      described = await manifestOf(file);
    } catch (error) {
      fail(`could not be read: ${error instanceof Error ? error.message : String(error)}`);
      continue;
    }

    const own = code.filter((path) => path.startsWith(`recipes/${id}/`)).map((path) => join(packageDir, path));
    const sources = new Map<string, string>();
    for (const path of new Set([file, ...own, join(dir, "recipe.test.ts")])) {
      if (existsSync(path)) sources.set(path, await Bun.file(path).text());
    }

    const problems = [
      ...manifestProblems(described, subject),
      ...own.flatMap((path) => codeProblems(packageDir, path, sources.get(path) ?? "")),
      ...testProblems(sources.get(join(dir, "recipe.test.ts")), described),
    ];
    const allowed = allowances([...sources.values()], fail);
    for (const problem of problems) {
      if (!allowed.has(problem.rule)) fail(`${problem.message} [${problem.rule}]`);
    }
    for (const [rule, reason] of allowed) {
      if (problems.some((problem) => problem.rule === rule)) allowedNotes.push(`${subject}: ${id}: ${rule} allowed — ${reason}`);
      else fail(`"checklist: allow ${rule}" allows nothing: the recipe keeps that rule`);
    }
  }

  // Code a package's recipes share, outside the directory of any one of them.
  for (const path of code.filter((entry) => !recipeDirs.some((id) => entry.startsWith(`recipes/${id}/`)))) {
    const absolute = join(packageDir, path);
    for (const problem of codeProblems(packageDir, absolute, await Bun.file(absolute).text()))
      failures.push(`${subject}: ${problem.message} [${problem.rule}]`);
  }
}

for (const note of allowedNotes) console.log(`- ${note}`);
if (failures.length > 0) {
  for (const failure of failures) console.error(`✗ ${failure}`);
  console.error(`\nThe rules are in CONTRIBUTING.md, with how a recipe says why it breaks one.`);
  process.exit(1);
}
console.log(`✓ ${count} recipe${count === 1 ? "" : "s"} against the checklist`);
