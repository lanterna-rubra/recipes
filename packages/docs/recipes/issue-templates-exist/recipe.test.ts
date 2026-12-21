import { testRecipe } from "@lanterna-rubra/sdk/testing";

import recipe from "./recipe.ts";

testRecipe(recipe, {
  "Azure DevOps keeps the templates of work items in the project, not in the repository: it does not apply there": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "README.md": "# x" },
    expect: "not_applicable",
  },
  "passes with a template": {
    files: { ".github/ISSUE_TEMPLATE/bug_report.md": "x" },
    expect: "pass",
    data: { paths: [".github/ISSUE_TEMPLATE/bug_report.md"] },
  },
  "passes with an issue form": { files: { ".github/ISSUE_TEMPLATE/bug.yml": "name: Bug" }, expect: "pass" },
  "passes with the single template of old": { files: { ".github/ISSUE_TEMPLATE.md": "x" }, expect: "pass" },
  "the configuration of the chooser is not a template": {
    files: { ".github/ISSUE_TEMPLATE/config.yml": "blank_issues_enabled: false" },
    expect: "fail",
    evidence: [{ path: ".github/ISSUE_TEMPLATE", detail: "holds only the configuration of the chooser" }],
  },
  "a template beside the configuration counts": {
    files: { ".github/ISSUE_TEMPLATE/config.yml": "blank_issues_enabled: false", ".github/ISSUE_TEMPLATE/bug.yml": "name: Bug" },
    expect: "pass",
    data: { paths: [".github/ISSUE_TEMPLATE/bug.yml"] },
  },
  "a pull request template is not one": { files: { ".github/pull_request_template.md": "x" }, expect: "fail" },
  "fails without any, and the fix adds a bug report and a feature request": {
    files: { "README.md": "# x" },
    expect: "fail",
    message: /^No issue template found in \.github\/ISSUE_TEMPLATE\//,
    fix: {
      files: {
        ".github/ISSUE_TEMPLATE/bug_report.md": /^---\nname: Bug report\n[\s\S]*\nlabels: bug\n---\n\n## What happened\n/,
        ".github/ISSUE_TEMPLATE/feature_request.md": /^---\nname: Feature request\n[\s\S]*\nlabels: enhancement\n---\n\n## The problem\n/,
      },
    },
  },
});
