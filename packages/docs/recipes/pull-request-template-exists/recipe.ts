import { defineRecipe, fail, pass } from "@lanterna-rubra/sdk";

const NAME = "{pull_request_template,PULL_REQUEST_TEMPLATE}";

/**
 * Where each provider reads a pull request template from, and where the fix puts one. The file
 * has the same name everywhere; the directories are each provider's own, and a template in a
 * directory the provider does not read is a file nobody is shown.
 *
 * - GitHub: the repository root, `.github/` and `docs/` — one file, or a directory of several.
 * - Azure DevOps: the repository root, `.azuredevops/`, `.vsts/` and `docs/` — one file, or a
 *   directory that also holds a template for each target branch, under `branches/`.
 */
export const TEMPLATE_PLACES = {
  github: { directories: ["", ".github/", "docs/"], several: "/*.{md,txt}", adds: ".github/pull_request_template.md" },
  "azure-devops": {
    directories: ["", ".azuredevops/", ".vsts/", "docs/"],
    several: "/**/*.{md,txt}",
    adds: ".azuredevops/pull_request_template.md",
  },
} as const;

type Provider = keyof typeof TEMPLATE_PLACES;
const PROVIDERS = Object.keys(TEMPLATE_PLACES) as Provider[];

/** The providers whose places count: the repository's own, or every one for a directory that is on none. */
const providersOf = (provider: string): Provider[] =>
  PROVIDERS.filter((each) => each === provider || !PROVIDERS.includes(provider as Provider));
const said = (directories: readonly string[]): string => {
  const names = directories.map((directory) => (directory === "" ? "the repository root" : directory));
  return names.length === 1 ? (names[0] as string) : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
};

export interface PullRequestTemplates {
  /** The templates that were found, where the repository's provider reads them. */
  paths: string[];
}

export default defineRecipe({
  id: "pull-request-template-exists",
  version: "0.2.0",
  title: "Pull requests start from a template",
  description:
    "A pull request template puts the same questions before every author — what changes, why, and how it was " +
    "checked — so that a reviewer does not have to ask. It is looked for where the repository's provider reads one " +
    "from, as one file or as a directory of several: on GitHub the repository root, .github/ and docs/; at Azure " +
    "DevOps the repository root, .azuredevops/, .vsts/ and docs/.",
  severity: "low",
  category: "documentation",
  tags: ["community"],

  async check(ctx) {
    const providers = providersOf(ctx.repo.provider);
    const patterns = providers.flatMap((provider) => {
      const { directories, several } = TEMPLATE_PLACES[provider];
      return directories.flatMap((directory) => [`${directory}${NAME}{,.md,.txt}`, `${directory}${NAME}${several}`]);
    });
    const paths = await ctx.files.glob(patterns);
    if (paths.length > 0) return pass<PullRequestTemplates>({ data: { paths } });
    const directories = [...new Set(providers.flatMap((provider) => TEMPLATE_PLACES[provider].directories))];
    return fail({
      message: `No pull request template found (looked for pull_request_template.md in ${said(directories)}). Add one that asks what changes, why, and how it was checked.`,
      evidence: [{ detail: `looked in: ${said(directories)}` }],
    });
  },

  async fix(ctx) {
    const [provider] = providersOf(ctx.repo.provider);
    const path = TEMPLATE_PLACES[provider ?? "github"].adds;
    ctx.changes.write(path, await ctx.templates.render("docs-pull-request-template.md.hbs"));
    return {
      title: "Add a pull request template",
      body:
        "This repository has no pull request template.\n\n" +
        `This pull request adds \`${path}\`, with three questions: what changes, why, and how it was checked. ` +
        "Change them to what your reviewers ask for.",
    };
  },
});
