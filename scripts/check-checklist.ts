/**
 * The part of the review checklist in CONTRIBUTING.md that a program can decide, for every recipe
 * of every package. What is left of the checklist is a reviewer's: whether a recipe is one thing,
 * whether its messages help, whether its defaults are the common practice.
 *
 *   provider-in-id        a recipe that declares one provider names it in its id, and an id that
 *                         names a provider belongs to a recipe that declares that provider alone;
 *   runtime-dependencies  a package has no dependency at run time but the SDK;
 *   runtime-imports       recipe code imports from the SDK and from files of its own package;
 *   id-version            no part of an id is a version number;
 *   description           a recipe has a description, and it is not its title again;
 *   param-default         every parameter has a default;
 *   deterministic         recipe code reads no wall clock, no randomness, no environment, and
 *                         reaches for no network or file but through `ctx`;
 *   test-pass, test-fail  the recipe's test has a case that passes and a case that fails;
 *   test-not-applicable   and, when the recipe says what it applies to, a case that is `not_applicable`.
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
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

const root = resolve(import.meta.dir, "..");
const packagesDir = join(root, "packages");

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
] as const;
type Rule = (typeof RULES)[number];

/** The providers a recipe can declare, as an id spells them. */
const PROVIDERS = ["github", "azure-devops"];
/** What recipe code may import: the SDK without its test helpers, and files of its own package. */
const SDK_IMPORTS = new Set(["@lanterna-rubra/sdk", "@lanterna-rubra/sdk/parsers"]);
const SDK = "@lanterna-rubra/sdk";
/** What recipe code may use of the runtime: parsers, which answer the same for the same text. */
const BUN_ALLOWED = new Set(["JSONC", "TOML", "YAML", "semver"]);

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

interface Manifest {
  id: string;
  title: string;
  description: string;
  providers: string[];
  /** Whether the recipe says which repositories it is about. */
  appliesTo: boolean;
  /** The parameters that have no default, by name. */
  withoutDefault: string[];
}

const isFields = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const list = (value: unknown): string[] => (Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : []);
const directories = (dir: string): string[] =>
  readdirSync(dir)
    .filter((entry) => statSync(join(dir, entry)).isDirectory())
    .sort();

/** What a declarative recipe says of itself. */
async function declarative(file: string): Promise<Manifest> {
  const parsed: unknown = Bun.YAML.parse(await Bun.file(file).text());
  const metadata = isFields(parsed) && isFields(parsed.metadata) ? parsed.metadata : {};
  const spec = isFields(parsed) && isFields(parsed.spec) ? parsed.spec : {};
  const params = isFields(spec.params) ? spec.params : {};
  return {
    id: text(metadata.id),
    title: text(metadata.title),
    description: text(metadata.description),
    providers: list(spec.providers),
    appliesTo: spec.appliesTo !== undefined,
    withoutDefault: Object.keys(params).filter((name) => !isFields(params[name]) || params[name].default === undefined),
  };
}

/** What a code recipe says of itself: the recipe its module exports, as the engine loads it. */
async function coded(file: string): Promise<Manifest> {
  const module: unknown = await import(file);
  const recipe = isFields(module) && isFields(module.default) ? module.default : {};
  // The parameters are a Zod object. One that accepts nothing and answers with a value has a default.
  const shape = isFields(recipe.params) && isFields(recipe.params.shape) ? recipe.params.shape : {};
  const withoutDefault = Object.keys(shape).filter((name) => {
    const schema = shape[name] as { safeParse?: (value: unknown) => { success: boolean; data?: unknown } };
    const parsed = schema.safeParse?.(undefined);
    return parsed === undefined || !parsed.success || parsed.data === undefined;
  });
  return {
    id: text(recipe.id),
    title: text(recipe.title),
    description: text(recipe.description),
    providers: list(recipe.providers),
    appliesTo: recipe.appliesTo !== undefined,
    withoutDefault,
  };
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
function manifestProblems(manifest: Manifest): Problem[] {
  const problems: Problem[] = [];
  const named = PROVIDERS.filter((provider) => new RegExp(`(^|-)${provider}(-|$)`).test(manifest.id));
  for (const provider of named) {
    if (manifest.providers.length !== 1 || manifest.providers[0] !== provider)
      problems.push({ rule: "provider-in-id", message: `its id names ${provider}, and it does not declare providers: [${provider}]` });
  }
  const [only] = manifest.providers;
  if (manifest.providers.length === 1 && only !== undefined && !named.includes(only))
    problems.push({ rule: "provider-in-id", message: `it is about ${only} alone, and its id does not say so` });

  const version = manifest.id.split("-").find((part) => /^v?\d+(\.\d+)*$/.test(part));
  if (version !== undefined) problems.push({ rule: "id-version", message: `its id holds a version number, "${version}"` });

  if (manifest.description === "") problems.push({ rule: "description", message: "it has no description" });
  else if (manifest.description === manifest.title) problems.push({ rule: "description", message: "its description is its title again" });

  for (const name of manifest.withoutDefault) problems.push({ rule: "param-default", message: `its parameter ${name} has no default` });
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

for (const subject of existsSync(packagesDir) ? directories(packagesDir) : []) {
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

  const recipesDir = join(packageDir, "recipes");
  const recipeDirs = existsSync(recipesDir) ? directories(recipesDir) : [];
  const code = codeFiles(packageDir);

  for (const id of recipeDirs) {
    const dir = join(recipesDir, id);
    const fail = (message: string) => failures.push(`${subject}: ${id}: ${message}`);
    const file = ["recipe.yml", "recipe.yaml", "recipe.ts"].map((name) => join(dir, name)).find((path) => existsSync(path));
    // A directory without a recipe is `bun run library`'s to report.
    if (file === undefined) continue;
    count++;

    let described: Manifest;
    try {
      described = file.endsWith(".ts") ? await coded(file) : await declarative(file);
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
      ...manifestProblems(described),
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
