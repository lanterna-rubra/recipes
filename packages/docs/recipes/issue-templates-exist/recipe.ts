import { defineRecipe, fail, pass } from "@lanterna-rubra/sdk";

/** Where GitHub reads issue templates and issue forms from. */
const DIRECTORY = ".github/ISSUE_TEMPLATE";
/** The file that configures the template chooser. It is not a template. */
const CHOOSER = /\/config\.ya?ml$/;
/** One template for every issue: what GitHub read before it had a directory of them, and still does. */
const SINGLE = "{,.github/,docs/}{ISSUE_TEMPLATE,issue_template}{,.md,.txt}";

export interface IssueTemplates {
  /** The templates and forms that were found. */
  paths: string[];
}

export default defineRecipe({
  id: "issue-templates-exist",
  version: "0.1.1",
  title: "Issues start from templates",
  description:
    "An issue template asks for what is needed to act on a report — what happened, what was expected, how to " +
    "reproduce it — before the report is written, and not in a comment a week later. Templates and forms are looked " +
    "for in .github/ISSUE_TEMPLATE/, and a single template for every issue where GitHub still reads one.",
  severity: "low",
  category: "documentation",
  tags: ["community"],
  // Issues at Azure DevOps are work items, and their templates are kept in the project, not in
  // the repository: there is no file to look for there.
  // checklist: allow provider-in-id — templates of issues in a repository are not GitHub's alone, but Azure DevOps keeps none there, and another name would break every policy that names this one
  providers: ["github"],

  async check(ctx) {
    const found = await ctx.files.glob([`${DIRECTORY}/*.{md,yml,yaml}`, SINGLE]);
    const paths = found.filter((path) => !CHOOSER.test(path));
    if (paths.length > 0) return pass<IssueTemplates>({ data: { paths } });
    return fail({
      message: `No issue template found in ${DIRECTORY}/. Add one for each kind of issue you want to receive — a bug report and a feature request are a start.`,
      evidence: [{ path: DIRECTORY, detail: found.length > 0 ? "holds only the configuration of the chooser" : "not found" }],
    });
  },

  async fix(ctx) {
    ctx.changes.write(`${DIRECTORY}/bug_report.md`, await ctx.templates.render("docs-issue-bug-report.md.hbs"));
    ctx.changes.write(`${DIRECTORY}/feature_request.md`, await ctx.templates.render("docs-issue-feature-request.md.hbs"));
    return {
      title: "Add issue templates",
      body:
        "This repository has no issue templates.\n\n" +
        `This pull request adds two under \`${DIRECTORY}/\`: a bug report and a feature request. They put the labels ` +
        "`bug` and `enhancement` on the issues opened from them, where the repository has those labels. " +
        "Change the questions to what you need to act on a report.",
    };
  },
});
