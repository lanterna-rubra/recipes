# TODO

What this library could hold, and what stands between this skeleton and a first release.
Everything below is a proposal: nothing is decided until it is ticked or struck out.

In the tables, **Kind** is `yaml` for a recipe that can be declarative and `ts` for one that
needs code; **Fix** says whether a fix is worth offering. Ids are suggestions, written as a
catalog names a recipe: the package's namespace, a dot, and the id the package writes.

Suggested order: the frame (§1) → `docs`, which is all declarative and already started →
detection of monorepos (§2), which proves the pattern the rest leans on and shows early what
the engine lacks → `github-actions`, where the standards matter most → `node`.

---

## 1. The frame, before a first release

- [x] **Release 0.4.0 of the tools.** `@lanterna-rubra/cli` 0.4.0 is a dev dependency here, and
      `bun run library` uses it. Its `lr validate` fails on a package without `templates/`,
      which is why `packages/monorepo/templates/` holds a `.gitkeep`.
- [x] **The SDK range.** Packages here ask for `@lanterna-rubra/sdk` `>=0.5.0 <0.10.0`. 0.4
      had recipes of its own, and refuses a package that uses one of their ids —
      `readme-exists`, `codeowners-exists` — which several ids here are since they lost their
      subject. The engine refuses a package whose range leaves its own version out: the upper
      end is moved, by a release of every package, before each minor version of the tools is
      released. The tools the library is checked with are 0.5, the newest on the registry.
- [x] **The standard catalog.** The product shipped fourteen recipes of its own, and each
      has its counterpart here: three in `docs`, three in `ownership`, five in `settings`,
      three in `contents`. Since 0.5 the product is the engine and every standard is a
      package: `lr init` names four packages of this library.
- [x] **Recipes and providers.** The engine reads Azure DevOps from 0.7, and every recipe
      here is decided: fourteen are evaluated at either provider and tested with a repository
      of each; six have nothing to read at Azure DevOps — a description, the time of the last
      push, a CODEOWNERS file, templates of issues — declare `providers: [github]`, and are
      `not_applicable` there. Their ids name no provider: the rules are not GitHub's own, and
      each says so with an allowance of `provider-in-id`. No `TODO(providers)` is left.
- [ ] **What Azure DevOps has in its own way.** Reviewers by path are a branch policy there,
      not a file: a recipe over the *required reviewers* policy would be `ownership`'s
      counterpart to CODEOWNERS. `settings.recently-active` waits for the provider to report
      the last push.
- [ ] **The repository on GitHub**: `lanterna-rubra/recipes`, public. First commit, first push.
- [x] **CI**: `bun run check` on Linux, on every pull request and on `main`.
- [x] **Publishing.** A version per package, kept by release-please from the commits; a tag
      per release, `recipes-docs-v1.2.0`; the tarball staged on npm by trusted publishing,
      which is granted per package — so every new package is a step on npm.
- [ ] **The first release**, and after it: the release pull request is opened with the
      workflow's own token, and GitHub starts no workflow for what that token does — so CI
      does not run on it. If `main` comes to require CI, release-please needs a token of an
      App or of a person.
- [ ] **Pinned actions kept current**: the workflows name actions by commit, and nothing
      moves them yet. Dependabot for `github-actions`, as in the main repository.
- [ ] **Versions.** A scaffolded recipe starts at `0.1.0`; the standard catalog starts at
      `1.0.0`. Decide what a recipe here starts at, and how a recipe's major version moves
      its package's.
- [x] **Owners.** A `CODEOWNERS` entry per package, and a rule in `scripts/check-library.ts`
      that every package has one. One owner for every package today; a package gets owners of
      its own by changing its line.
- [x] **The checklist as a check.** `scripts/check-checklist.ts` holds every recipe to the
      rules of `CONTRIBUTING.md` that a program can decide, by name, and a recipe that breaks
      one says why in a comment. What is left is a reviewer's.
- [ ] **Templates for contributions**: a pull request template that carries what is left of the
      checklist for a reviewer, and an issue form "propose a recipe".
- [ ] **A package from the registry, end to end**: a control repo installs a published package,
      names it, applies one recipe by policy, and a server evaluates with it. Owed in the main
      roadmap; this library's first release is the occasion.
- [ ] **`lr validate` in a package without `templates/`.** It stops with an error instead of
      an answer (it scans the directory without asking whether it is there), so `bun run check`
      fails here for `packages/monorepo`. To fix in the main repository.
- [ ] **A run over real repositories.** Before a recipe is released, run it with `lr run` over
      a fixed list of well-known public repositories and read the failures: a recipe that
      fails half of them is either wrong or not a standard.

---

## 2. Detection: what kind of repository is this

Most standards are about a kind of repository — a monorepo, a Node package, something that
builds a container. Saying which kind a repository is comes first, and is worth doing once.

**The pattern.** A detection is a recipe that says what a repository *is*, not whether it
complies:

- its `appliesTo` answers "is it one";
- its `check` passes, and carries what was found as `data`;
- no policy names it, so it counts in no score — a recipe that an applied recipe depends on is
  evaluated anyway;
- a standard about that kind declares `dependsOn` the detection, and is `not_applicable`
  everywhere else without repeating the question.

This works with the engine as it is. What it does not give is listed in §4.

### 2.1 `monorepo.detected` — is it a monorepo, and of what kind

Two questions that are often confused, and a repository usually answers both — pnpm
workspaces *and* Turborepo:

| | Who | Signal |
|---|---|---|
| **Workspaces** — who links the packages | npm, Yarn, Bun | `workspaces` in the root `package.json`; told apart by `packageManager`, then by the lockfile (`package-lock.json`, `yarn.lock`, `bun.lock`) |
| | pnpm | `pnpm-workspace.yaml` |
| | Deno | `workspace` in `deno.json` |
| | Cargo | `[workspace]` in `Cargo.toml` |
| | Go | `go.work` |
| | Maven | `<modules>` in the root `pom.xml` |
| | Gradle | `include` in `settings.gradle` / `settings.gradle.kts` |
| | uv | `[tool.uv.workspace]` in `pyproject.toml` |
| | .NET | a `.sln` with more than one project |
| **Runner** — who builds and tests them | Nx | `nx.json` |
| | Turborepo | `turbo.json` |
| | Lerna | `lerna.json` |
| | Rush | `rush.json` |
| | Lage | `lage.config.js` |
| | moon | `.moon/workspace.yml` |
| | Bazel | `MODULE.bazel` or `WORKSPACE` |
| | Pants | `pants.toml` |
| **Neither** | — | several manifests (`package.json`, `go.mod`, `pyproject.toml`…) in different directories and nothing that ties them: a monorepo by accident, and worth a finding of its own |

- [x] `monorepo.detected` (`ts`): `data` is `{ workspaces: [...], runners: [...], packages: [{ path, name, manifest, listedBy }] }`.
      Lists, since a repository can have Cargo and pnpm workspaces side by side. It reads what
      the repository declares: a workspace that names members, or a runner that lists more than
      one project (Nx by `project.json`, Lerna and Rush by their own files).
- [ ] What it does not read yet: a .NET solution; moon's and Bazel's own lists of projects;
      Gradle projects whose directory is set in code; Maven modules inside profiles are read
      like any other. And the monorepo by accident, which is a finding and not a detection.
- [ ] Try it on well-known public monorepos of each kind. So far it ran on the checkouts at
      hand: Bun workspaces, npm workspaces and a Deno workspace, each read correctly.
- [ ] One declarative detection per tool whose signal is a file — `monorepo.nx-detected`,
      `monorepo.turbo-detected`, `monorepo.pnpm-detected`… — so that a declarative standard
      about Nx can depend on it. Needed because a declarative recipe cannot read `data` (§4).
- [x] Resolving workspace globs to package directories is done once, in the detection. A
      recipe about the packages reads them from `ctx.dep("monorepo.detected").data` and imports
      the type from `recipes/detected/detect.ts` — a file beside a `recipe.ts` is not
      taken for a recipe, and a code recipe is bundled with what it imports.

### 2.2 Other detections

| Id | Says | Signal |
|---|---|---|
| `node.detected` | A Node package or application, and its package manager | `package.json`; `packageManager`, lockfile |
| `typescript.detected` | TypeScript is compiled here | `tsconfig.json`, `typescript` in dependencies |
| `python.detected`, `go.detected`, `rust.detected`, `java.detected`, `dotnet.detected` | The ecosystem, and its build tool | The manifest of each |
| `container.detected` | The repository builds an image | `Dockerfile`, `Containerfile`, `compose.yml` |
| `deployable.detected` | It deploys something | Helm chart, Kustomize, Terraform, serverless manifests |
| `library.detected` | It publishes a package | A manifest that is not private, a publish workflow |
| `ci.detected` | Which CI system runs here | `.github/workflows/`, `azure-pipelines.yml`, `.gitlab-ci.yml`, `Jenkinsfile`, `.circleci/` |
| `release-tool.detected` | How versions are cut | Changesets, release-please, semantic-release, GoReleaser |
| `docs-site.detected` | It builds a documentation site | Docusaurus, MkDocs, VitePress, Sphinx |

`ctx.repo.languages` already gives the provider's language statistics; a detection is for what
statistics cannot say.

---

## 3. Packages, and the standards each could hold

### `docs` — the documents a repository keeps for its people *(started)*

| Id | What must be true | Kind | Fix |
|---|---|---|---|
| `docs.changelog-exists` ✔ | There is a `CHANGELOG.md` | yaml | yes |
| `docs.readme-exists` ✔ | There is a README (root, `.github/` or `docs/`) | yaml | yes |
| `docs.license-exists` ✔ | There is a license file at the root | ts | yes: the license a policy names |
| `docs.contributing-exists` ✔ | There is a contributing guide (root, `.github/` or `docs/`) | yaml | yes |
| `docs.code-of-conduct-exists` ✔ | There is a code of conduct | yaml | yes: the Contributor Covenant |
| `docs.security-policy-exists` ✔ | There is a security policy | yaml | yes |
| `docs.pull-request-template-exists` ✔ | Pull requests start from a template | yaml | yes |
| `docs.issue-templates-exist` ✔ | Issues start from templates or forms | ts | yes |
| `docs.license-matches-manifest` | The license of the file is the one the manifest states (`package.json`, `Cargo.toml`, `pyproject.toml`) | ts | |
| `docs.license-is-allowed` | The license is one of those a policy allows | ts | |
| `docs.readme-not-a-stub` | The README is more than a title: a description and how to use or run it | ts | |
| `docs.readme-links-resolve` | Relative links and images in the README point at files that exist | ts | |
| `docs.changelog-keeps-a-format` | The changelog has dated, versioned sections | ts | |
| `docs.support-exists`, `docs.governance-exists`, `docs.funding-exists` | The community health files that are not on GitHub's checklist | yaml | |

- [x] One recipe for each file of GitHub's community standards, each with a fix that adds a
      starting point from a template.
- [ ] The files of an organization's `.github` repository, which GitHub shows for a repository
      that has none of its own: the recipes do not see them. Needs a way for a recipe to read
      another repository, or a parameter that names what the organization provides.
- [ ] Three of them — README, license, security policy — are also in the product's standard
      catalog. Decide where they live; see the note on the standard catalog in §1.
- [ ] Names in mixed case: the declarative checks list the usual three spellings. GitHub
      ignores case altogether, and a glob cannot.
- [ ] `docs.changelog-exists` is still the scaffold's wording.

### `monorepo` — repositories that hold several packages

All depend on `monorepo.detected` or on a detection of one tool.

| Id | What must be true | Kind | Fix |
|---|---|---|---|
| `monorepo.root-is-private` | The root manifest cannot be published by mistake | yaml | yes |
| `monorepo.one-package-manager` | One lockfile kind at the root, not two | yaml | |
| `monorepo.no-nested-lockfiles` | No lockfile below the root | ts | |
| `monorepo.workspace-globs-match` | Every workspace glob matches a package, and no package sits outside them | ts | |
| `monorepo.package-names-unique` | No two packages share a name | ts | |
| `monorepo.internal-dependencies-linked` | A package depends on its siblings through the workspace, not a published version | ts | yes |
| `monorepo.dependency-versions-aligned` | One version of an external dependency across packages | ts | |
| `monorepo.packages-have-owners` | `CODEOWNERS` covers every package directory | ts | |
| `monorepo.packages-publishable-or-private` | A package is private, or has what publishing needs: name, version, license, `repository.directory` | ts | |
| `monorepo.nx-default-base-is-default-branch` | Nx compares against the repository's default branch | ts | yes |
| `monorepo.turbo-outputs-declared` | Cached tasks declare their outputs | ts | |

### `github-actions` — workflows

| Id | What must be true | Kind | Fix |
|---|---|---|---|
| `github-actions.pinned-to-commit` | Third-party actions are referenced by commit, not by tag or branch | ts | |
| `github-actions.permissions-declared` | Every workflow or job states its token's permissions | ts | |
| `github-actions.no-untrusted-checkout` | No `pull_request_target` workflow checks out the pull request's code | ts | |
| `github-actions.no-script-injection` | No `${{ github.event… }}` is interpolated into a `run:` script | ts | |
| `github-actions.jobs-have-timeout` | Every job has `timeout-minutes` | ts | |
| `github-actions.no-retired-runtime` | No action that runs on a Node version GitHub has retired | ts | |
| `github-actions.updates-configured` | Dependabot or Renovate keeps the actions current | yaml | yes |
| `github-actions.workflows-parse` | Every workflow file is valid YAML with `on` and `jobs` | ts | |

### `node` — Node packages and applications

| Id | What must be true | Kind | Fix |
|---|---|---|---|
| `node.lockfile-exists` | A lockfile is committed | yaml | |
| `node.package-manager-pinned` | `packageManager` names the manager and its version | yaml | |
| `node.engines-declared` | `engines.node` says which Node the code needs | yaml | |
| `node.version-file-agrees` | `.nvmrc` / `.node-version` satisfy `engines.node` | ts | |
| `node.version-supported` | The Node version asked for has not reached end of life | ts | |
| `node.license-field-matches-file` | `license` in the manifest is the license in `LICENSE` | ts | |
| `node.no-unpinned-sources` | No dependency on a git URL, a tarball URL, `*` or `latest` | ts | |
| `node.test-script-exists` | `scripts.test` exists and is not the placeholder | yaml | |
| `node.typescript-strict` | `strict` is on in `tsconfig.json` | yaml | |
| `node.npmrc-has-no-token` | `.npmrc` holds no literal token | yaml | |
| `node.published-files-declared` | A published package lists `files` | yaml | |

### `docker` — images

| Id | What must be true | Kind | Fix |
|---|---|---|---|
| `docker.base-image-pinned` | `FROM` names a version or a digest, never `latest` or nothing | ts | |
| `docker.runs-as-non-root` | The final stage sets `USER` to something other than root | ts | |
| `docker.dockerignore-exists` | A `.dockerignore` sits beside the `Dockerfile` | yaml | yes |
| `docker.no-remote-add` | No `ADD` from a URL | ts | |
| `docker.no-secrets-in-build` | No `ARG` or `ENV` that is named like a credential | ts | |
| `docker.compose-images-pinned` | Compose services name image versions | ts | |

### `ownership` — who owns the code *(started)*

- [x] `ownership.codeowners-exists`, `ownership.codeowners-syntax-valid` (with
      `requireCatchAll`), `ownership.codeowners-owners-exist` (with a fix that removes former
      members): the standard catalog's three.

| Id | What must be true | Kind | Fix |
|---|---|---|---|
| `ownership.codeowners-owners-are-teams` | Owners are teams, not people who may leave | ts | |
| `ownership.codeowners-patterns-match` | Every pattern matches a file that exists | ts | yes |
| `ownership.codeowners-covers-everything` | Every file has an owner by some line | ts | |
| `ownership.codeowners-owners-can-review` | Every owner has write access to the repository | ts | |

### `settings` — how the repository is configured on its platform *(started)*

Read from the settings snapshot alone, so evaluated without downloading the repository.
Provider-neutral where the engine's snapshot is; what needs `raw` goes to a `github` package
that declares `providers`.

- [x] `settings.default-branch-name` (several names), `settings.default-branch-protected`,
      `settings.default-branch-requires-review`, `settings.has-description` (a least length),
      `settings.recently-active`: the standard catalog's five.

| Id | What must be true | Kind | Fix |
|---|---|---|---|
| `settings.branches-deleted-on-merge` | Merged branches are deleted | yaml | |
| `settings.merge-methods-allowed` | Only the merge methods the organization chose are on (parameter) | yaml | |
| `settings.default-branch-requires-checks` | Status checks are required before merging | yaml | |
| `settings.default-branch-refuses-force-push` | The default branch cannot be force-pushed or deleted | yaml | |
| `settings.default-branch-requires-signed-commits` | Commits to the default branch are signed | yaml | |
| `settings.code-owner-review-required` | Changes need a code owner's review | yaml | |
| `settings.has-topics` | The repository is findable by topic | ts | |

### `security` — what should never be in a repository, in any language

| Id | What must be true | Kind | Fix |
|---|---|---|---|
| `security.no-env-files` | No `.env` file is committed (`.env.example` is fine) | yaml | |
| `security.no-private-keys` | No file holds a private key | ts | |
| `security.updates-configured` | Dependabot or Renovate is configured for the ecosystems present | ts | |
| `security.policy-has-contact` | `SECURITY.md` says how to report: an address or a link | ts | |

### `contents` — small things a repository should and should not hold *(started)*

- [x] `contents.gitignore-exists` (the fix adds what the ecosystems it finds leave behind),
      `contents.no-large-files` (with paths a policy lets be), `contents.ci-pipeline-exists`
      (eleven CI systems, and a parameter for those that count): the standard catalog's three.
- [ ] `contents.ci-pipeline-exists` is what §2.2 calls `ci.detected`, with a verdict. Decide
      whether the detection is its own recipe, in a `ci` package, once something depends on it.

| Id | What must be true | Kind | Fix |
|---|---|---|---|
| `contents.editorconfig-exists` | An `.editorconfig` settles indentation and line endings | yaml | yes |
| `contents.gitattributes-normalizes-text` | `.gitattributes` has `* text=auto` | yaml | yes |
| `contents.no-conflict-markers` | No file holds merge conflict markers | ts | |
| `contents.no-committed-dependencies` | `node_modules/` and the like are not tracked | yaml | |
| `contents.no-os-files` | No `.DS_Store`, `Thumbs.db` | yaml | |
| `contents.ignored-files-not-tracked` | Nothing tracked matches the repository's own `.gitignore` | ts | |

### Later, one package each

`python` (a `pyproject.toml`, `requires-python`, a lockfile), `go` (the Go version in `go.mod`
is supported, `go.sum` committed), `rust` (`Cargo.lock` for binaries, a pinned toolchain),
`java` (the build wrapper is committed), `terraform` (providers and `required_version` pinned,
the lock file committed, no state files), `kubernetes` (no `latest` image, resources stated),
`azure-pipelines`, once the Azure DevOps provider exists.

---

## 4. What the library will ask of the engine

Each is a limit the candidates above run into. None blocks a start; each is a candidate for the
main roadmap, to be raised there when a recipe actually needs it.

- [ ] **A detection is not an attribute.** Policies select repositories by attributes, which
      come from the control repo. "Monorepos are held to this policy" cannot be said: only "this
      recipe is not applicable elsewhere". Detected attributes would close it.
- [ ] **A declarative recipe cannot read a dependency's `data`**, and a declarative `appliesTo`
      knows `attributes` and `fileExists` only — not "`package.json` has `workspaces`". Hence
      one detection per tool in §2.1.
- [ ] **Per package of a monorepo.** A standard "of every package" is one recipe that walks
      the packages and lists the failing ones as evidence. There is no result, score or fix per
      package.
- [ ] **Where a detection shows.** It is a passing recipe in the repository's results, with a
      category of its own (`detection`) to tell it from a standard. Its `data` — the whole point
      of it — is in neither output of `lr run`: the human one shows the status, the JSON one has
      no `data` field. In a package, `lr run` enforces every recipe, so a detection counts in the
      score shown there. To check: how a dependency that no policy names appears in the UI.
- [ ] **A fix that deletes what a glob matches.** `deleteFile` takes one path; `contents.no-os-files`
      would need a code recipe to offer a fix.
- [ ] **Policies cannot come from a package.** A package has no policies. A ready-made set —
      "open source project", "internal service" — can only be a file to copy.

---

## 5. More ideas

- [ ] **Presets**: policy files to copy into a control repo (`examples/policies/open-source.yml`,
      `internal-service.yml`), each naming recipes across packages with sensible enforcement.
- [x] **An index**: `RECIPES.md`, written by `bun run index` from the manifests — what each
      recipe checks, severity, category, tags, whether it has a fix, its maturity — and held
      current by `bun run check`. Left: `docsUrl` of every recipe pointing at its entry.
- [x] **Maturity**: one tag, `experimental`; a recipe without it is stable. The checklist
      refuses every other way of saying it, and `CONTRIBUTING.md` says what each promises.
      Left to decide: whether the recipes that were here before the tag, stable by default,
      should first pass the run over real repositories (§1).
- [ ] **`bun run new <subject> <id>`**: `lr recipe new` in the right package, creating the
      package when the subject is new.
- [ ] **A path to the standard catalog**: what makes a recipe here a candidate to ship with
      the product, and what happens to its id when it moves.
