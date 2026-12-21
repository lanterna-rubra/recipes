# Contributing

## What belongs here

A recipe belongs in this library when many organizations would want it and none would need to
change its code: what differs between them is a parameter. A rule of one organization belongs
in that organization's control repo.

## Where it goes

A package per subject, `packages/<subject>`, published as `@lanterna-rubra/recipes-<subject>`.
A recipe is a directory of its own with its test and its fixtures:

```
packages/<subject>/recipes/<what-is-true>/
├── recipe.yml        or recipe.ts
├── recipe.test.ts
└── fixtures/
```

The id says what is true, and nothing of the package: in a catalog a recipe goes by its
package's namespace — the subject — a dot, and its id, `docs.readme-exists`. Inside the
package, in `dependsOn`, in `ctx.dep` and in tests, a recipe is named by its id alone.

A new subject is a new package: `lr init packages/<subject> --package --name @lanterna-rubra/recipes-<subject>`.

## The rules

Checked by `bun run check`, on every pull request:

- A recipe's id does not begin with the package's subject: the namespace says it already.
- The name of every template begins with the package's subject, and no template name appears
  in two packages: templates are one set of names across every package a control repo names.
- No id appears in two packages either, for as long as the packages work with versions of the
  engine before 0.6, which have no namespaces.
- A recipe is `recipes/<id>/recipe.yml` or `recipe.ts`, with a `recipe.test.ts` beside it.
- `lr validate` reports nothing in the package, warnings included.
- The tests pass, and the code is formatted (`bun run format`).
- The package has owners: a line of its own in `.github/CODEOWNERS`, `/packages/<subject>/`.
- [RECIPES.md](RECIPES.md), the index of the library, is what the recipes say: it is written by
  `bun run index`, never by hand, and a change to a recipe's title, severity, category, tags or
  fix comes with the file written again.

And, of the checklist a recipe is reviewed against, what a program can decide. Each rule has a
name, which the check prints beside what it found:

| Rule | What is checked |
|---|---|
| `provider-in-id` | A recipe that declares one provider in `providers` names it in its id, or its package does in its subject — `github.…`, or `settings.github-…` — and a name that names a provider belongs to a recipe that declares that provider alone. |
| `runtime-dependencies` | A package has no `dependencies`, and asks for no peer but `@lanterna-rubra/sdk`. |
| `runtime-imports` | Recipe code imports from `@lanterna-rubra/sdk`, from `@lanterna-rubra/sdk/parsers` and from files of its own package. Tests may import the test helpers. |
| `id-version` | No part of an id is a version number: `v2`, `3`, `1.2`. |
| `description` | A recipe has a description, and it is not its title again. |
| `param-default` | Every parameter has a default. |
| `deterministic` | Recipe code reads no wall clock (`Date.now`, `new Date()`: use `ctx.clock`), no randomness and nothing of the process it runs in, calls no `fetch` (use `ctx.http`) and sets no timer. Of the runtime it uses parsers alone: `Bun.YAML`, `Bun.TOML`, `Bun.JSONC`, `Bun.semver`. |
| `test-pass`, `test-fail` | The recipe's test has a case that expects `pass` and a case that expects `fail`. |
| `test-not-applicable` | A recipe that declares `appliesTo` or `providers` has a case that expects `not_applicable`. |
| `maturity` | A recipe that is not yet stable says so with the tag `experimental`, and in no other way: no `stable`, `beta`, `alpha`, `preview`, `draft` or `wip`. |

A recipe that has a reason to break one of these says so in a comment in one of its own files,
where a reviewer reads it:

```ts
// checklist: allow test-fail — a detection has no failing result: it passes with what it found, or does not apply
```

The reason is required and stays on that line. An allowance for a rule the recipe keeps is
reported as a problem, so none outlives its reason.

Checked by a reviewer — what is left of the checklist, and what the rules above cannot see:

- **One thing.** Two rules are two recipes, linked with `dependsOn` if one needs the other.
- **A recipe about every provider names none**, and its test has a case for a repository of
  each: `repo: { provider: "azure-devops", … }`, with the settings as that provider presents
  them — what the service has no counterpart for is absent, never `false`. Where providers
  differ — a place a file is read from, a syntax, a field of the settings — the recipe reads
  each one's own, chosen by `ctx.repo.provider`, and its code says so where it does. Where a
  provider that is not supported yet will need something of it, the code says so in a comment
  that begins `TODO(providers):`.
- **A recipe that has nothing to read at one provider** declares the others in `providers`
  and is `not_applicable` there. If the rule is not that provider's own — a description, a
  CODEOWNERS file — its id names none, and it says so with an allowance of `provider-in-id`.
- **Declarative unless the rule needs logic.** A declarative recipe runs no code of its own, and
  a reviewer should not have to read TypeScript to learn that a file must exist.
- **An id that reads as a statement** of what is true — `base-image-pinned`, in the package
  `docker`. No organization names.
- **A title that says what must be true**, and a description that says why it matters to someone
  who has never heard of the rule.
- **A failure message that tells the owner what to do**, with evidence that points at files and
  lines where it can.
- **`appliesTo` for what the rule is not about**, so that those repositories are `not_applicable`
  and not a meaningless `pass`.
- **Defaults that are the common practice.**
- **No dependence on order**, and nothing else outside `ctx` that the `deterministic` rule does
  not know to look for.
- **Tests for the near-misses a reader would wonder about**, beside the cases the rules ask for.
- **A fix, if there is one, changes the minimum** and never guesses what only the owners know.
  A recipe without a fix is better than a fix that is wrong.
- **An allowance**, when the change adds one: that its reason holds.

## Maturity

A recipe is **stable** or **experimental**, and says which with one tag:

```yaml
metadata:
  tags: [experimental]
```

A recipe without the tag is stable. Nothing else says it — not another tag, not the version, not
the title — so that the [index](RECIPES.md), and whoever writes a policy, read one thing.

- **Stable** is a promise to whoever applies the recipe: a change that can turn a passing
  repository into a failing one is a major version of the recipe, and of its package
  ([Versions](#versions)).
- **Experimental** is a recipe that is here to be tried. Its check, its parameters and its
  defaults may change in any release, and it may be withdrawn. It keeps every other rule of
  this page: tests, a description, defaults, owners. Whoever applies one applies it as
  `advisory`.
- **A recipe becomes stable** in a pull request that removes the tag, and says what it was
  tried on: the repositories it was run over, and that what it found there was right. From
  that release on, the promise holds.
- **A stable recipe does not become experimental again.** One that turned out wrong is fixed in
  a major version, or replaced by a recipe with another id.

A new recipe may come in either way. One whose rule is settled practice — a file that must
exist — can be stable from its first release; one that parses, guesses or reads a setting that
differs between providers is better tried first.

## Owners

Every package has named owners in `.github/CODEOWNERS`, and a change to a package is reviewed
by them. A new package comes with its line; `bun run check` fails without it.

## Versions

A change that can turn a passing repository into a failing one is a major version of the
recipe, and of its package.

A recipe's version is written in the recipe. A package's version is not written by hand: it
follows from the commits that change the package, so a commit message says what kind of
change it is, in the form of [Conventional Commits](https://www.conventionalcommits.org) —
`feat(docs): a recipe for the support file`, `fix(monorepo): read Yarn's workspaces object`.
`feat` and `fix` are released; `feat!`, or a `BREAKING CHANGE:` footer, is the major version
above. A pull request is merged as one commit, so its title is that message.
