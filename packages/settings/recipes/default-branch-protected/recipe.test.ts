import { testRecipe } from "@lanterna-rubra/sdk/testing";

/** A repository's settings as the Azure DevOps provider presents them: what the service has no counterpart for is absent. */
const azureDevOps = (protectedByPolicy: boolean) => ({
  repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" } as const,
  settings: {
    visibility: "private",
    merge: { allowMergeCommit: true, allowSquash: true, allowRebase: true },
    defaultBranch: {
      name: "main",
      protected: protectedByPolicy,
      requiresPullRequest: protectedByPolicy,
      requiredApprovals: protectedByPolicy ? 1 : 0,
      requiresStatusChecks: false,
      requiredStatusChecks: [],
      requiresLinearHistory: false,
    },
  },
});

testRecipe("recipe.yml", {
  "at Azure DevOps, passes with a branch policy that blocks": { ...azureDevOps(true), expect: "pass" },
  "and fails there without one": { ...azureDevOps(false), expect: "fail", message: /At Azure DevOps, add a branch policy that blocks/ },
  "passes when the default branch is protected": { settings: { defaultBranch: { name: "main", protected: true } }, expect: "pass" },
  "fails when it is not": {
    settings: { defaultBranch: { name: "main", protected: false } },
    expect: "fail",
    message: /^The default branch is not protected\./,
    evidence: [{ detail: "defaultBranch.protected is false, expected true" }],
  },
  "fails when the provider reports no protection at all": { settings: {}, expect: "fail" },
});
