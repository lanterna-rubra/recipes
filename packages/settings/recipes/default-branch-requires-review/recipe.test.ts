import { testRecipe } from "@lanterna-rubra/sdk/testing";

/** A repository's settings as the Azure DevOps provider presents them, with a policy of that many reviewers. */
const azureDevOps = (reviewers: number, blocking = reviewers > 0) => ({
  repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" } as const,
  settings: {
    visibility: "private",
    merge: { allowMergeCommit: true, allowSquash: true, allowRebase: true },
    defaultBranch: {
      name: "main",
      protected: blocking,
      requiresPullRequest: blocking,
      requiredApprovals: reviewers,
      requiresStatusChecks: false,
      requiredStatusChecks: [],
      requiresLinearHistory: false,
    },
  },
});

testRecipe(
  "recipe.yml",
  {
    "at Azure DevOps, passes with a policy of a minimum number of reviewers": { ...azureDevOps(2), expect: "pass" },
    "fails there with a policy that blocks and asks for no reviewer": {
      ...azureDevOps(0, true),
      expect: "fail",
      message: /at Azure DevOps, a minimum number of reviewers in its branch policy/,
    },
    "and is blocked there without any policy": { ...azureDevOps(0), expect: "blocked" },
    "passes with one required approval": { settings: { defaultBranch: { protected: true, requiredApprovals: 1 } }, expect: "pass" },
    "passes with more than is asked for": { settings: { defaultBranch: { protected: true, requiredApprovals: 3 } }, expect: "pass" },
    "fails when no approval is required": {
      settings: { defaultBranch: { protected: true, requiredApprovals: 0 } },
      expect: "fail",
      message: /does not require 1 approving review/,
    },
    "fails when the provider reports no number at all": { settings: { defaultBranch: { protected: true } }, expect: "fail" },
    "the number of approvals is a parameter": {
      settings: { defaultBranch: { protected: true, requiredApprovals: 1 } },
      params: { minApprovals: 2 },
      expect: "fail",
      message: /does not require 2 approving review/,
    },
    "is blocked while the branch is unprotected": { settings: { defaultBranch: { protected: false } }, expect: "blocked" },
  },
  { with: ["../default-branch-protected/recipe.yml"] },
);
