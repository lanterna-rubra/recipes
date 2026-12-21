import { testRecipe } from "@lanterna-rubra/sdk/testing";

testRecipe("recipe.yml", {
  "the same at Azure DevOps": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "SECURITY.md": "# x" },
    expect: "pass",
  },
  "and fails there without one": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "README.md": "# x" },
    expect: "fail",
  },
  "passes with SECURITY.md at the root": { files: { "SECURITY.md": "# x" }, expect: "pass" },
  "passes with one under .github": { files: { ".github/SECURITY.md": "# x" }, expect: "pass" },
  "passes with one under docs": { files: { "docs/SECURITY.md": "# x" }, expect: "pass" },
  "passes with one in lower case": { files: { "security.md": "# x" }, expect: "pass" },
  "a directory named security is not a policy": { files: { "security/keys.md": "x" }, expect: "fail" },
  "fails without one, and the fix adds a starting point with a place to fill in": {
    files: { "README.md": "# x" },
    expect: "fail",
    message: /^No security policy found/,
    fix: { files: { "SECURITY.md": /^# Security policy\n[\s\S]*discussion\.\n\n> \*\*TODO:\*\* say where a report goes/ } },
  },
  "the fix names where a report goes when a policy says where": {
    files: { "README.md": "# x" },
    params: { contact: "security@example.com" },
    expect: "fail",
    fix: { files: { "SECURITY.md": /discussion\.\n\nReport it privately to security@example\.com\.\n\nSay what you found/ } },
  },
});
