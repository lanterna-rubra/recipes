import { testRecipe } from "@lanterna-rubra/sdk/testing";

import recipe, { LICENSES } from "./recipe.ts";

const repo = { name: "billing-api", fullName: "acme/billing-api" };
const now = new Date("2027-03-01T00:00:00Z");

testRecipe(recipe, {
  "the same at Azure DevOps": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { LICENSE: "MIT" },
    expect: "pass",
  },
  "and fails there without one": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "README.md": "# x" },
    expect: "fail",
  },
  "passes with LICENSE": { files: { LICENSE: "MIT" }, expect: "pass", data: { paths: ["LICENSE"] } },
  "passes with LICENSE.md": { files: { "LICENSE.md": "MIT" }, expect: "pass" },
  "passes with the British spelling": { files: { "LICENCE.txt": "MIT" }, expect: "pass" },
  "passes with a name in lower case": { files: { "license.md": "MIT" }, expect: "pass" },
  "passes with COPYING": { files: { COPYING: "GPL" }, expect: "pass" },
  "passes with UNLICENSE": { files: { UNLICENSE: "x" }, expect: "pass" },
  "passes with two licenses side by side, and names both": {
    files: { "LICENSE-APACHE": "x", "LICENSE-MIT": "x" },
    expect: "pass",
    data: { paths: ["LICENSE-APACHE", "LICENSE-MIT"] },
  },
  "passes with the LICENSES directory of the REUSE convention": { files: { "LICENSES/MIT.txt": "x" }, expect: "pass" },
  "a license of a package inside the repository is not the repository's": { files: { "packages/a/LICENSE": "MIT" }, expect: "fail" },
  "a file that only begins like one is not one": { files: { "LICENSING.md": "x", "license-checker.json": "{}" }, expect: "fail" },

  "fails without one; unless a policy names a license, the fix states that none is granted": {
    files: { "README.md": "# x" },
    repo,
    now,
    expect: "fail",
    message: /^No license file found at the repository root/,
    fix: {
      files: { LICENSE: /^Copyright \(c\) 2027 acme\. All rights reserved\.\n\nThis repository and everything in it are proprietary\./ },
    },
  },
  "the holder is the one a policy names": {
    files: { "README.md": "# x" },
    repo,
    now,
    params: { license: "MIT", holder: "Acme & Sons, Inc." },
    expect: "fail",
    fix: { files: { LICENSE: /^MIT License\n\nCopyright \(c\) 2027 Acme & Sons, Inc\.\n\nPermission is hereby granted, free of charge/ } },
  },
});

// Every license the parameter accepts has its text, and the text is that license's.
const FIRST_LINES: Record<(typeof LICENSES)[number], RegExp> = {
  proprietary: /^Copyright \(c\) 2027 acme\. All rights reserved\./,
  MIT: /^MIT License\n\nCopyright \(c\) 2027 acme\n/,
  "Apache-2.0": /^\s+Apache License\n\s+Version 2\.0, January 2004\n/,
  "BSD-2-Clause": /^BSD 2-Clause License\n\nCopyright \(c\) 2027, acme\n/,
  "BSD-3-Clause": /^BSD 3-Clause License\n\nCopyright \(c\) 2027, acme\n/,
  ISC: /^ISC License\n\nCopyright \(c\) 2027,? acme\n/,
  "MPL-2.0": /^Mozilla Public License Version 2\.0\n/,
  "GPL-3.0": /^\s+GNU GENERAL PUBLIC LICENSE\n\s+Version 3, 29 June 2007\n/,
  "AGPL-3.0": /^\s+GNU AFFERO GENERAL PUBLIC LICENSE\n\s+Version 3, 19 November 2007\n/,
  Unlicense: /^This is free and unencumbered software released into the public domain\./,
};

testRecipe(
  recipe,
  Object.fromEntries(
    LICENSES.map((license) => [
      `the fix adds ${license} when a policy names it`,
      {
        files: { "README.md": "# x" },
        repo,
        now,
        params: { license },
        expect: "fail" as const,
        fix: { files: { LICENSE: FIRST_LINES[license] } },
      },
    ]),
  ),
);
