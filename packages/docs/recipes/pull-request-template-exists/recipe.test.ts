import { testRecipe } from "@lanterna-rubra/sdk/testing";

import recipe from "./recipe.ts";

const GITHUB = { provider: "github", name: "billing-api", fullName: "acme/billing-api" } as const;
const AZURE_DEVOPS = { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" } as const;

testRecipe(recipe, {
  "passes with a template under .github": { files: { ".github/pull_request_template.md": "x" }, expect: "pass" },
  "passes with a template at the root, in upper case": { files: { "PULL_REQUEST_TEMPLATE.md": "x" }, expect: "pass" },
  "passes with a template under docs": { files: { "docs/pull_request_template.md": "x" }, expect: "pass" },
  "passes with a directory of several": {
    files: { ".github/PULL_REQUEST_TEMPLATE/release.md": "x" },
    expect: "pass",
    data: { paths: [".github/PULL_REQUEST_TEMPLATE/release.md"] },
  },
  "an issue template is not one": { files: { ".github/ISSUE_TEMPLATE/bug_report.md": "x" }, expect: "fail" },
  "fails without one, and the fix adds one under .github": {
    files: { "README.md": "# x" },
    expect: "fail",
    message: /^No pull request template found/,
    fix: { files: { ".github/pull_request_template.md": /^## What changes\n[\s\S]*## How it was checked\n/ } },
  },

  "on GitHub, one where Azure DevOps reads it is not read": {
    repo: GITHUB,
    files: { ".azuredevops/pull_request_template.md": "x" },
    expect: "fail",
    message:
      "No pull request template found (looked for pull_request_template.md in the repository root, .github/ and docs/). Add one that asks what changes, why, and how it was checked.",
  },
  "on GitHub, the fix adds one under .github": {
    repo: GITHUB,
    files: { "README.md": "# x" },
    expect: "fail",
    fix: { files: { ".github/pull_request_template.md": /^## What changes\n/ } },
  },

  "at Azure DevOps, passes with a template under .azuredevops": {
    repo: AZURE_DEVOPS,
    files: { ".azuredevops/pull_request_template.md": "x" },
    expect: "pass",
    data: { paths: [".azuredevops/pull_request_template.md"] },
  },
  "passes there with one under .vsts, at the root, or under docs": {
    repo: AZURE_DEVOPS,
    files: { ".vsts/pull_request_template.txt": "x", "pull_request_template.md": "x", "docs/pull_request_template.md": "x" },
    expect: "pass",
  },
  "passes there with a template for a target branch alone": {
    repo: AZURE_DEVOPS,
    files: { ".azuredevops/pull_request_template/branches/main.md": "x" },
    expect: "pass",
  },
  "at Azure DevOps, one under .github is a file nobody is shown": {
    repo: AZURE_DEVOPS,
    files: { ".github/pull_request_template.md": "x" },
    expect: "fail",
    message: /looked for pull_request_template\.md in the repository root, \.azuredevops\/, \.vsts\/ and docs\/\)/,
  },
  "and the fix there adds one under .azuredevops": {
    repo: AZURE_DEVOPS,
    files: { "README.md": "# x" },
    expect: "fail",
    fix: { files: { ".azuredevops/pull_request_template.md": /^## What changes\n[\s\S]*## How it was checked\n/ } },
  },
});
