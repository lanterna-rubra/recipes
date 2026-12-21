import { testRecipe } from "@lanterna-rubra/sdk/testing";

import recipe from "./recipe.ts";

testRecipe(recipe, {
  "at Azure DevOps a repository has no description to have: it does not apply": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    settings: { visibility: "private", defaultBranch: { name: "main", protected: false, requiredApprovals: 0 } },
    expect: "not_applicable",
  },
  "passes with a description": { settings: { description: "Billing API" }, expect: "pass" },
  "fails without one": { settings: {}, expect: "fail", message: /^The repository has no description\./ },
  "a blank description does not count": {
    settings: { description: "   " },
    expect: "fail",
    message: /^The repository has no description\./,
  },
  "unless a policy asks for more, a single character is a description": { settings: { description: "x" }, expect: "pass" },
  "fails for one shorter than a policy asks for": {
    settings: { description: "  api " },
    params: { minLength: 20 },
    expect: "fail",
    message: /^The repository's description is 3 characters long; at least 20 are asked for\./,
    evidence: [{ detail: 'description: "api"' }],
  },
  "passes for one as long as a policy asks for": {
    settings: { description: "Charges, refunds and invoices" },
    params: { minLength: 20 },
    expect: "pass",
  },
  "a length that is not a positive whole number is rejected before the check runs": {
    settings: { description: "x" },
    params: { minLength: 0 },
    expect: "error",
  },
});
