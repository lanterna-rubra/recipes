import { defineRecipe, fail, pass } from "@lanterna-rubra/sdk";

/**
 * Where a CODEOWNERS file is honored, in order of precedence: the first one found is the one
 * in effect, and the others are ignored by the platform.
 *
 * These are GitHub's places. Azure DevOps has no CODEOWNERS file at all — who reviews what is
 * set in branch policies, by path — so this recipe and the two that depend on it do not apply
 * there. A provider that reads the file from other places (GitLab: `.gitlab/CODEOWNERS`, before
 * the root) will have them chosen here by `ctx.repo.provider`.
 */
export const CODEOWNERS_LOCATIONS = [".github/CODEOWNERS", "CODEOWNERS", "docs/CODEOWNERS"];

export interface CodeownersLocation {
  /** Path of the CODEOWNERS file that is in effect. */
  path: string;
  /** Other CODEOWNERS files, which the platform does not read while the first exists. */
  ignored: string[];
}

export default defineRecipe({
  id: "codeowners-exists",
  version: "0.1.1",
  title: "Repository has a CODEOWNERS file",
  description:
    "A CODEOWNERS file names who is responsible for the code and who reviews changes to it. " +
    "It is looked for in .github/, the repository root and docs/, in that order: the first one found is the one in effect.",
  severity: "high",
  category: "ownership",
  // checklist: allow provider-in-id — CODEOWNERS is not GitHub's alone — other providers read one too — but Azure DevOps has none, and another name would break every policy that names this one
  providers: ["github"],

  async check(ctx) {
    const found: string[] = [];
    for (const path of CODEOWNERS_LOCATIONS) {
      if ((await ctx.files.glob(path)).length > 0) found.push(path);
    }
    const [path, ...ignored] = found;
    // Dependents read the file from wherever it was found.
    if (path !== undefined) return pass<CodeownersLocation>({ data: { path, ignored } });
    return fail({
      message: `No CODEOWNERS file found (looked in ${CODEOWNERS_LOCATIONS.join(", ")}). Add one that names the owning team.`,
      evidence: [{ path: CODEOWNERS_LOCATIONS[0], detail: "not found" }],
    });
  },
});
