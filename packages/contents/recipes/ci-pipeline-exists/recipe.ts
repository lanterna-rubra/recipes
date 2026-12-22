import { defineRecipe, fail, pass, z } from "@lanterna-rubra/sdk";

/**
 * The CI systems that are recognized, each by the files in which a pipeline of its is defined.
 * A system is not a provider: a repository on GitHub may well be built by Jenkins, and so may
 * one at Azure DevOps.
 *
 * What is read is the repository's files, on any provider. Azure Pipelines names no place for
 * a pipeline's file — the pipeline says where its file is — so the places here are the ones
 * its own documentation and its users write them in. A pipeline that is defined in the service
 * and not in the repository (a classic pipeline, or a file in another repository) is not seen:
 * such a repository fails, and an exemption says why.
 */
export const CI_SYSTEMS = {
  "github-actions": { name: "GitHub Actions", files: [".github/workflows/*.{yml,yaml}"] },
  "azure-pipelines": {
    name: "Azure Pipelines",
    files: [
      "azure-pipelines*.{yml,yaml}",
      ".azure-pipelines/**/*.{yml,yaml}",
      "azure-pipelines/**/*.{yml,yaml}",
      ".pipelines/**/*.{yml,yaml}",
      ".azuredevops/**/*.{yml,yaml}",
      ".vsts-ci.{yml,yaml}",
    ],
  },
  "gitlab-ci": { name: "GitLab CI", files: [".gitlab-ci.{yml,yaml}"] },
  "bitbucket-pipelines": { name: "Bitbucket Pipelines", files: ["bitbucket-pipelines.yml"] },
  circleci: { name: "CircleCI", files: [".circleci/config.{yml,yaml}"] },
  jenkins: { name: "Jenkins", files: ["Jenkinsfile"] },
  buildkite: { name: "Buildkite", files: [".buildkite/pipeline.{yml,yaml,json}"] },
  travis: { name: "Travis CI", files: [".travis.yml"] },
  drone: { name: "Drone", files: [".drone.yml"] },
  woodpecker: { name: "Woodpecker", files: [".woodpecker.{yml,yaml}", ".woodpecker/*.{yml,yaml}"] },
  teamcity: { name: "TeamCity", files: [".teamcity/settings.kts", ".teamcity/pom.xml"] },
} as const;

export type CiSystem = keyof typeof CI_SYSTEMS;
const SYSTEM_IDS = Object.keys(CI_SYSTEMS) as [CiSystem, ...CiSystem[]];

export interface CiPipelines {
  /** The systems a pipeline is defined for, in the order of `CI_SYSTEMS`. */
  systems: CiSystem[];
  /** The files that define them. */
  paths: string[];
}

export default defineRecipe({
  id: "ci-pipeline-exists",
  version: "0.2.0",
  title: "Repository has a CI pipeline",
  description:
    "A pipeline definition in the repository means changes are built and tested automatically. " +
    "The pipelines of GitHub Actions, Azure Pipelines, GitLab CI, Bitbucket Pipelines, CircleCI, Jenkins, Buildkite, " +
    "Travis CI, Drone, Woodpecker and TeamCity are recognized; a policy may say which of them count.",
  severity: "high",
  category: "ci",
  params: z.object({
    systems: z
      .array(z.enum(SYSTEM_IDS))
      .default([])
      .describe(`The CI systems that count: ${SYSTEM_IDS.join(", ")}. Left empty: any of them.`),
  }),

  async check(ctx) {
    const found: CiPipelines = { systems: [], paths: [] };
    for (const id of SYSTEM_IDS) {
      const paths = await ctx.files.glob([...CI_SYSTEMS[id].files]);
      if (paths.length === 0) continue;
      found.systems.push(id);
      found.paths.push(...paths);
    }

    const wanted = ctx.params.systems;
    if (wanted.length === 0) {
      if (found.systems.length > 0) return pass<CiPipelines>({ data: found });
      return fail({
        message:
          "No CI pipeline definition found. Expected a GitHub Actions workflow under .github/workflows/, or the pipeline file of another CI system (azure-pipelines.yml, .gitlab-ci.yml, Jenkinsfile, …).",
        evidence: [{ detail: `looked for: ${SYSTEM_IDS.map((id) => CI_SYSTEMS[id].name).join(", ")}` }],
      });
    }

    const counted = found.systems.filter((id) => wanted.includes(id));
    if (counted.length > 0) return pass<CiPipelines>({ data: found });
    const names = wanted.map((id) => CI_SYSTEMS[id].name).join(" or ");
    const others = found.systems.map((id) => CI_SYSTEMS[id].name);
    return fail({
      message:
        others.length > 0
          ? `No ${names} pipeline found. The repository is built by ${others.join(", ")}, which is not a CI system this organization counts.`
          : `No ${names} pipeline found, and none of any other CI system.`,
      evidence: found.paths.map((path) => ({ path, detail: "a pipeline of a system that does not count" })),
      data: found,
    });
  },
});
