import { testRecipe } from "@lanterna-rubra/sdk/testing";

testRecipe("recipe.yml", {
  "the same at Azure DevOps": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "README.md": "# x" },
    expect: "pass",
  },
  "and fails there without one": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "main.py": "" },
    expect: "fail",
  },
  "passes with a README.md at the root": { files: { "README.md": "# x" }, expect: "pass" },
  "passes with a README without an extension": { files: { README: "x" }, expect: "pass" },
  "passes with a readme in lower case": { files: { "readme.rst": "x" }, expect: "pass" },
  "passes with a README under .github": { files: { ".github/README.md": "# x" }, expect: "pass" },
  "passes with a README under docs": { files: { "docs/README.md": "# x" }, expect: "pass" },
  "a README of a package inside the repository is not the repository's": {
    files: { "packages/a/README.md": "# a" },
    expect: "fail",
  },
  "fails without one, and the fix adds a starting point named after the repository": {
    files: { "main.go": "package main" },
    expect: "fail",
    message: /^No README found/,
    repo: { name: "billing-api" },
    fix: { files: { "README.md": /^# billing-api\n\n> \*\*TODO:\*\*/ } },
  },
});
