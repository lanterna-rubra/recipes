import { expect, test } from "bun:test";

import { runRecipe, testRecipe } from "@lanterna-rubra/sdk/testing";

import codeownersExists from "../codeowners-exists/recipe.ts";
import recipe, { removeOwnersFromLine } from "./recipe.ts";

const org = { members: ["alice", "bob"], teams: { platform: ["alice"], payments: ["bob"] } };

testRecipe(
  recipe,
  {
    "Azure DevOps reads no CODEOWNERS file: it does not apply there": {
      repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
      files: { CODEOWNERS: "* @mallory\n" },
      expect: "not_applicable",
      org,
    },
    "passes when every owner is a member or a team": {
      files: { CODEOWNERS: "*       @alice @acme/platform\n/pay/   @Bob @acme/payments\n" },
      expect: "pass",
      org,
    },
    "e-mail owners are left alone": { files: { CODEOWNERS: "* someone@example.com @alice\n" }, expect: "pass", org },
    "fails for a former member and a deleted team, and removes exactly those": {
      files: {
        ".github/CODEOWNERS": "# Owners\n*        @alice @mallory   # default\n/legacy/ @acme/old-team @bob\n/docs/   @alice\n",
      },
      expect: "fail",
      message: ".github/CODEOWNERS names 2 owners not in the organization: @mallory, @acme/old-team",
      evidence: [
        { path: ".github/CODEOWNERS", line: 2, detail: "@mallory is not in the organization" },
        { path: ".github/CODEOWNERS", line: 3, detail: "@acme/old-team is not in the organization" },
      ],
      org,
      fix: {
        files: { ".github/CODEOWNERS": "# Owners\n*        @alice   # default\n/legacy/ @bob\n/docs/   @alice\n" },
      },
    },
    "an owner that is a prefix of another is not confused with it": {
      files: { CODEOWNERS: "* @al @alice\n" },
      expect: "fail",
      org,
      fix: { files: { CODEOWNERS: "* @alice\n" } },
    },
    "is blocked when there is no CODEOWNERS file": { files: {}, expect: "blocked", org },
  },
  { with: [codeownersExists] },
);

// The dependency's result can also be supplied directly.
testRecipe(recipe, {
  "reads the file from wherever the dependency found it": {
    files: { "docs/CODEOWNERS": "* @ghost\n" },
    expect: "fail",
    org,
    deps: { "codeowners-exists": { status: "pass", data: { path: "docs/CODEOWNERS", ignored: [] } } },
  },
});

/** The fix of a failing case, which must have been produced and verified. */
async function fixOf(codeowners: string) {
  const run = await runRecipe(recipe, { files: { CODEOWNERS: codeowners }, org }, { with: [codeownersExists] });
  const fix = await run.fix();
  if (fix.status !== "fixed") throw new Error(`expected a fix, got ${fix.status}`);
  return fix;
}

test("the pull request names the paths the fix leaves without an owner", async () => {
  const fix = await fixOf("*        @alice @mallory\n/legacy/ @mallory\n");
  expect(fix.body).toContain("That leaves this path without an owner");
  expect(fix.body).toContain("- `/legacy/` (line 2)");
});

test("the pull request says so when every line still has an owner", async () => {
  expect((await fixOf("* @alice @mallory\n")).body).toContain("Every line it touches still has an owner.");
});

test("removeOwnersFromLine keeps pattern, spacing and comments", () => {
  expect(removeOwnersFromLine("/src/  @a @b @c  # note", ["@b"])).toBe("/src/  @a @c  # note");
  expect(removeOwnersFromLine("/src/ @a.b @axb", ["@a.b"])).toBe("/src/ @axb");
  expect(removeOwnersFromLine("* @only", ["@only"])).toBe("*");
});
