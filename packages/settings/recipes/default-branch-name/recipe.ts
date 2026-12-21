import { defineRecipe, fail, pass, z } from "@lanterna-rubra/sdk";

export default defineRecipe({
  id: "default-branch-name",
  version: "0.1.0",
  title: "Default branch has the expected name",
  description:
    "Tooling, documentation and automation assume one default branch name across the organization. A repository " +
    "that uses another one breaks those assumptions quietly. The names that are accepted are a parameter: one by " +
    "default, several where an organization is midway through a rename.",
  severity: "low",
  category: "conventions",
  // Read from the snapshot alone, so evaluated without downloading the repository.
  inputs: ["settings"],
  params: z.object({
    names: z.array(z.string().min(1)).min(1).default(["main"]).describe("The names a default branch may have."),
  }),

  async check(ctx) {
    // Every provider has a default branch, and the snapshot holds its bare name whatever the
    // provider calls it: `main` at Azure DevOps too, where the service says `refs/heads/main`.
    const name = (await ctx.settings.get()).defaultBranch?.name;
    const { names } = ctx.params;
    const wanted = names.length === 1 ? `"${names[0]}"` : `one of ${names.map((each) => `"${each}"`).join(", ")}`;

    if (name === undefined) {
      return fail({
        message: `The provider reports no default branch: the repository is empty. Its first branch should be named ${wanted}.`,
        evidence: [{ detail: "no default branch" }],
      });
    }
    if (names.includes(name)) return pass({ data: { name } });
    return fail({
      message: `The default branch is named "${name}", not ${wanted}. Rename it in the repository settings; the provider redirects existing references.`,
      evidence: [{ detail: `default branch: ${name}` }],
      data: { name },
    });
  },
});
