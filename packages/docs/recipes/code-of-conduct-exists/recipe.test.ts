import { testRecipe } from "@lanterna-rubra/sdk/testing";

testRecipe("recipe.yml", {
  "the same at Azure DevOps": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "CODE_OF_CONDUCT.md": "# x" },
    expect: "pass",
  },
  "and fails there without one": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "README.md": "# x" },
    expect: "fail",
  },
  "passes with CODE_OF_CONDUCT.md at the root": { files: { "CODE_OF_CONDUCT.md": "# x" }, expect: "pass" },
  "passes with one under .github": { files: { ".github/CODE_OF_CONDUCT.md": "# x" }, expect: "pass" },
  "passes with one under docs": { files: { "docs/CODE_OF_CONDUCT.md": "# x" }, expect: "pass" },
  "passes with one in lower case": { files: { "code_of_conduct.md": "# x" }, expect: "pass" },
  "fails without one, and the fix adds the Contributor Covenant with a place to fill in": {
    files: { "README.md": "# x" },
    expect: "fail",
    message: /^No code of conduct found/,
    fix: {
      files: { "CODE_OF_CONDUCT.md": /^# Contributor Covenant Code of Conduct\n[\s\S]*\n\[INSERT CONTACT METHOD\]\.\n[\s\S]*version 2\.0/ },
    },
  },
  "the fix names where a report goes when a policy says where": {
    files: { "README.md": "# x" },
    params: { contact: "conduct@example.com" },
    expect: "fail",
    fix: { files: { "CODE_OF_CONDUCT.md": /enforcement at\nconduct@example\.com\.\n/ } },
  },
});
