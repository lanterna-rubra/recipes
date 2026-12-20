import { defineRecipe, fail, pass, z } from "@lanterna-rubra/sdk";
import { parseCodeowners } from "@lanterna-rubra/sdk/parsers";

/** The patterns that match every file of a repository. */
const CATCH_ALL = new Set(["*", "**", "/**", "**/*"]);

export default defineRecipe({
  id: "ownership-codeowners-syntax-valid",
  version: "0.1.0",
  title: "CODEOWNERS file is well-formed",
  description:
    "Every line of CODEOWNERS is a path pattern followed by owners written as @user, @org/team or an " +
    "e-mail address, and the file assigns at least one owner. A malformed line is silently ignored by " +
    "the platform, which leaves code without the owner its authors intended.",
  severity: "medium",
  category: "ownership",
  dependsOn: ["ownership-codeowners-exists"],

  params: z.object({
    requireCatchAll: z
      .boolean()
      .default(false)
      .describe("Also require a line that gives every file an owner (`* @org/team`), so that nothing is left without one."),
  }),

  async check(ctx) {
    const { path } = ctx.dep<{ path: string }>("ownership-codeowners-exists").data;
    // TODO(providers): the parser reads GitHub's syntax. When another provider is added, read
    // its own: GitLab has sections (`[Docs] @team`, `^[Optional]`) and owners by role, which
    // would be reported here as malformed lines.
    const { entries, problems } = parseCodeowners(await ctx.files.read(path));

    if (problems.length > 0) {
      return fail({
        message: `${path} has ${problems.length} malformed line${problems.length === 1 ? "" : "s"}; the first is line ${problems[0]?.line}: ${problems[0]?.problem}`,
        evidence: problems.map((problem) => ({ path, line: problem.line, detail: problem.problem })),
      });
    }
    if (!entries.some((entry) => entry.owners.length > 0)) {
      return fail({
        message: `${path} does not assign an owner to anything. Add at least one line such as "* @your-org/your-team".`,
        evidence: [{ path, detail: "no line assigns an owner" }],
      });
    }
    if (ctx.params.requireCatchAll) {
      // The last line that matches a file is the one that counts, so the last catch-all decides.
      const catchAll = entries.findLast((entry) => CATCH_ALL.has(entry.pattern));
      if (catchAll === undefined) {
        return fail({
          message: `${path} has no line for every file. Add "* @your-org/your-team" as its first line, so that what no other line names still has an owner.`,
          evidence: [{ path, detail: "no line with the pattern *" }],
        });
      }
      if (catchAll.owners.length === 0) {
        return fail({
          message: `${path} has a line for every file, but it names no owner (line ${catchAll.line}).`,
          evidence: [{ path, line: catchAll.line, detail: `${catchAll.pattern} has no owner` }],
        });
      }
    }
    return pass();
  },
});
