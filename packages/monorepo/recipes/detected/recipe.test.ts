import { testRecipe } from "@lanterna-rubra/sdk/testing";

import type { Monorepo, MonorepoPackage } from "./detect.ts";
import recipe from "./recipe.ts";

const json = (value: unknown) => JSON.stringify(value);
const pkg = (path: string, name: string | null, manifest: string | null, listedBy: MonorepoPackage["listedBy"]): MonorepoPackage => ({
  path,
  name,
  manifest,
  listedBy,
});
const found = (workspaces: Monorepo["workspaces"], runners: Monorepo["runners"], packages: MonorepoPackage[]): Monorepo => ({
  workspaces,
  runners,
  packages,
});

const twoPackages = {
  "packages/a/package.json": json({ name: "@acme/a" }),
  "packages/b/package.json": json({ name: "@acme/b" }),
};
const a = (listedBy: MonorepoPackage["listedBy"]) => pkg("packages/a", "@acme/a", "packages/a/package.json", listedBy);
const b = (listedBy: MonorepoPackage["listedBy"]) => pkg("packages/b", "@acme/b", "packages/b/package.json", listedBy);

// What is not a monorepo.
testRecipe(recipe, {
  "an empty repository is not one": { files: { "README.md": "# x" }, expect: "not_applicable" },
  "the same at Azure DevOps: what is read is the repository's files": {
    repo: { provider: "azure-devops", name: "billing-api", fullName: "Payments/billing-api" },
    files: { "README.md": "# x" },
    expect: "not_applicable",
  },
  "a single package is not one": { files: { "package.json": json({ name: "x" }), "package-lock.json": "{}" }, expect: "not_applicable" },
  "several manifests that nothing ties together are not one": {
    files: { "api/package.json": json({ name: "api" }), "web/package.json": json({ name: "web" }), "tools/go.mod": "module tools" },
    expect: "not_applicable",
  },
  "an empty list of workspaces is not one": {
    files: { "package.json": json({ workspaces: [] }), ...twoPackages },
    expect: "not_applicable",
  },
  "pnpm-workspace.yaml that holds settings only is not one": {
    files: { "package.json": json({ name: "x" }), "pnpm-workspace.yaml": "onlyBuiltDependencies:\n  - esbuild\n", "pnpm-lock.yaml": "" },
    expect: "not_applicable",
  },
  "a root package.json that does not parse says nothing": {
    files: { "package.json": "{ workspaces: [", ...twoPackages },
    expect: "not_applicable",
  },
  "a runner with nothing to run is not one": {
    files: { "package.json": json({ name: "x" }), "turbo.json": "{}" },
    expect: "not_applicable",
  },
  "Nx around a single project is not one": {
    files: { "nx.json": "{}", "package.json": json({ name: "x" }), "project.json": json({ name: "x" }) },
    expect: "not_applicable",
  },
  "a Cargo package with an empty [workspace] is not one": {
    files: { "Cargo.toml": '[package]\nname = "x"\n\n[workspace]\n' },
    expect: "not_applicable",
  },
});

// npm, Yarn, Bun and pnpm.
testRecipe(recipe, {
  "npm workspaces, told by the lockfile": {
    files: { "package.json": json({ workspaces: ["packages/*"] }), "package-lock.json": "{}", ...twoPackages },
    expect: "pass",
    data: found(["npm"], [], [a("npm"), b("npm")]),
  },
  "Yarn workspaces, told by the lockfile, in Yarn's { packages } form": {
    files: { "package.json": json({ workspaces: { packages: ["packages/*"], nohoist: [] } }), "yarn.lock": "", ...twoPackages },
    expect: "pass",
    data: found(["yarn"], [], [a("yarn"), b("yarn")]),
  },
  "Bun workspaces, told by the lockfile": {
    files: { "package.json": json({ workspaces: ["packages/*"] }), "bun.lock": "{}", ...twoPackages },
    expect: "pass",
    data: found(["bun"], [], [a("bun"), b("bun")]),
  },
  "packageManager decides before any lockfile": {
    files: {
      "package.json": json({ workspaces: ["packages/*"], packageManager: "yarn@4.5.0" }),
      "package-lock.json": "{}",
      ...twoPackages,
    },
    expect: "pass",
    data: found(["yarn"], [], [a("yarn"), b("yarn")]),
  },
  "two lockfiles and nothing to decide between them: both": {
    files: { "package.json": json({ workspaces: ["packages/*"] }), "package-lock.json": "{}", "yarn.lock": "", ...twoPackages },
    expect: "pass",
    data: found(["npm", "yarn"], [], [a("npm"), b("npm")]),
  },
  "workspaces and nothing that says whose: npm's": {
    files: { "package.json": json({ workspaces: ["packages/*"] }), ...twoPackages },
    expect: "pass",
    data: found(["npm"], [], [a("npm"), b("npm")]),
  },
  "pnpm workspaces": {
    files: { "package.json": json({ name: "root" }), "pnpm-workspace.yaml": "packages:\n  - 'packages/*'\n", ...twoPackages },
    expect: "pass",
    data: found(["pnpm"], [], [a("pnpm"), b("pnpm")]),
  },
  "pnpm, with the field kept in package.json for other tools: pnpm alone": {
    files: {
      "package.json": json({ workspaces: ["packages/*"], packageManager: "pnpm@10.1.0" }),
      "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
      "pnpm-lock.yaml": "",
      ...twoPackages,
    },
    expect: "pass",
    data: found(["pnpm"], [], [a("pnpm"), b("pnpm")]),
  },
  "a pattern that begins with ! takes packages away": {
    files: {
      "package.json": json({ name: "root" }),
      "pnpm-workspace.yaml": "packages:\n  - 'packages/*'\n  - '!packages/b'\n",
      ...twoPackages,
    },
    expect: "pass",
    data: found(["pnpm"], [], [a("pnpm")]),
  },
  "members by name, by ./ and by **, and never under node_modules": {
    files: {
      "package.json": json({ workspaces: ["./packages/a/", "apps/**"] }),
      "bun.lock": "{}",
      ...twoPackages,
      "apps/web/package.json": json({ name: "web" }),
      "apps/web/node_modules/left-pad/package.json": json({ name: "left-pad" }),
      "apps/tools/cli/package.json": json({}),
    },
    expect: "pass",
    data: found(
      ["bun"],
      [],
      [pkg("apps/tools/cli", null, "apps/tools/cli/package.json", "bun"), pkg("apps/web", "web", "apps/web/package.json", "bun"), a("bun")],
    ),
  },
  "workspaces that match nothing are still a monorepo, with no packages": {
    files: { "package.json": json({ workspaces: ["packages/*"] }), "package-lock.json": "{}" },
    expect: "pass",
    data: found(["npm"], [], []),
  },
});

// Other ecosystems.
testRecipe(recipe, {
  "Deno workspace, from deno.jsonc with comments": {
    files: {
      "deno.jsonc": '{\n  // members\n  "workspace": ["./add", "./subtract"],\n}\n',
      "add/deno.json": json({ name: "@math/add" }),
      "subtract/deno.jsonc": '{ "name": "@math/subtract", }',
    },
    expect: "pass",
    data: found(
      ["deno"],
      [],
      [pkg("add", "@math/add", "add/deno.json", "deno"), pkg("subtract", "@math/subtract", "subtract/deno.jsonc", "deno")],
    ),
  },
  "Cargo workspace, with the root a member and one crate excluded": {
    files: {
      "Cargo.toml": '[package]\nname = "cli"\n\n[workspace]\nmembers = ["crates/*"]\nexclude = ["crates/old"]\n',
      "crates/core/Cargo.toml": '[package]\nname = "core"\n',
      "crates/old/Cargo.toml": '[package]\nname = "old"\n',
    },
    expect: "pass",
    data: found(["cargo"], [], [pkg(".", "cli", "Cargo.toml", "cargo"), pkg("crates/core", "core", "crates/core/Cargo.toml", "cargo")]),
  },
  "a virtual Cargo workspace": {
    files: { "Cargo.toml": '[workspace]\nmembers = ["a"]\n', "a/Cargo.toml": '[package]\nname = "a"\n' },
    expect: "pass",
    data: found(["cargo"], [], [pkg("a", "a", "a/Cargo.toml", "cargo")]),
  },
  "Go workspace, with both forms of use": {
    files: {
      "go.work": "go 1.24\n\nuse ./tools\n\nuse (\n\t./api // the service\n\t./lib\n)\n",
      "api/go.mod": "module example.com/api\n\ngo 1.24\n",
      "lib/go.mod": "module example.com/lib\n",
      "tools/go.mod": "module example.com/tools\n",
    },
    expect: "pass",
    data: found(
      ["go"],
      [],
      [
        pkg("api", "example.com/api", "api/go.mod", "go"),
        pkg("lib", "example.com/lib", "lib/go.mod", "go"),
        pkg("tools", "example.com/tools", "tools/go.mod", "go"),
      ],
    ),
  },
  "Maven modules, named by their own artifactId and not their parent's": {
    files: {
      "pom.xml":
        "<project><artifactId>parent</artifactId><modules>\n<module>core</module>\n<!-- <module>gone</module> -->\n<module>web</module></modules></project>",
      "core/pom.xml": "<project><parent><artifactId>parent</artifactId></parent><artifactId>acme-core</artifactId></project>",
      "web/pom.xml": "<project><parent><artifactId>parent</artifactId></parent><artifactId>acme-web</artifactId></project>",
      "gone/pom.xml": "<project><artifactId>gone</artifactId></project>",
    },
    expect: "pass",
    data: found(["maven"], [], [pkg("core", "acme-core", "core/pom.xml", "maven"), pkg("web", "acme-web", "web/pom.xml", "maven")]),
  },
  "Maven modules, and nothing of a comment that never ends": {
    files: {
      "pom.xml":
        "<project><artifactId>parent</artifactId><modules><module>core</module><!-- one --><module>web</module>\n<!-- <module>gone</module></modules></project>",
      "core/pom.xml": "<project><artifactId>acme-core</artifactId></project>",
      "web/pom.xml": "<project><artifactId>acme-web</artifactId></project>",
      "gone/pom.xml": "<project><artifactId>gone</artifactId></project>",
    },
    expect: "pass",
    data: found(["maven"], [], [pkg("core", "acme-core", "core/pom.xml", "maven"), pkg("web", "acme-web", "web/pom.xml", "maven")]),
  },
  "Gradle projects, in Groovy": {
    files: {
      "settings.gradle": "rootProject.name = 'acme'\n// include ':gone'\ninclude ':app', ':libs:core'\nincludeBuild 'build-logic'\n",
      "app/build.gradle": "",
      "libs/core/build.gradle.kts": "",
    },
    expect: "pass",
    data: found(
      ["gradle"],
      [],
      [pkg("app", "app", "app/build.gradle", "gradle"), pkg("libs/core", "core", "libs/core/build.gradle.kts", "gradle")],
    ),
  },
  "Gradle projects, in Kotlin, one without a build file of its own": {
    files: { "settings.gradle.kts": 'include(":app")\ninclude(\n  ":docs",\n)\n', "app/build.gradle.kts": "" },
    expect: "pass",
    data: found(["gradle"], [], [pkg("app", "app", "app/build.gradle.kts", "gradle"), pkg("docs", "docs", null, "gradle")]),
  },
  "uv workspace, with the root project a member": {
    files: {
      "pyproject.toml": '[project]\nname = "acme"\n\n[tool.uv.workspace]\nmembers = ["packages/*"]\nexclude = ["packages/seeds"]\n',
      "packages/core/pyproject.toml": '[project]\nname = "acme-core"\n',
      "packages/seeds/pyproject.toml": '[project]\nname = "seeds"\n',
    },
    expect: "pass",
    data: found(
      ["uv"],
      [],
      [pkg(".", "acme", "pyproject.toml", "uv"), pkg("packages/core", "acme-core", "packages/core/pyproject.toml", "uv")],
    ),
  },
  "two ecosystems side by side": {
    files: {
      "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
      ...twoPackages,
      "Cargo.toml": '[workspace]\nmembers = ["crates/*"]\n',
      "crates/core/Cargo.toml": '[package]\nname = "core"\n',
    },
    expect: "pass",
    data: found(["pnpm", "cargo"], [], [pkg("crates/core", "core", "crates/core/Cargo.toml", "cargo"), a("pnpm"), b("pnpm")]),
  },
});

// Runners.
testRecipe(recipe, {
  "pnpm workspaces run by Turborepo": {
    files: { "pnpm-workspace.yaml": "packages:\n  - packages/*\n", "turbo.json": "{}", ...twoPackages },
    expect: "pass",
    data: found(["pnpm"], ["turbo"], [a("pnpm"), b("pnpm")]),
  },
  "npm workspaces run by Nx: a package stays with the workspaces that list it": {
    files: {
      "package.json": json({ workspaces: ["packages/*"] }),
      "package-lock.json": "{}",
      "nx.json": "{}",
      ...twoPackages,
      "packages/a/project.json": json({ name: "a" }),
    },
    expect: "pass",
    data: found(["npm"], ["nx"], [a("npm"), b("npm")]),
  },
  "Nx alone, with projects it finds by their project.json": {
    files: {
      "nx.json": "{}",
      "package.json": json({ name: "root" }),
      "apps/shop/project.json": json({ name: "shop" }),
      "libs/ui/project.json": json({}),
      "node_modules/x/project.json": json({ name: "x" }),
    },
    expect: "pass",
    data: found([], ["nx"], [pkg("apps/shop", "shop", "apps/shop/project.json", "nx"), pkg("libs/ui", null, "libs/ui/project.json", "nx")]),
  },
  "Lerna alone, with the packages it names": {
    files: {
      "package.json": json({ name: "root" }),
      "lerna.json": json({ version: "independent", packages: ["packages/*"] }),
      ...twoPackages,
    },
    expect: "pass",
    data: found([], ["lerna"], [a("lerna"), b("lerna")]),
  },
  "Rush, from a rush.json with comments": {
    files: {
      "rush.json":
        '{\n  /* the projects */\n  "projects": [\n    { "packageName": "@acme/a", "projectFolder": "packages/a" },\n    { "packageName": "@acme/gone", "projectFolder": "packages/gone" },\n  ],\n}\n',
      ...twoPackages,
    },
    expect: "pass",
    data: found([], ["rush"], [a("rush"), pkg("packages/gone", "@acme/gone", null, "rush")]),
  },
  "the runners that only say they are there": {
    files: {
      "package.json": json({ workspaces: ["packages/*"] }),
      "yarn.lock": "",
      ...twoPackages,
      "lage.config.js": "",
      ".moon/workspace.yml": "",
      "MODULE.bazel": "",
      "pants.toml": "",
      "turbo.jsonc": "{}",
    },
    expect: "pass",
    data: found(["yarn"], ["turbo", "lage", "moon", "bazel", "pants"], [a("yarn"), b("yarn")]),
  },
});
