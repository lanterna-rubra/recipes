# Recipes

<!-- Written by `bun run index` from the recipes themselves. Do not edit: change the recipe, and run it again. -->

Every recipe of the library: 20 recipes in 5 packages.

A row is what the recipe says of itself: its title, its severity, its category and tags, and
whether it has a fix. Its directory holds the rest — the description, the parameters and the
tests.

**The name a policy writes.** In a catalog a recipe goes by its package's namespace, a dot, and
its id: `docs.readme-exists`. The namespace is the name of the package without its scope and
`recipes-`, unless the control repo gives it another. An engine before 0.6 has no namespaces
and knows a recipe by its id alone.

**Maturity.** A recipe is *stable* unless it has the tag `experimental`. A stable recipe keeps
its promise: a change that can turn a passing repository into a failing one is a major version.
An experimental one is here to be tried: its check, its parameters and its defaults may still
change in any release, so apply it as `advisory`. What makes a recipe one or the other is in
[CONTRIBUTING.md](CONTRIBUTING.md#maturity).

| Package | Subject | Recipes | Experimental |
|---|---|---|---|
| [`@lanterna-rubra/recipes-contents`](#contents) | What a repository should and should not hold | 3 | — |
| [`@lanterna-rubra/recipes-docs`](#docs) | The documents a repository keeps for the people who use it and contribute to it | 8 | — |
| [`@lanterna-rubra/recipes-monorepo`](#monorepo) | Repositories that hold several packages | 1 | — |
| [`@lanterna-rubra/recipes-ownership`](#ownership) | Who owns the code of a repository | 3 | — |
| [`@lanterna-rubra/recipes-settings`](#settings) | How a repository is configured on its platform | 5 | — |

## contents

[`@lanterna-rubra/recipes-contents`](packages/contents) — What a repository should and should not hold.

| Recipe | What must be true | Severity | Category | Tags | Fix | Maturity |
|---|---|---|---|---|---|---|
| [`ci-pipeline-exists`](packages/contents/recipes/ci-pipeline-exists) | Repository has a CI pipeline | high | ci | — | — | stable |
| [`gitignore-exists`](packages/contents/recipes/gitignore-exists) | Repository has a .gitignore | low | contents | — | yes | stable |
| [`no-large-files`](packages/contents/recipes/no-large-files) | Repository contains no large files | low | contents | — | — | stable |

## docs

[`@lanterna-rubra/recipes-docs`](packages/docs) — The documents a repository keeps for the people who use it and contribute to it.

| Recipe | What must be true | Severity | Category | Tags | Fix | Maturity |
|---|---|---|---|---|---|---|
| [`changelog-exists`](packages/docs/recipes/changelog-exists) | Repository has a changelog | low | documentation | — | yes | stable |
| [`code-of-conduct-exists`](packages/docs/recipes/code-of-conduct-exists) | Repository has a code of conduct | low | documentation | community | yes | stable |
| [`contributing-exists`](packages/docs/recipes/contributing-exists) | Repository has a contributing guide | low | documentation | community | yes | stable |
| [`issue-templates-exist`](packages/docs/recipes/issue-templates-exist) | Issues start from templates | low | documentation | community | yes | stable |
| [`license-exists`](packages/docs/recipes/license-exists) | Repository has a license | medium | legal | community | yes | stable |
| [`pull-request-template-exists`](packages/docs/recipes/pull-request-template-exists) | Pull requests start from a template | low | documentation | community | yes | stable |
| [`readme-exists`](packages/docs/recipes/readme-exists) | Repository has a README | medium | documentation | community | yes | stable |
| [`security-policy-exists`](packages/docs/recipes/security-policy-exists) | Repository has a security policy | medium | security | community | yes | stable |

## monorepo

[`@lanterna-rubra/recipes-monorepo`](packages/monorepo) — Repositories that hold several packages.

| Recipe | What must be true | Severity | Category | Tags | Fix | Maturity |
|---|---|---|---|---|---|---|
| [`detected`](packages/monorepo/recipes/detected) | Repository is a monorepo | low | detection | detection, monorepo | — | stable |

## ownership

[`@lanterna-rubra/recipes-ownership`](packages/ownership) — Who owns the code of a repository.

| Recipe | What must be true | Severity | Category | Tags | Fix | Maturity |
|---|---|---|---|---|---|---|
| [`codeowners-exists`](packages/ownership/recipes/codeowners-exists) | Repository has a CODEOWNERS file | high | ownership | — | — | stable |
| [`codeowners-owners-exist`](packages/ownership/recipes/codeowners-owners-exist) | Everyone in CODEOWNERS is a current member of the organization | high | ownership | — | yes | stable |
| [`codeowners-syntax-valid`](packages/ownership/recipes/codeowners-syntax-valid) | CODEOWNERS file is well-formed | medium | ownership | — | — | stable |

## settings

[`@lanterna-rubra/recipes-settings`](packages/settings) — How a repository is configured on its platform.

| Recipe | What must be true | Severity | Category | Tags | Fix | Maturity |
|---|---|---|---|---|---|---|
| [`default-branch-name`](packages/settings/recipes/default-branch-name) | Default branch has the expected name | low | conventions | — | — | stable |
| [`default-branch-protected`](packages/settings/recipes/default-branch-protected) | Default branch is protected | high | branch-protection | — | — | stable |
| [`default-branch-requires-review`](packages/settings/recipes/default-branch-requires-review) | Changes to the default branch require review | high | branch-protection | — | — | stable |
| [`has-description`](packages/settings/recipes/has-description) | Repository has a description | low | documentation | — | — | stable |
| [`recently-active`](packages/settings/recipes/recently-active) | Repository has recent activity | low | lifecycle | — | — | stable |
