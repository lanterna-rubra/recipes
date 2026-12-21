# @lanterna-rubra/recipes-monorepo

A package of [Lanterna Rubra](https://github.com/lanterna-rubra/lanterna-rubra) recipes.

```
package.json   the name and version it is installed under; "lanterna-rubra": { "kind": "recipes" } marks it
recipes/       one directory per recipe: recipe.yml or recipe.ts, its test, its fixtures
templates/     Handlebars templates used by fixes
```

## Using it

In a control repo:

```bash
bun add @lanterna-rubra/recipes-monorepo
```

Then name it in `lanterna-rubra.yml`, and name the recipes you want in a policy. Nothing of a
package applies until a policy says so.

```yaml
catalog:
  packages:
    - "@lanterna-rubra/recipes-monorepo"
```

## Working on it

```bash
bun install                                   # once: installs the recipe SDK
lr recipe new something-holds --yaml            # scaffold a recipe (omit --yaml for TypeScript)
lr test                                       # run every recipe's tests
lr validate                                   # check the recipes and the package
lr run --repo ../some-checkout                # evaluate a repository on this machine with these recipes
lr fix --repo ../some-checkout --recipe <id>  # show the fix a recipe proposes
```

In a catalog a recipe goes by this package's namespace and its id, `monorepo.<id>`, so an id says
what is true and nothing of the package. Template names are shared by every package a control
repo names, so each begins with `monorepo-`. A change that can turn a passing repository into a failing
one is a major version of the recipe, and of the package.
