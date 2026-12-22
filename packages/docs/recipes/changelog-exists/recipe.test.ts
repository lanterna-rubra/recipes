import { testRecipe } from "@lanterna-rubra/sdk/testing";

// Each case is a repository state (a directory under fixtures/, or inline `files`)
// and the status the recipe must report for it.
testRecipe("recipe.yml", {
  "the same at Azure DevOps": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    fixture: "fixtures/passing",
    expect: "pass",
  },
  "and fails there without one": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    fixture: "fixtures/failing",
    expect: "fail",
  },
  "passes when the changelog exists": { fixture: "fixtures/passing", expect: "pass" },
  "fails when it is missing, and the fix adds it": {
    fixture: "fixtures/failing",
    expect: "fail",
    message: "No CHANGELOG.md found at the repository root.",
    fix: { files: { "CHANGELOG.md": /^# Changelog/ } },
  },
});
