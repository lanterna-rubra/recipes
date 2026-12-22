/**
 * The index of the library: RECIPES.md, one row per recipe, written from what each recipe says
 * of itself — what it checks, its severity and category, whether it has a fix, and whether it
 * is still experimental. Nobody writes the file by hand.
 *
 *   bun run index            writes RECIPES.md
 *   bun run index --check    fails when RECIPES.md is not what would be written
 */
import { join } from "node:path";

import { EXPERIMENTAL, manifestOf, packagesDir, recipesOf, root, subjects } from "./manifests.ts";

const FILE = "RECIPES.md";
const SEVERITIES = ["critical", "high", "medium", "low"];
/** A provider as people write it. */
const PROVIDER_NAMES: Record<string, string> = { github: "GitHub", "azure-devops": "Azure DevOps" };

/** Text as a cell of a table holds it: on one line, with no bar that would end the cell. */
const cell = (value: string): string => value.replace(/\s+/g, " ").replaceAll("|", "\\|").trim();
const plural = (count: number, one: string): string => `${count} ${one}${count === 1 ? "" : "s"}`;
/** What a package is about, from its description: "Lanterna Rubra recipes about who owns the code" is about who owns the code. */
function aboutOf(description: string | undefined): string {
  const about = cell(description ?? "").replace(/^Lanterna Rubra recipes (about|for|on) /i, "");
  return about.charAt(0).toUpperCase() + about.slice(1);
}

const sections: string[] = [];
const summary: string[] = [];
const problems: string[] = [];
let total = 0;
let experimental = 0;

for (const subject of subjects()) {
  const manifest = (await Bun.file(join(packagesDir, subject, "package.json")).json()) as { name?: string; description?: string };
  const name = manifest.name ?? subject;
  const rows: string[] = [];
  let unsettled = 0;
  for (const recipe of recipesOf(subject)) {
    let said: Awaited<ReturnType<typeof manifestOf>>;
    try {
      said = await manifestOf(recipe.file);
    } catch (error) {
      problems.push(`${subject}: ${recipe.id} could not be read: ${error instanceof Error ? error.message : String(error)}`);
      continue;
    }
    if (!SEVERITIES.includes(said.severity)) problems.push(`${subject}: ${recipe.id} has no severity the index knows`);
    const isExperimental = said.tags.includes(EXPERIMENTAL);
    if (isExperimental) unsettled++;
    const tags = said.tags.filter((tag) => tag !== EXPERIMENTAL);
    rows.push(
      `| [\`${said.id}\`](packages/${subject}/recipes/${recipe.id}) | ${cell(said.title)} | ${said.severity} | ${cell(said.category) || "—"} | ${
        tags.length > 0 ? cell(tags.join(", ")) : "—"
      } | ${said.providers.length === 0 ? "any" : cell(said.providers.map((provider) => PROVIDER_NAMES[provider] ?? provider).join(", "))} | ${
        said.fix ? "yes" : "—"
      } | ${isExperimental ? EXPERIMENTAL : "stable"} |`,
    );
  }
  total += rows.length;
  experimental += unsettled;
  summary.push(`| [\`${name}\`](#${subject}) | ${aboutOf(manifest.description)} | ${rows.length} | ${unsettled === 0 ? "—" : unsettled} |`);
  sections.push(
    [
      `## ${subject}`,
      "",
      `[\`${name}\`](packages/${subject}) — ${aboutOf(manifest.description)}.`,
      "",
      "| Recipe | What must be true | Severity | Category | Tags | Providers | Fix | Maturity |",
      "|---|---|---|---|---|---|---|---|",
      ...rows,
    ].join("\n"),
  );
}

const document = `${[
  "# Recipes",
  "",
  "<!-- Written by `bun run index` from the recipes themselves. Do not edit: change the recipe, and run it again. -->",
  "",
  `Every recipe of the library: ${plural(total, "recipe")} in ${plural(sections.length, "package")}${
    experimental === 0 ? "" : `, ${experimental} of them experimental`
  }.`,
  "",
  "A row is what the recipe says of itself: its title, its severity, its category and tags, the",
  "providers it is for, and whether it has a fix. Its directory holds the rest — the description,",
  "the parameters and the tests.",
  "",
  "**Providers.** *any*: the recipe is evaluated wherever the repository is. A recipe that names",
  "providers is `not_applicable` in a repository of another: that provider has nothing for it to",
  "read — a repository at Azure DevOps has no description of its own and no CODEOWNERS file.",
  "",
  "**The name a policy writes.** In a catalog a recipe goes by its package's namespace, a dot, and",
  "its id: `docs.readme-exists`. The namespace is the name of the package without its scope and",
  "`recipes-`, unless the control repo gives it another. An engine before 0.6 has no namespaces",
  "and knows a recipe by its id alone.",
  "",
  `**Maturity.** A recipe is *stable* unless it has the tag \`${EXPERIMENTAL}\`. A stable recipe keeps`,
  "its promise: a change that can turn a passing repository into a failing one is a major version.",
  "An experimental one is here to be tried: its check, its parameters and its defaults may still",
  "change in any release, so apply it as `advisory`. What makes a recipe one or the other is in",
  "[CONTRIBUTING.md](CONTRIBUTING.md#maturity).",
  "",
  "| Package | Subject | Recipes | Experimental |",
  "|---|---|---|---|",
  ...summary,
  "",
  sections.join("\n\n"),
].join("\n")}\n`;

if (problems.length > 0) {
  for (const problem of problems) console.error(`✗ ${problem}`);
  process.exit(1);
}

const path = join(root, FILE);
if (process.argv.includes("--check")) {
  const current = (await Bun.file(path).exists()) ? await Bun.file(path).text() : undefined;
  if (current !== document) {
    console.error(
      `✗ ${FILE} is ${current === undefined ? "missing" : "not what the recipes say"}: run \`bun run index\` and commit the file.`,
    );
    if (current !== undefined) console.error(Bun.diff.createPatch(current, document, { oldFileName: FILE, newFileName: FILE, context: 1 }));
    process.exit(1);
  }
  console.log(`✓ ${FILE} is current: ${plural(total, "recipe")}`);
} else {
  await Bun.write(path, document);
  console.log(`${FILE}: ${plural(total, "recipe")} in ${plural(sections.length, "package")}`);
}
