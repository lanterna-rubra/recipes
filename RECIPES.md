# Recipes

<!-- Written by `bun run index` from the recipes themselves. Do not edit: change the recipe, and run it again. -->

Every recipe of the library: 20 recipes in 5 packages.

A row is what the recipe says of itself: its title, its severity, its category and tags, and
whether it has a fix. Its directory holds the rest — the description, the parameters and the
tests.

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
| [`contents-ci-pipeline-exists`](packages/contents/recipes/contents-ci-pipeline-exists) | Repository has a CI pipeline | high | ci | — | — | stable |
| [`contents-gitignore-exists`](packages/contents/recipes/contents-gitignore-exists) | Repository has a .gitignore | low | contents | — | yes | stable |
| [`contents-no-large-files`](packages/contents/recipes/contents-no-large-files) | Repository contains no large files | low | contents | — | — | stable |

## docs

[`@lanterna-rubra/recipes-docs`](packages/docs) — The documents a repository keeps for the people who use it and contribute to it.

| Recipe | What must be true | Severity | Category | Tags | Fix | Maturity |
|---|---|---|---|---|---|---|
| [`docs-changelog-exists`](packages/docs/recipes/docs-changelog-exists) | Repository has a changelog | low | documentation | — | yes | stable |
| [`docs-code-of-conduct-exists`](packages/docs/recipes/docs-code-of-conduct-exists) | Repository has a code of conduct | low | documentation | community | yes | stable |
| [`docs-contributing-exists`](packages/docs/recipes/docs-contributing-exists) | Repository has a contributing guide | low | documentation | community | yes | stable |
| [`docs-issue-templates-exist`](packages/docs/recipes/docs-issue-templates-exist) | Issues start from templates | low | documentation | community | yes | stable |
| [`docs-license-exists`](packages/docs/recipes/docs-license-exists) | Repository has a license | medium | legal | community | yes | stable |
| [`docs-pull-request-template-exists`](packages/docs/recipes/docs-pull-request-template-exists) | Pull requests start from a template | low | documentation | community | yes | stable |
| [`docs-readme-exists`](packages/docs/recipes/docs-readme-exists) | Repository has a README | medium | documentation | community | yes | stable |
| [`docs-security-policy-exists`](packages/docs/recipes/docs-security-policy-exists) | Repository has a security policy | medium | security | community | yes | stable |

## monorepo

[`@lanterna-rubra/recipes-monorepo`](packages/monorepo) — Repositories that hold several packages.

| Recipe | What must be true | Severity | Category | Tags | Fix | Maturity |
|---|---|---|---|---|---|---|
| [`monorepo-detected`](packages/monorepo/recipes/monorepo-detected) | Repository is a monorepo | low | detection | detection, monorepo | — | stable |

## ownership

[`@lanterna-rubra/recipes-ownership`](packages/ownership) — Who owns the code of a repository.

| Recipe | What must be true | Severity | Category | Tags | Fix | Maturity |
|---|---|---|---|---|---|---|
| [`ownership-codeowners-exists`](packages/ownership/recipes/ownership-codeowners-exists) | Repository has a CODEOWNERS file | high | ownership | — | — | stable |
| [`ownership-codeowners-owners-exist`](packages/ownership/recipes/ownership-codeowners-owners-exist) | Everyone in CODEOWNERS is a current member of the organization | high | ownership | — | yes | stable |
| [`ownership-codeowners-syntax-valid`](packages/ownership/recipes/ownership-codeowners-syntax-valid) | CODEOWNERS file is well-formed | medium | ownership | — | — | stable |

## settings

[`@lanterna-rubra/recipes-settings`](packages/settings) — How a repository is configured on its platform.

| Recipe | What must be true | Severity | Category | Tags | Fix | Maturity |
|---|---|---|---|---|---|---|
| [`settings-default-branch-name`](packages/settings/recipes/settings-default-branch-name) | Default branch has the expected name | low | conventions | — | — | stable |
| [`settings-default-branch-protected`](packages/settings/recipes/settings-default-branch-protected) | Default branch is protected | high | branch-protection | — | — | stable |
| [`settings-default-branch-requires-review`](packages/settings/recipes/settings-default-branch-requires-review) | Changes to the default branch require review | high | branch-protection | — | — | stable |
| [`settings-has-description`](packages/settings/recipes/settings-has-description) | Repository has a description | low | documentation | — | — | stable |
| [`settings-recently-active`](packages/settings/recipes/settings-recently-active) | Repository has recent activity | low | lifecycle | — | — | stable |
