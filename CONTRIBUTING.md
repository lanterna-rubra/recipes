# Contributing

## What belongs here

A recipe belongs in this library when many organizations would want it and none would need to
change its code: what differs between them is a parameter. A rule of one organization belongs
in that organization's control repo.

A recipe that nearly every organization wants, about any repository at all, may belong in the
product's standard catalog instead.

## Where it goes

A package per subject, `packages/<subject>`, published as `@lanterna-rubra/recipes-<subject>`.
A recipe is a directory of its own with its test and its fixtures:

```
packages/<subject>/recipes/<subject>-<what-is-true>/
├── recipe.yml        or recipe.ts
├── recipe.test.ts
└── fixtures/
```

A new subject is a new package: `lr init packages/<subject> --package --name @lanterna-rubra/recipes-<subject>`.

## The rules

Checked by `bun run check`:

- The recipe's id, and the name of every template, begins with the package's subject. Ids and
  template names are one set across every package a control repo names.
- No id and no template name appears in two packages.
- A recipe is `recipes/<id>/recipe.yml` or `recipe.ts`, with a `recipe.test.ts` beside it.
- `lr validate` reports nothing in the package, warnings included.
- The tests pass, and the code is formatted (`bun run format`).

Checked by a reviewer:

- **One thing.** Two rules are two recipes, linked with `dependsOn` if one needs the other.
- **A provider in the id only when the recipe is about that provider alone.** Such a recipe
  begins with the provider's name — `github-…`, in the `github` package — and declares
  `providers`. A recipe about every provider names none, and where another provider will need
  something of it — a place a file is read from, a syntax, a field of the settings — its code
  says so in a comment that begins `TODO(providers):`.
- **Declarative unless the rule needs logic.** A declarative recipe runs no code of its own, and
  a reviewer should not have to read TypeScript to learn that a file must exist.
- **Nothing at run time but the SDK.** A code recipe imports from `@lanterna-rubra/sdk` and from
  files of its own package. No other dependency.
- **An id that reads as a statement**: the subject, then what is true — `docker-base-image-pinned`.
  No organization names, no version numbers.
- **A title that says what must be true**, and a description that says why it matters to someone
  who has never heard of the rule.
- **A failure message that tells the owner what to do**, with evidence that points at files and
  lines where it can.
- **`appliesTo` for what the rule is not about**, so that those repositories are `not_applicable`
  and not a meaningless `pass`.
- **Every parameter has a default**, and the defaults are the common practice.
- **Deterministic**: no wall clock (use `ctx.clock`), no dependence on order, nothing outside `ctx`.
- **Tests**: a passing case, a failing case, a `not_applicable` case when `appliesTo` is used,
  and the near-misses a reader would wonder about.
- **A fix, if there is one, changes the minimum** and never guesses what only the owners know.
  A recipe without a fix is better than a fix that is wrong.

## Versions

A change that can turn a passing repository into a failing one is a major version of the
recipe, and of its package.

A recipe's version is written in the recipe. A package's version is not written by hand: it
follows from the commits that change the package, so a commit message says what kind of
change it is, in the form of [Conventional Commits](https://www.conventionalcommits.org) —
`feat(docs): a recipe for the support file`, `fix(monorepo): read Yarn's workspaces object`.
`feat` and `fix` are released; `feat!`, or a `BREAKING CHANGE:` footer, is the major version
above. A pull request is merged as one commit, so its title is that message.
