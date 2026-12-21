import { testRecipe } from "@lanterna-rubra/sdk/testing";

import recipe from "./recipe.ts";

const AZURE_DEVOPS = { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" } as const;

testRecipe(recipe, {
  "at Azure DevOps, passes with the pipeline file the service proposes": {
    repo: AZURE_DEVOPS,
    files: { "azure-pipelines.yml": "trigger: [main]" },
    expect: "pass",
    data: { systems: ["azure-pipelines"], paths: ["azure-pipelines.yml"] },
  },
  "passes with pipelines kept in a directory of their own, by any of its usual names": {
    repo: AZURE_DEVOPS,
    files: { ".pipelines/build/ci.yml": "trigger: [main]", "azure-pipelines-release.yaml": "trigger: none" },
    expect: "pass",
    data: { systems: ["azure-pipelines"], paths: [".pipelines/build/ci.yml", "azure-pipelines-release.yaml"] },
  },
  "and fails there for a repository whose pipeline is defined in the service alone": {
    repo: AZURE_DEVOPS,
    files: { "README.md": "# x" },
    expect: "fail",
    message: /^No CI pipeline definition found\./,
  },
  "passes with a GitHub Actions workflow, and says which system": {
    files: { ".github/workflows/ci.yml": "on: push" },
    expect: "pass",
    data: { systems: ["github-actions"], paths: [".github/workflows/ci.yml"] },
  },
  "passes with a .yaml workflow": { files: { ".github/workflows/build.yaml": "on: push" }, expect: "pass" },
  "passes with Azure Pipelines": { files: { "azure-pipelines.yml": "trigger: [main]" }, expect: "pass" },
  "passes with an .azure-pipelines directory": { files: { ".azure-pipelines/ci.yml": "trigger: [main]" }, expect: "pass" },
  "passes with GitLab CI": {
    files: { ".gitlab-ci.yml": "stages: [test]" },
    expect: "pass",
    data: { systems: ["gitlab-ci"], paths: [".gitlab-ci.yml"] },
  },
  "passes with a Jenkinsfile": { files: { Jenkinsfile: "pipeline {}" }, expect: "pass" },
  "passes with CircleCI": { files: { ".circleci/config.yml": "version: 2.1" }, expect: "pass" },
  "passes with Bitbucket Pipelines": { files: { "bitbucket-pipelines.yml": "pipelines: {}" }, expect: "pass" },
  "passes with Buildkite": { files: { ".buildkite/pipeline.yml": "steps: []" }, expect: "pass" },
  "passes with Woodpecker, as one file or a directory": { files: { ".woodpecker/build.yaml": "steps: []" }, expect: "pass" },
  "names every system it finds": {
    files: { ".github/workflows/ci.yml": "on: push", ".github/workflows/release.yml": "on: push", Jenkinsfile: "pipeline {}" },
    expect: "pass",
    data: { systems: ["github-actions", "jenkins"], paths: [".github/workflows/ci.yml", ".github/workflows/release.yml", "Jenkinsfile"] },
  },
  "an empty workflows directory does not count": { files: { ".github/workflows/README.md": "x" }, expect: "fail" },
  "a pipeline file somewhere else is not one the system runs": {
    files: { "ci/Jenkinsfile": "pipeline {}", "docs/.gitlab-ci.yml": "" },
    expect: "fail",
  },
  "fails without one": { files: { "README.md": "x" }, expect: "fail", message: /^No CI pipeline definition found/ },

  "a policy may say which systems count": {
    files: { ".github/workflows/ci.yml": "on: push" },
    params: { systems: ["github-actions", "azure-pipelines"] },
    expect: "pass",
  },
  "fails for a pipeline of a system that does not count, and names it": {
    files: { Jenkinsfile: "pipeline {}" },
    params: { systems: ["github-actions"] },
    expect: "fail",
    message: "No GitHub Actions pipeline found. The repository is built by Jenkins, which is not a CI system this organization counts.",
    evidence: [{ path: "Jenkinsfile", detail: "a pipeline of a system that does not count" }],
  },
  "fails with none at all, of the systems that count or of any other": {
    files: { "README.md": "x" },
    params: { systems: ["github-actions", "azure-pipelines"] },
    expect: "fail",
    message: "No GitHub Actions or Azure Pipelines pipeline found, and none of any other CI system.",
  },
  "a system that is not known is rejected before the check runs": { files: {}, params: { systems: ["hudson"] }, expect: "error" },
});
