# @lanterna-rubra/recipes-ownership

[Lanterna Rubra](https://github.com/lanterna-rubra/lanterna-rubra) recipes about who owns the
code of a repository.

## The recipes

Three about the CODEOWNERS file: that there is one, that the platform can read it, and that the
people and teams it names are still there. None applies until a policy names it.

| Recipe | What must be true | The fix |
|---|---|---|
| `ownership-codeowners-exists` | There is a CODEOWNERS file in `.github/`, the root or `docs/` | |
| `ownership-codeowners-syntax-valid` | Every line is a pattern and its owners, and at least one line names an owner | |
| `ownership-codeowners-owners-exist` | Every `@user` and `@org/team` it names is in the organization | Removes those who are not |

The last two depend on the first: where there is no CODEOWNERS file they are `blocked`, not
failed, and they read the file from wherever the first found it. When a repository has more
than one, the first in the order above is the one the platform reads; the result of
`ownership-codeowners-exists` names the others as ignored.

**Parameters**, set in a policy:

| Recipe | Parameter | Default | |
|---|---|---|---|
| `ownership-codeowners-syntax-valid` | `requireCatchAll` | `false` | Also require a line for every file (`* @org/team`), so that what no other line names still has an owner. |

**The fix removes, it does not replace.** Who owns code that a former member owned is not
something a recipe can know. The pull request of `ownership-codeowners-owners-exist` takes the
names out and lists the paths that are left without an owner, for its reviewer to assign.
There is no fix that adds a CODEOWNERS file, for the same reason.

**What the recipes do not know.** An owner written as an e-mail address is not looked up. The
files and the syntax are GitHub's: GitLab's `.gitlab/CODEOWNERS` and its sections are not
read, and Azure DevOps has no such file. The code says where each of these is to be added
when the engine learns another provider.

These three are also in the product's standard catalog, as `codeowners-exists`,
`codeowners-syntax-valid` and `codeowners-members-valid`. Apply one set or the other to a
repository, not both.

```
package.json   the name and version it is installed under; "lanterna-rubra": { "kind": "recipes" } marks it
recipes/       one directory per recipe: recipe.yml or recipe.ts, its test, its fixtures
templates/     Handlebars templates used by fixes
```

## Using it

In a control repo:

```bash
bun add @lanterna-rubra/recipes-ownership
```

Then name it in `lanterna-rubra.yml`, and name the recipes you want in a policy. Nothing of a
package applies until a policy says so.

```yaml
catalog:
  packages:
    - "@lanterna-rubra/recipes-ownership"
```

## Working on it

```bash
bun install                                   # once: installs the recipe SDK
lr recipe new ownership-something-holds --yaml # scaffold a recipe (omit --yaml for TypeScript)
lr test                                       # run every recipe's tests
lr validate                                   # check the recipes and the package
lr run --repo ../some-checkout                # evaluate a repository on this machine with these recipes
lr fix --repo ../some-checkout --recipe <id>  # show the fix a recipe proposes
```

Recipe ids and template names are shared by every package a control repo names, so begin each
with what this package is about. A change that can turn a passing repository into a failing
one is a major version of the recipe, and of the package.
