<p align="center"><img src="https://avatars.githubusercontent.com/u/369867622?s=200" width="120" alt="Lanterna Rubra"></p>

# Lanterna Rubra recipes

The community library of recipes for [Lanterna Rubra](https://github.com/lanterna-rubra/lanterna-rubra):
standards that many organizations share, written once and reviewed in the open.

The library is a set of packages, one per subject — a language, a build tool, a platform. An
organization installs the packages it wants in its control repo, names them, and applies their
recipes by policy. Nothing of a package applies until a policy says so.

> **Status: a skeleton.** Nothing here is published yet. What is planned, and what stands
> before a first release, is in [TODO.md](TODO.md).

## Packages

| Package | Subject | Recipes |
|---|---|---|
| [`@lanterna-rubra/recipes-docs`](packages/docs) | The documents a repository keeps for the people who use it and contribute to it | 1 |
| [`@lanterna-rubra/recipes-monorepo`](packages/monorepo) | Repositories that hold several packages | 1 |

## Layout

```
packages/<subject>/            one package: @lanterna-rubra/recipes-<subject>
├── package.json               "lanterna-rubra": { "kind": "recipes" } marks it for lr
├── recipes/<id>/              one directory per recipe; the id begins with <subject>-
│   ├── recipe.yml | recipe.ts
│   ├── recipe.test.ts
│   └── fixtures/
└── templates/<subject>-*.hbs  templates the fixes render
scripts/check-library.ts       the library's own rules, on top of lr validate
```

## Working on it

```bash
bun install
bun run check
```

`bun run check` type-checks, checks the formatting, and then in every package runs
`lr validate`, the library's rules and the recipes' tests. Inside a package, `lr` works as it
does in a control repo: `lr recipe new <id>`, `lr test`, `lr validate`, `lr run --repo <path>`.

`lr` knows a package of recipes from version 0.4.0. Until that is released, `bun run check`
uses the `lr` of a checkout of `lanterna-rubra` next to this repository.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) says what belongs here and what a recipe is reviewed against.

## License

[MIT](LICENSE)
