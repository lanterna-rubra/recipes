import { defineRecipe, fail, pass, z } from "@lanterna-rubra/sdk";

export default defineRecipe({
  id: "has-description",
  version: "0.1.1",
  title: "Repository has a description",
  description:
    "The description is what people see in search results and repository lists. Without one, finding out what a " +
    "repository is for means opening it. A description shorter than the parameter asks for — a single word, a dash — " +
    "says as little as none.",
  severity: "low",
  category: "documentation",
  // Read from the snapshot alone, so evaluated without downloading the repository.
  inputs: ["settings"],
  // At Azure DevOps a repository has no description of its own — only its project has one — so
  // there is nothing to read there, and the recipe does not apply.
  // checklist: allow provider-in-id — the rule is not GitHub's own: one provider has nothing for it to read, and another name would break every policy that names this one
  providers: ["github"],
  params: z.object({
    minLength: z.number().int().positive().default(1).describe("The fewest characters a description has, spaces at its ends not counted."),
  }),

  async check(ctx) {
    const description = ((await ctx.settings.get()).description ?? "").trim();
    if (description === "") {
      return fail({
        message: "The repository has no description. Add one sentence in the repository settings saying what it is for.",
        evidence: [{ detail: "description is empty" }],
      });
    }
    if (description.length < ctx.params.minLength) {
      return fail({
        message: `The repository's description is ${description.length} character${description.length === 1 ? "" : "s"} long; at least ${ctx.params.minLength} are asked for. Say in one sentence what the repository is for.`,
        evidence: [{ detail: `description: ${JSON.stringify(description)}` }],
      });
    }
    return pass();
  },
});
