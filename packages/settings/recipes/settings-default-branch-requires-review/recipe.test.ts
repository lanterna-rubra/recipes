import { testRecipe } from "@lanterna-rubra/sdk/testing";

testRecipe(
  "recipe.yml",
  {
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
  { with: ["../settings-default-branch-protected/recipe.yml"] },
);
