/**
 * The library's own rules, on top of what `lr validate` checks in each package:
 *
 *   - a package is a directory `packages/<subject>` named `@lanterna-rubra/recipes-<subject>`;
 *   - `lr validate` has nothing to say about it, warnings included;
 *   - every recipe is a directory `recipes/<id>/` with its test, and its id does not begin with
 *     `<subject>-`: a catalog puts the package's namespace before it, and `docs.docs-…` says it twice;
 *   - every template begins with `<subject>-`;
 *   - no template name appears in two packages, and no id either while the packages still work
 *     with versions of the engine that have no namespaces;
 *   - `.github/CODEOWNERS` names owners for the package, in a line of its own: `/packages/<subject>/`;
 *   - the tests of every package pass.
 *
 * Template names are one set across every package a control repo names, and so are ids for an
 * engine before 0.6, which the packages' SDK range still takes in. A control repo may name any
 * two packages of this library: what the engine refuses there is refused here.
 *
 *   bun run library
 *
 * `lr` is the one this repository installs (`@lanterna-rubra/cli`), or the command in $LR —
 * `LR="bun $PWD/../lanterna-rubra/packages/cli/src/bin.ts"` to check against a checkout: each package
 * runs it from its own directory, so the path is a whole one.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import { parseCodeowners } from "@lanterna-rubra/sdk/parsers";

const root = resolve(import.meta.dir, "..");
const SCOPE = "@lanterna-rubra/recipes-";

interface Validation {
  kind: string;
  valid: boolean;
  recipes: { id: string; origin: string; file: string | null }[];
  issues: { severity: string; code: string; file?: string; message: string }[];
}

function lrCommand(): string[] {
  if (process.env.LR) return process.env.LR.split(" ");
  const installed = Bun.which("lr", { PATH: `${join(root, "node_modules/.bin")}:${process.env.PATH ?? ""}` });
  if (installed) return [installed];
  throw new Error("lr was not found: run `bun install`, or set LR to its command");
}

const lr = lrCommand();
const problems: string[] = [];
const owners = { ids: new Map<string, string>(), templates: new Map<string, string>() };

/** Records the name under its package, and reports it when another package has it already. */
function claim(kind: "ids" | "templates", name: string, subject: string): void {
  const other = owners[kind].get(name);
  if (other !== undefined) problems.push(`${subject}: ${name} is also in packages/${other}`);
  else owners[kind].set(name, subject);
}

/** The owners `.github/CODEOWNERS` names for each pattern, and what is wrong with the file itself. */
const CODEOWNERS = ".github/CODEOWNERS";
const owned = new Map<string, string[]>();
if (existsSync(join(root, CODEOWNERS))) {
  const codeowners = parseCodeowners(await Bun.file(join(root, CODEOWNERS)).text());
  for (const problem of codeowners.problems) problems.push(`${CODEOWNERS}, line ${problem.line}: ${problem.problem}`);
  for (const entry of codeowners.entries) owned.set(entry.pattern, entry.owners);
} else {
  problems.push(`${CODEOWNERS} is missing: every package has named owners`);
}

const packagesDir = join(root, "packages");
const subjects = readdirSync(packagesDir)
  .filter((entry) => statSync(join(packagesDir, entry)).isDirectory())
  .sort();
if (subjects.length === 0) problems.push("packages/ has no package");

for (const subject of subjects) {
  const dir = join(packagesDir, subject);
  const fail = (message: string) => problems.push(`${subject}: ${message}`);

  if (existsSync(join(root, CODEOWNERS)) && (owned.get(`/packages/${subject}/`) ?? []).length === 0)
    fail(`${CODEOWNERS} names no owner for /packages/${subject}/`);

  const manifest = (await Bun.file(join(dir, "package.json")).json()) as { name?: string };
  if (manifest.name !== SCOPE + subject) fail(`package.json name is ${JSON.stringify(manifest.name)}, expected ${SCOPE}${subject}`);

  const validated = Bun.spawnSync([...lr, "validate", "--format", "json"], { cwd: dir, stderr: "pipe" });
  let validation: Validation;
  try {
    validation = JSON.parse(validated.stdout.toString()) as Validation;
  } catch {
    fail(`lr validate did not answer: ${validated.stderr.toString().trim() || `exit code ${validated.exitCode}`}`);
    continue;
  }
  if (validation.kind !== "package") fail(`lr sees a ${validation.kind}, not a package of recipes`);
  for (const issue of validation.issues) fail(`lr validate, ${issue.severity}: ${issue.message}`);

  for (const recipe of validation.recipes.filter((entry) => entry.origin !== "standard")) {
    claim("ids", recipe.id, subject);
    if (recipe.id === subject || recipe.id.startsWith(`${subject}-`))
      fail(`recipe ${recipe.id}: its id names the package's subject, which a catalog says already: ${subject}.${recipe.id}`);
    const file = recipe.file ?? "";
    if (!new RegExp(`^recipes/${recipe.id}/recipe\\.(yml|yaml|ts)$`).test(file)) {
      fail(`recipe ${recipe.id}: found in ${file}, expected recipes/${recipe.id}/recipe.yml or recipe.ts`);
    } else if (!existsSync(join(dir, dirname(file), "recipe.test.ts"))) {
      fail(`recipe ${recipe.id}: no ${dirname(file)}/recipe.test.ts`);
    }
  }

  const templatesDir = join(dir, "templates");
  // As the engine lists them: every file under templates/, but for those whose name begins with a dot.
  const templates = existsSync(templatesDir) ? [...new Bun.Glob("**/*").scanSync({ cwd: templatesDir, onlyFiles: true })].sort() : [];
  for (const template of templates) {
    claim("templates", template, subject);
    if (!template.startsWith(`${subject}-`)) fail(`template ${template}: its name must begin with ${subject}-`);
  }

  console.log(`\n${SCOPE}${subject}`);
  const tested = Bun.spawnSync([...lr, "test"], { cwd: dir, stdout: "inherit", stderr: "inherit" });
  if (tested.exitCode !== 0) fail("lr test failed");
}

// A line for a package that is gone would name owners of nothing.
for (const pattern of owned.keys()) {
  const subject = /^\/packages\/([^/*]+)\/?$/.exec(pattern)?.[1];
  if (subject !== undefined && !subjects.includes(subject)) problems.push(`${CODEOWNERS}: ${pattern} is not a package of this library`);
}

console.log("");
if (problems.length > 0) {
  for (const problem of problems) console.error(`✗ ${problem}`);
  process.exit(1);
}
console.log(
  `✓ ${subjects.length} package${subjects.length === 1 ? "" : "s"}, ${owners.ids.size} recipe${owners.ids.size === 1 ? "" : "s"}`,
);
