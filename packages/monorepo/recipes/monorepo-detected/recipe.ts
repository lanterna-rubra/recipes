import { defineRecipe, fail, pass } from "@lanterna-rubra/sdk";

import { detectMonorepo, type Monorepo } from "./detect.ts";

/**
 * A detection: it says what a repository is, not whether it complies. It applies to monorepos
 * and passes in every one of them, carrying what it found to the recipes that depend on it;
 * those are `not_applicable` everywhere else. No policy needs to name it.
 *
 * checklist: allow test-fail — a detection has no failing result: it passes with what it found, or does not apply
 */
export default defineRecipe({
  id: "monorepo-detected",
  version: "0.1.0",
  title: "Repository is a monorepo",
  description:
    "Tells which repositories hold several packages, and how: the workspaces that link the packages " +
    "(npm, Yarn, pnpm, Bun, Deno, Cargo, Go, Maven, Gradle, uv), the runner that builds them (Nx, Turborepo, " +
    "Lerna, Rush, Lage, moon, Bazel, Pants), and the packages themselves. It is a detection, not a standard: " +
    "it never fails, and exists for the recipes about monorepos to depend on.",
  severity: "low",
  category: "detection",
  tags: ["detection", "monorepo"],

  appliesTo: async (ctx) => (await detectMonorepo(ctx.files)) !== null,

  async check(ctx) {
    const found = await detectMonorepo(ctx.files);
    // Unreachable while `appliesTo` asks the same question; a result either way.
    if (found === null) return fail({ message: "Nothing in the repository says that it is a monorepo." });
    ctx.log.info("monorepo detected", { workspaces: found.workspaces, runners: found.runners, packages: found.packages.length });
    return pass<Monorepo>({ data: found });
  },
});
