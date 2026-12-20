# @lanterna-rubra/recipes-contents

[Lanterna Rubra](https://github.com/lanterna-rubra/lanterna-rubra) recipes about what a
repository should and should not hold.

## The recipes

None applies until a policy names it.

| Recipe | What must be true | The fix adds |
|---|---|---|
| `contents-gitignore-exists` | There is a `.gitignore` at the root | `.gitignore`, for what is found in the repository |
| `contents-no-large-files` | No file is larger than 5 MB | |
| `contents-ci-pipeline-exists` | A pipeline of a CI system is defined in the repository | |

**Parameters**, set in a policy:

| Recipe | Parameter | Default | |
|---|---|---|---|
| `contents-no-large-files` | `maxSizeMb` | `5` | Largest file size allowed, in megabytes. |
| `contents-no-large-files` | `ignore` | none | Globs of paths that may be larger: `["test/fixtures/**", "**/*.ttf"]`. |
| `contents-ci-pipeline-exists` | `systems` | any | The CI systems that count: `github-actions`, `azure-pipelines`, `gitlab-ci`, `bitbucket-pipelines`, `circleci`, `jenkins`, `buildkite`, `travis`, `drone`, `woodpecker`, `teamcity`. |

**The `.gitignore` the fix adds** always covers operating-system and editor files, local
environment files and logs. To that it adds what each ecosystem leaves behind, where it finds
that ecosystem's manifest anywhere in the repository: Node, Python, Go, Rust, Java, .NET and
Terraform. It is a template, `templates/contents-gitignore.hbs`, and a control repo that has a
template of the same name replaces it. A file that is tracked already stays tracked.

**A CI system is not a provider.** `contents-ci-pipeline-exists` looks for the pipeline file of
each system it knows, wherever the repository is hosted, and its result names the systems it
found. With `systems`, a pipeline of another system does not count, and the failure says which
system builds the repository instead.

**What the recipes do not know.** A file kept in Git LFS is in the repository as a pointer of
a few hundred bytes, so it is never large. A pipeline that is defined in the CI system itself
and not in a file — a classic pipeline of Azure DevOps, a job configured in Jenkins — is not
seen.

These three are also in the product's standard catalog, as `gitignore-exists`,
`no-large-binaries` and `ci-workflow-exists`. Apply one set or the other to a repository, not
both.

```
package.json   the name and version it is installed under; "lanterna-rubra": { "kind": "recipes" } marks it
recipes/       one directory per recipe: recipe.yml or recipe.ts, its test, its fixtures
templates/     Handlebars templates used by fixes
```

## Using it

In a control repo:

```bash
bun add @lanterna-rubra/recipes-contents
```

Then name it in `lanterna-rubra.yml`, and name the recipes you want in a policy. Nothing of a
package applies until a policy says so.

```yaml
catalog:
  packages:
    - "@lanterna-rubra/recipes-contents"
```

## Working on it

```bash
bun install                                   # once: installs the recipe SDK
lr recipe new contents-something-holds --yaml # scaffold a recipe (omit --yaml for TypeScript)
lr test                                       # run every recipe's tests
lr validate                                   # check the recipes and the package
lr run --repo ../some-checkout                # evaluate a repository on this machine with these recipes
lr fix --repo ../some-checkout --recipe <id>  # show the fix a recipe proposes
```

Recipe ids and template names are shared by every package a control repo names, so begin each
with what this package is about. A change that can turn a passing repository into a failing
one is a major version of the recipe, and of the package.
