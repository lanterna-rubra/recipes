import { testRecipe } from "@lanterna-rubra/sdk/testing";

import codeownersExists from "../codeowners-exists/recipe.ts";
import recipe from "./recipe.ts";

testRecipe(
  recipe,
  {
    "Azure DevOps reads no CODEOWNERS file: it does not apply there": {
      repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
      files: { CODEOWNERS: "not a line of owners\n" },
      expect: "not_applicable",
    },
    "passes for users, teams and e-mail addresses, with comments": {
      files: { ".github/CODEOWNERS": "# Owners\n*       @acme/platform\n/docs/  @alice docs@example.com  # writers\n" },
      expect: "pass",
    },
    "a pattern with no owner is valid: it clears ownership for that path": {
      files: { CODEOWNERS: "*        @acme/platform\n/vendor/\n" },
      expect: "pass",
    },
    "fails for an owner that is not a handle or an address, and names the line": {
      files: { CODEOWNERS: "* @acme/platform\n/src/ alice\n/docs/ @bob\n" },
      expect: "fail",
      message: /^CODEOWNERS has 1 malformed line; the first is line 2: invalid owner alice/,
      evidence: [{ path: "CODEOWNERS", line: 2, detail: "invalid owner alice: expected @user, @org/team or an e-mail address" }],
    },
    "fails for a line that begins with an owner": {
      files: { CODEOWNERS: "@alice /src/\n" },
      expect: "fail",
      message: /the line starts with an owner \(@alice\)/,
    },
    "fails for a negated pattern": { files: { CODEOWNERS: "* @a\n!/vendor/ @b\n" }, expect: "fail", message: /line 2: negated patterns/ },
    "counts every malformed line": {
      files: { CODEOWNERS: "/a/ x\n/b/ y\n* @a\n" },
      expect: "fail",
      message: /^CODEOWNERS has 2 malformed lines; the first is line 1/,
    },
    "fails for a file of comments only": {
      files: { CODEOWNERS: "# to be filled in\n\n" },
      expect: "fail",
      message: /^CODEOWNERS does not assign an owner to anything/,
    },
    "reads the file from wherever it is in effect": {
      files: { "docs/CODEOWNERS": "/src/ nobody\n" },
      expect: "fail",
      message: /^docs\/CODEOWNERS has 1 malformed line/,
    },
    "is blocked when there is no CODEOWNERS file": { files: { "README.md": "# x" }, expect: "blocked" },

    "without the parameter, a file with no line for every file passes": {
      files: { CODEOWNERS: "/src/ @acme/platform\n" },
      expect: "pass",
    },
    "with the parameter, it fails": {
      files: { CODEOWNERS: "/src/ @acme/platform\n" },
      params: { requireCatchAll: true },
      expect: "fail",
      message: /^CODEOWNERS has no line for every file/,
    },
    "with the parameter, a line for every file passes": {
      files: { CODEOWNERS: "* @acme/platform\n/src/ @acme/payments\n" },
      params: { requireCatchAll: true },
      expect: "pass",
    },
    "with the parameter, the last line for every file is the one that counts": {
      files: { CODEOWNERS: "* @acme/platform\n/src/ @acme/payments\n*\n" },
      params: { requireCatchAll: true },
      expect: "fail",
      message: /but it names no owner \(line 3\)/,
      evidence: [{ path: "CODEOWNERS", line: 3, detail: "* has no owner" }],
    },
  },
  { with: [codeownersExists] },
);
