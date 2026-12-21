import { testRecipe } from "@lanterna-rubra/sdk/testing";

testRecipe("recipe.yml", {
  "the same at Azure DevOps": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "CONTRIBUTING.md": "# x" },
    expect: "pass",
  },
  "and fails there without one": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "README.md": "# x" },
    expect: "fail",
  },
  "passes with CONTRIBUTING.md at the root": { files: { "CONTRIBUTING.md": "# x" }, expect: "pass" },
  "passes with a guide under .github": { files: { ".github/CONTRIBUTING.md": "# x" }, expect: "pass" },
  "passes with a guide under docs": { files: { "docs/CONTRIBUTING.md": "# x" }, expect: "pass" },
  "passes with a guide in lower case, or in another markup": { files: { "contributing.rst": "x" }, expect: "pass" },
  "a guide somewhere else is not found by GitHub, and not here": { files: { "guides/CONTRIBUTING.md": "# x" }, expect: "fail" },
  "fails without one, and the fix adds a starting point": {
    files: { "README.md": "# x" },
    expect: "fail",
    message: /^No contributing guide found/,
    repo: { name: "billing-api" },
    fix: { files: { "CONTRIBUTING.md": /^# Contributing to billing-api\n[\s\S]*## Making a change\n/ } },
  },
});
