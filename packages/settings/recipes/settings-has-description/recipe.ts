import { defineRecipe, fail, pass, z } from "@lanterna-rubra/sdk";

export default defineRecipe({
  id: "settings-has-description",
  version: "0.1.0",
  title: "Repository has a description",
  description:
    "The description is what people see in search results and repository lists. Without one, finding out what a " +
    "repository is for means opening it. A description shorter than the parameter asks for — a single word, a dash — " +
    "says as little as none.",
  severity: "low",
  category: "documentation",
  // Read from the snapshot alone, so evaluated without downloading the repository.
  inputs: ["settings"],
  params: z.object({
    minLength: z.number().int().positive().default(1).describe("The fewest characters a description has, spaces at its ends not counted."),
  }),

  async check(ctx) {
    // TODO(providers): the snapshot names no provider. When another provider is added, see that
    // it fills `description` and leaves it out when empty — on Azure DevOps a repository has no
    // description of its own, only its project has one, and this recipe should not apply there
    // unless the snapshot takes the project's.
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
