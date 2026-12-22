<p align="center"><img src="https://avatars.githubusercontent.com/u/369867622?s=200" width="120" alt="Lanterna Rubra"></p>

# Lanterna Rubra recipes

The community library of recipes for [Lanterna Rubra](https://github.com/lanterna-rubra/lanterna-rubra):
standards that many organizations share, written once and reviewed in the open.

The library is a set of packages, one per subject — a language, a build tool, a platform. An
organization installs the packages it wants in its control repo, names them, and applies their
recipes by policy. Nothing of a package applies until a policy says so.

> **Status: early.** The first packages are on npm at `0.1.0`. What is planned is in
> [TODO.md](TODO.md).

## Packages

| Package | Subject | Recipes |
|---|---|---|
| [`@lanterna-rubra/recipes-contents`](packages/contents) | What a repository should and should not hold | 3 |
| [`@lanterna-rubra/recipes-docs`](packages/docs) | The documents a repository keeps for the people who use it and contribute to it | 8 |
| [`@lanterna-rubra/recipes-monorepo`](packages/monorepo) | Repositories that hold several packages | 1 |
| [`@lanterna-rubra/recipes-ownership`](packages/ownership) | Who owns the code of a repository | 3 |
| [`@lanterna-rubra/recipes-settings`](packages/settings) | How a repository is configured on its platform | 5 |

Every recipe is listed in [RECIPES.md](RECIPES.md): what must be true, its severity and
category, whether it has a fix, and whether it is stable or still experimental.

The product ships no recipes of its own: the fourteen it had before 0.5 have their
counterparts here, most of them wider. A recipe names a provider in its id only when it is about that provider alone; none of
these is. Most are evaluated wherever a repository is, on GitHub or at Azure DevOps, and read what each
provider has; a few have nothing to read at one of them, declare the other in `providers`, and are
`not_applicable` there. The index says which.

## Layout

```
packages/<subject>/            one package: @lanterna-rubra/recipes-<subject>
├── package.json               "lanterna-rubra": { "kind": "recipes" } marks it for lr
├── recipes/<id>/              one directory per recipe; in a catalog it is <subject>.<id>
│   ├── recipe.yml | recipe.ts
│   ├── recipe.test.ts
│   └── fixtures/
└── templates/<subject>-*.hbs  templates the fixes render
scripts/check-library.ts       the library's own rules, on top of lr validate
scripts/check-checklist.ts     the review checklist, as far as a program can decide it
scripts/build-index.ts         writes RECIPES.md from what the recipes say of themselves
```

## Working on it

```bash
bun install
bun run check
```

`bun run check` type-checks, checks the formatting, and then in every package runs
`lr validate`, the library's rules and the recipes' tests, and holds every recipe to the part
of the review checklist a program can decide ([CONTRIBUTING.md](CONTRIBUTING.md)), and checks
that [RECIPES.md](RECIPES.md) is current: `bun run index` writes it again after a recipe
changed. Inside a package, `lr` works as it does in a control repo: `lr recipe new <id>`, `lr test`, `lr validate`, `lr run --repo <path>`.

`bun install` brings `lr` with it. To check against a checkout of `lanterna-rubra` instead:
`LR="bun $PWD/../lanterna-rubra/packages/cli/src/bin.ts" bun run check`.

## Releases

Each package has a version of its own, and is released by itself. Nobody writes a version or
a changelog by hand: [release-please](https://github.com/googleapis/release-please) reads the
commits on `main`, which follow [Conventional Commits](https://www.conventionalcommits.org),
and keeps one pull request open that holds the next version of every package that changed
and its changelog. Merging that pull request is the release:

1. a tag and a GitHub release for each package in it — `recipes-docs-v0.2.0`;
2. its tarball, packed by Bun and staged on npm. Nothing is public until an owner of the
   package approves it there: `npm stage list`, then `npm stage approve <stage-id>`.

A commit counts for the packages whose files it changes. `fix:` is a patch and `feat:` a minor
version; a commit marked as breaking — `feat!:`, or a `BREAKING CHANGE:` footer — is a major
version, and a minor one while the package is below 1.0.0. Other types release nothing.

No token is kept anywhere: npm trusts the workflow `release.yml` of this repository, which
each package is told once on npmjs.com (*Settings → Trusted publisher*). **A new package** is
two more steps: its path in `release-please-config.json`, and that setting on npm.

The workflow can also be run by hand, and then stages every package whose version is not on
the registry — for a release whose packages did not get there. From a machine:
`bun run publish:npm --dry-run` packs and says what would be published.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) says what belongs here and what a recipe is reviewed against.

## Security

A vulnerability is reported privately: [SECURITY.md](SECURITY.md) says how, and what counts as
one in a library of recipes.

## License

[MIT](LICENSE)
