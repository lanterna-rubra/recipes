import { testRecipe } from "@lanterna-rubra/sdk/testing";

import recipe from "./recipe.ts";

const megabytes = (n: number) => "x".repeat(Math.round(n * 1024 * 1024));

testRecipe(recipe, {
  "the same at Azure DevOps": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "README.md": "# x", "logo.png": megabytes(0.2) },
    expect: "pass",
  },
  "and fails there for a file that is too large": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "dist/app.bin": megabytes(6) },
    expect: "fail",
  },
  "passes when everything is small": { files: { "README.md": "# x", "logo.png": megabytes(0.2) }, expect: "pass" },
  "fails above the default 5 MB, largest first": {
    files: { "README.md": "# x", "dist/app.bin": megabytes(6), "assets/video.mp4": megabytes(7.5) },
    expect: "fail",
    message: "2 files are larger than 5 MB; the largest is assets/video.mp4 (7.5 MB)",
    evidence: [
      { path: "assets/video.mp4", detail: "7.5 MB" },
      { path: "dist/app.bin", detail: "6.0 MB" },
    ],
  },
  "the limit is a parameter": {
    files: { "data.csv": megabytes(1.5) },
    expect: "fail",
    params: { maxSizeMb: 1 },
    message: "1 file is larger than 1 MB; the largest is data.csv (1.5 MB)",
  },
  "an invalid limit is rejected before the check runs": { files: {}, expect: "error", params: { maxSizeMb: -1 } },

  "a path a policy lets be is not counted": {
    files: { "test/fixtures/big.bin": megabytes(6), "fonts/Inter.ttf": megabytes(5.5) },
    params: { ignore: ["test/fixtures/**", "**/*.ttf"] },
    expect: "pass",
  },
  "the others still are": {
    files: { "test/fixtures/big.bin": megabytes(6), "dist/app.bin": megabytes(6) },
    params: { ignore: ["test/fixtures/**"] },
    expect: "fail",
    message: "1 file is larger than 5 MB; the largest is dist/app.bin (6.0 MB)",
    evidence: [{ path: "dist/app.bin", detail: "6.0 MB" }],
  },
  "files of one size are listed in order of path": {
    files: { "b.bin": megabytes(6), "a.bin": megabytes(6) },
    expect: "fail",
    evidence: [
      { path: "a.bin", detail: "6.0 MB" },
      { path: "b.bin", detail: "6.0 MB" },
    ],
  },
});
