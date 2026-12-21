import { testRecipe } from "@lanterna-rubra/sdk/testing";

import recipe from "./recipe.ts";

testRecipe(recipe, {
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
