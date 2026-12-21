import { testRecipe } from "@lanterna-rubra/sdk/testing";

testRecipe("recipe.yml", {
  "passes with a template under .github": { files: { ".github/pull_request_template.md": "x" }, expect: "pass" },
  "passes with a template at the root, in upper case": { files: { "PULL_REQUEST_TEMPLATE.md": "x" }, expect: "pass" },
  "passes with a template under docs": { files: { "docs/pull_request_template.md": "x" }, expect: "pass" },
  "passes with a directory of several": { files: { ".github/PULL_REQUEST_TEMPLATE/release.md": "x" }, expect: "pass" },
  "an issue template is not one": { files: { ".github/ISSUE_TEMPLATE/bug_report.md": "x" }, expect: "fail" },
  "fails without one, and the fix adds one under .github": {
    files: { "README.md": "# x" },
    expect: "fail",
    message: /^No pull request template found/,
    fix: { files: { ".github/pull_request_template.md": /^## What changes\n[\s\S]*## How it was checked\n/ } },
  },
});
