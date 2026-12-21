import { testRecipe } from "@lanterna-rubra/sdk/testing";

testRecipe("recipe.yml", {
  "passes when the default branch is protected": { settings: { defaultBranch: { name: "main", protected: true } }, expect: "pass" },
  "fails when it is not": {
    settings: { defaultBranch: { name: "main", protected: false } },
    expect: "fail",
    message: /^The default branch is not protected\./,
    evidence: [{ detail: "defaultBranch.protected is false, expected true" }],
  },
  "fails when the provider reports no protection at all": { settings: {}, expect: "fail" },
});
