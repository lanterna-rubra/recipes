# @lanterna-rubra/recipes-settings

[Lanterna Rubra](https://github.com/lanterna-rubra/lanterna-rubra) recipes about how a
repository is configured on its platform.

## The recipes

Each reads the settings the engine takes when it lists the repositories, and nothing else: a
repository is not downloaded to be evaluated by them. None applies until a policy names it.

| Recipe | What must be true |
|---|---|
| `settings-default-branch-name` | The default branch has the name the organization uses |
| `settings-default-branch-protected` | Pull requests are required to change the default branch, or force pushes and deletion are refused |
| `settings-default-branch-requires-review` | A pull request into the default branch needs approvals |
| `settings-has-description` | The repository has a description |
| `settings-recently-active` | Somebody pushed to the repository in the last year |

`settings-default-branch-requires-review` depends on `settings-default-branch-protected`: while
the branch is not protected at all it is `blocked`, not failed a second time.

None has a fix. A setting is changed on the platform, by someone who may; a recipe's fix is a
pull request, and a pull request changes files.

**Parameters**, set in a policy:

| Recipe | Parameter | Default | |
|---|---|---|---|
| `settings-default-branch-name` | `names` | `["main"]` | The names a default branch may have. Several, where an organization is midway through a rename. |
| `settings-default-branch-requires-review` | `minApprovals` | `1` | Approvals a pull request needs before it can be merged. |
| `settings-has-description` | `minLength` | `1` | The fewest characters a description has. |
| `settings-recently-active` | `maxAgeDays` | `365` | Days without a push after which a repository counts as inactive. |

**What the recipes do not know.** They read what the provider reports, in the engine's own
terms, and name no provider. A provider that does not report a setting leaves it out, and the
recipe that asks for it fails: the code of each says what to check when the engine learns
another provider. On GitHub, protection is read from classic branch protection and from
rulesets together.

These five are also in the product's standard catalog, as `default-branch-name`,
`default-branch-protected`, `default-branch-requires-review`, `repo-has-description` and
`recently-active`. Apply one set or the other to a repository, not both.

```
package.json   the name and version it is installed under; "lanterna-rubra": { "kind": "recipes" } marks it
recipes/       one directory per recipe: recipe.yml or recipe.ts, its test, its fixtures
templates/     Handlebars templates used by fixes
```

## Using it

In a control repo:

```bash
bun add @lanterna-rubra/recipes-settings
```

Then name it in `lanterna-rubra.yml`, and name the recipes you want in a policy. Nothing of a
package applies until a policy says so.

```yaml
catalog:
  packages:
    - "@lanterna-rubra/recipes-settings"
```

## Working on it

```bash
bun install                                   # once: installs the recipe SDK
lr recipe new settings-something-holds --yaml # scaffold a recipe (omit --yaml for TypeScript)
lr test                                       # run every recipe's tests
lr validate                                   # check the recipes and the package
lr run --repo ../some-checkout                # evaluate a repository on this machine with these recipes
lr fix --repo ../some-checkout --recipe <id>  # show the fix a recipe proposes
```

Recipe ids and template names are shared by every package a control repo names, so begin each
with what this package is about. A change that can turn a passing repository into a failing
one is a major version of the recipe, and of the package.
