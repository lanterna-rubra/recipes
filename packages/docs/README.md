# @lanterna-rubra/recipes-docs

[Lanterna Rubra](https://github.com/lanterna-rubra/lanterna-rubra) recipes about the documents a
repository keeps for the people who use it and contribute to it.

## The recipes

One for each file of GitHub's community standards, and one for a changelog. Each says that
the file exists where GitHub looks for it, and each has a fix that adds a starting point.
None applies until a policy names it.

| Recipe | What must be true | The fix adds |
|---|---|---|
| `docs-readme-exists` | There is a README, in the root, `.github/` or `docs/` | `README.md`, to be filled in |
| `docs-license-exists` | There is a license file at the root | `LICENSE`, with the license a policy names |
| `docs-contributing-exists` | There is a contributing guide, in the root, `.github/` or `docs/` | `CONTRIBUTING.md`, to be filled in |
| `docs-code-of-conduct-exists` | There is a code of conduct, in the root, `.github/` or `docs/` | `CODE_OF_CONDUCT.md`: the Contributor Covenant 2.0 |
| `docs-security-policy-exists` | There is a security policy, in the root, `.github/` or `docs/` | `SECURITY.md`, to be filled in |
| `docs-issue-templates-exist` | There is an issue template or form in `.github/ISSUE_TEMPLATE/` | A bug report and a feature request |
| `docs-pull-request-template-exists` | There is a pull request template | `.github/pull_request_template.md` |
| `docs-changelog-exists` | There is a `CHANGELOG.md` | `CHANGELOG.md`, empty but for its title |

**Parameters**, set in a policy:

| Recipe | Parameter | Default | |
|---|---|---|---|
| `docs-license-exists` | `license` | `proprietary` | The license the fix adds: `MIT`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `MPL-2.0`, `GPL-3.0`, `AGPL-3.0`, `Unlicense`, or `proprietary`. |
| `docs-license-exists` | `holder` | the owner of the repository | Who holds the copyright, where the license names one. |
| `docs-code-of-conduct-exists` | `contact` | a placeholder | Where a report of unacceptable behavior goes. |
| `docs-security-policy-exists` | `contact` | a placeholder | Where a vulnerability is reported. |

**The license the fix adds.** Unless a policy names one, it is `proprietary`: a file that says
no license is granted, which is what a repository without a license file already means. A fix
that guessed an open-source license would give rights away where it guessed wrong. The texts
of the licenses are those GitHub offers; `GPL-3.0` and `AGPL-3.0` are the text of the license,
which is the same for "only" and "or later".

**The text a fix adds is a template**, `templates/docs-*.hbs`, and a control repo that has a
template of the same name replaces it. That is how an organization gives every repository its
own contributing guide or security policy: copy the template, write what is true of the
organization, and leave the recipe as it is.

**What the recipes do not know.** GitHub also shows, for a repository that has none of its own,
the files of the organization's `.github` repository. These recipes read one repository at a
time and do not see them: an organization that keeps its contributing guide, code of conduct
or security policy there leaves those recipes out of its policy. A file whose name is in mixed
case other than the usual three (`SECURITY`, `Security`, `security`) is not found either.

Three of these — a README, a license and a security policy — are also checked by recipes of
the product's standard catalog, without the fixes for the last two. Apply one or the other to
a repository, not both.

```
package.json   the name and version it is installed under; "lanterna-rubra": { "kind": "recipes" } marks it
recipes/       one directory per recipe: recipe.yml or recipe.ts, its test, its fixtures
templates/     Handlebars templates used by fixes
```

## Using it

In a control repo:

```bash
bun add @lanterna-rubra/recipes-docs
```

Then name it in `lanterna-rubra.yml`, and name the recipes you want in a policy. Nothing of a
package applies until a policy says so.

```yaml
catalog:
  packages:
    - "@lanterna-rubra/recipes-docs"
```

## Working on it

```bash
bun install                                   # once: installs the recipe SDK
lr recipe new docs-something-holds --yaml   # scaffold a recipe (omit --yaml for TypeScript)
lr test                                       # run every recipe's tests
lr validate                                   # check the recipes and the package
lr run --repo ../some-checkout                # evaluate a repository on this machine with these recipes
lr fix --repo ../some-checkout --recipe <id>  # show the fix a recipe proposes
```

Recipe ids and template names are shared by every package a control repo names, so begin each
with what this package is about. A change that can turn a passing repository into a failing
one is a major version of the recipe, and of the package.
