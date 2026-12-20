import { defineRecipe, fail, pass } from "@lanterna-rubra/sdk";

/**
 * What the fix looks for, to add to the file what each ecosystem leaves behind: its name as
 * the pull request gives it, and the files that say it is here. A manifest counts wherever it
 * is, since a line of a root .gitignore holds in every directory.
 */
export const ECOSYSTEMS = {
  node: { name: "Node", signs: ["**/package.json"] },
  python: { name: "Python", signs: ["**/pyproject.toml", "**/requirements*.txt", "**/setup.py", "**/Pipfile"] },
  go: { name: "Go", signs: ["**/go.mod"] },
  rust: { name: "Rust", signs: ["**/Cargo.toml"] },
  java: { name: "Java", signs: ["**/pom.xml", "**/build.gradle", "**/build.gradle.kts"] },
  dotnet: { name: ".NET", signs: ["**/*.sln", "**/*.csproj", "**/*.fsproj"] },
  terraform: { name: "Terraform", signs: ["**/*.tf"] },
} as const;

export type Ecosystem = keyof typeof ECOSYSTEMS;

// Nothing here depends on the provider: .gitignore is Git's own file, read from the
// repository's content, and means the same wherever the repository is hosted.
export default defineRecipe({
  id: "contents-gitignore-exists",
  version: "0.1.0",
  title: "Repository has a .gitignore",
  description:
    "A .gitignore keeps build output, dependencies, editor files and local secrets out of version control. " +
    "It is looked for at the repository root, where its lines hold for every directory.",
  severity: "low",
  category: "contents",

  async check(ctx) {
    if (await ctx.files.exists(".gitignore")) return pass();
    return fail({
      message: "No .gitignore found at the repository root.",
      evidence: [{ path: ".gitignore", detail: "not found" }],
    });
  },

  async fix(ctx) {
    const found: Ecosystem[] = [];
    const flags = {} as Record<Ecosystem, boolean>;
    for (const key of Object.keys(ECOSYSTEMS) as Ecosystem[]) {
      flags[key] = (await ctx.files.glob([...ECOSYSTEMS[key].signs])).length > 0;
      if (flags[key]) found.push(key);
    }
    ctx.changes.write(".gitignore", await ctx.templates.render("contents-gitignore.hbs", flags));

    const names = found.map((key) => ECOSYSTEMS[key].name);
    const listed = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");
    return {
      title: "Add a .gitignore",
      body:
        "This repository has no `.gitignore`.\n\n" +
        "This pull request adds one that covers operating-system and editor files, local environment files and logs" +
        (names.length > 0
          ? `, and what ${listed} leave${names.length === 1 ? "s" : ""} behind — found here by ${names.length === 1 ? "its" : "their"} manifest${names.length === 1 ? "" : "s"}.`
          : ".") +
        "\n\nA file that is already tracked stays tracked: ignoring it changes nothing until it is removed from the index. " +
        "Extend the file for the other tools the repository uses.",
    };
  },
});
