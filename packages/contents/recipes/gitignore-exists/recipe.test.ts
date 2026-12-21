import { expect, test } from "bun:test";

import { runRecipe, testRecipe } from "@lanterna-rubra/sdk/testing";

import recipe from "./recipe.ts";

testRecipe(recipe, {
  "the same at Azure DevOps": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { ".gitignore": "node_modules/\n" },
    expect: "pass",
  },
  "and fails there without one": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "README.md": "# x" },
    expect: "fail",
  },
  "passes with a .gitignore at the root": { files: { ".gitignore": "node_modules/\n" }, expect: "pass" },
  "an empty one is one": { files: { ".gitignore": "" }, expect: "pass" },
  "one in a directory is not the repository's": { files: { "packages/a/.gitignore": "dist/\n" }, expect: "fail" },
  "fails without one, and the fix adds what every repository needs": {
    files: { "README.md": "# x" },
    expect: "fail",
    message: "No .gitignore found at the repository root.",
    evidence: [{ path: ".gitignore", detail: "not found" }],
    fix: { files: { ".gitignore": /^# Operating system\n\.DS_Store\nThumbs\.db\n[\s\S]*# Logs\n\*\.log\n$/ } },
  },
  "the fix adds what Node leaves behind where there is a package.json": {
    files: { "package.json": "{}" },
    expect: "fail",
    fix: { files: { ".gitignore": /\n\*\.log\n\n# Node\nnode_modules\/\ncoverage\/\n\*\.tsbuildinfo\n$/ } },
  },
  "a manifest counts wherever it is, and several ecosystems each get their part": {
    files: { "services/api/go.mod": "module x", "tools/requirements-dev.txt": "ruff", "infra/main.tf": "" },
    expect: "fail",
    fix: {
      files: {
        ".gitignore":
          /# Python\n__pycache__\/\n[\s\S]*# Go\n\*\.test\n\*\.out\n\n# Terraform\n\.terraform\/\n\*\.tfstate\n\*\.tfstate\.\*\n$/,
      },
    },
  },
});

/** The fix of a failing case, which must have been produced and verified. */
async function fixOf(files: Record<string, string>) {
  const fix = await (await runRecipe(recipe, { files })).fix();
  if (fix.status !== "fixed") throw new Error(`expected a fix, got ${fix.status}`);
  return fix;
}

test("the fix adds nothing for an ecosystem that is not here", async () => {
  const fix = await fixOf({ "Cargo.toml": "[package]" });
  const added = fix.changes.get(".gitignore") ?? "";
  expect(added).toContain("# Rust\ntarget/\n");
  for (const absent of ["# Node", "# Python", "# Go", "# Java", "# .NET", "# Terraform"]) expect(added).not.toContain(absent);
  expect(fix.body).toContain("and what Rust leaves behind — found here by its manifest.");
});

test("the pull request names every ecosystem it found", async () => {
  const fix = await fixOf({ "package.json": "{}", "pom.xml": "<project/>", "App.csproj": "<Project/>" });
  expect(fix.body).toContain("and what Node, Java and .NET leave behind — found here by their manifests.");
});

test("the pull request names none where it found none", async () => {
  const fix = await fixOf({ "README.md": "# x" });
  expect(fix.body).toContain("local environment files and logs.\n\nA file that is already tracked stays tracked");
});
