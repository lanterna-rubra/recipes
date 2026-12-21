import { testRecipe } from "@lanterna-rubra/sdk/testing";

import recipe from "./recipe.ts";

testRecipe(recipe, {
  "Azure DevOps reads no CODEOWNERS file: it does not apply there, with one or without": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { CODEOWNERS: "* @acme/platform\n" },
    expect: "not_applicable",
  },
  "passes when CODEOWNERS is under .github": {
    files: { ".github/CODEOWNERS": "* @acme/platform\n" },
    expect: "pass",
    data: { path: ".github/CODEOWNERS", ignored: [] },
  },
  "passes at the root": { files: { CODEOWNERS: "* @a" }, expect: "pass", data: { path: "CODEOWNERS", ignored: [] } },
  "passes under docs": { files: { "docs/CODEOWNERS": "* @a" }, expect: "pass", data: { path: "docs/CODEOWNERS", ignored: [] } },
  ".github wins when several exist, and the others are named as ignored": {
    files: { CODEOWNERS: "* @a", ".github/CODEOWNERS": "* @b", "docs/CODEOWNERS": "* @c" },
    expect: "pass",
    data: { path: ".github/CODEOWNERS", ignored: ["CODEOWNERS", "docs/CODEOWNERS"] },
  },
  "the root wins over docs": {
    files: { CODEOWNERS: "* @a", "docs/CODEOWNERS": "* @c" },
    expect: "pass",
    data: { path: "CODEOWNERS", ignored: ["docs/CODEOWNERS"] },
  },
  "a CODEOWNERS elsewhere does not count": { files: { "src/CODEOWNERS": "* @a" }, expect: "fail" },
  "a name in another case is not read by the platform, and not here": { files: { ".github/codeowners": "* @a" }, expect: "fail" },
  "fails when missing": {
    files: { "README.md": "# x" },
    expect: "fail",
    message: /^No CODEOWNERS file found \(looked in \.github\/CODEOWNERS, CODEOWNERS, docs\/CODEOWNERS\)/,
    evidence: [{ path: ".github/CODEOWNERS", detail: "not found" }],
  },
});
