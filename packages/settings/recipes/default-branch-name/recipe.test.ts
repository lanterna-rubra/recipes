import { testRecipe } from "@lanterna-rubra/sdk/testing";

import recipe from "./recipe.ts";

/** A repository's settings as the Azure DevOps provider presents them: what the service has no counterpart for is absent. */
const AZURE_DEVOPS_SETTINGS = {
  visibility: "private",
  merge: { allowMergeCommit: true, allowSquash: true, allowRebase: true },
  defaultBranch: {
    name: "main",
    protected: false,
    requiresPullRequest: false,
    requiredApprovals: 0,
    requiresStatusChecks: false,
    requiredStatusChecks: [],
    requiresLinearHistory: false,
  },
};

testRecipe(recipe, {
  "the same at Azure DevOps, whose snapshot holds the bare name": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    settings: AZURE_DEVOPS_SETTINGS,
    expect: "pass",
    data: { name: "main" },
  },
  "and fails there for another name": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    settings: { ...AZURE_DEVOPS_SETTINGS, defaultBranch: { ...AZURE_DEVOPS_SETTINGS.defaultBranch, name: "develop" } },
    expect: "fail",
    message: /^The default branch is named "develop", not "main"\./,
  },
  "passes for main": { settings: { defaultBranch: { name: "main" } }, expect: "pass", data: { name: "main" } },
  "fails for master": {
    settings: { defaultBranch: { name: "master" } },
    expect: "fail",
    message: /^The default branch is named "master", not "main"\./,
    evidence: [{ detail: "default branch: master" }],
  },
  "the name is compared as written": { settings: { defaultBranch: { name: "Main" } }, expect: "fail" },
  "the expected name is a parameter": { settings: { defaultBranch: { name: "trunk" } }, params: { names: ["trunk"] }, expect: "pass" },
  "several names may be accepted": {
    settings: { defaultBranch: { name: "develop" } },
    params: { names: ["main", "develop"] },
    expect: "pass",
  },
  "fails for a name that is none of them, and says which are accepted": {
    settings: { defaultBranch: { name: "master" } },
    params: { names: ["main", "develop"] },
    expect: "fail",
    message: /not one of "main", "develop"\./,
  },
  "fails for a repository with no branch yet": { settings: {}, expect: "fail", message: /^The provider reports no default branch/ },
  "an empty list of names is rejected before the check runs": {
    settings: { defaultBranch: { name: "main" } },
    params: { names: [] },
    expect: "error",
  },
});
