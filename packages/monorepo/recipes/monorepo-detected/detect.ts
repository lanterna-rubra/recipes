/**
 * Whether a repository is a monorepo, and of what kind.
 *
 * Two questions, and a repository often answers both: who links the packages to one another —
 * the workspaces of a package manager or a build tool — and who builds and tests them — a
 * runner. A repository is taken for a monorepo when something in it names its members, or when
 * a runner lists more than one project.
 *
 * What is read is what the repository declares, never what its directories look like: several
 * manifests that nothing ties together are not a monorepo here. A manifest that does not parse
 * says nothing, and is another recipe's finding.
 */
import type { FilesApi } from "@lanterna-rubra/sdk";

export const WORKSPACES = ["npm", "yarn", "pnpm", "bun", "deno", "cargo", "go", "maven", "gradle", "uv"] as const;
export const RUNNERS = ["nx", "turbo", "lerna", "rush", "lage", "moon", "bazel", "pants"] as const;

/** Who links the packages. */
export type Workspaces = (typeof WORKSPACES)[number];
/** Who builds and tests them. */
export type Runner = (typeof RUNNERS)[number];

export interface MonorepoPackage {
  /** Directory of the package, relative to the repository root; `.` is the root. */
  path: string;
  /** The name its manifest gives it, when it gives one. */
  name: string | null;
  /** The manifest that makes the directory a package, when one was found. */
  manifest: string | null;
  /** What names it as a member: the first of the workspaces, else of the runners. */
  listedBy: Workspaces | Runner;
}

/** What `monorepo-detected` hands to the recipes that depend on it. */
export interface Monorepo {
  workspaces: Workspaces[];
  runners: Runner[];
  packages: MonorepoPackage[];
}

type Files = Pick<FilesApi, "read" | "glob">;
type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields => typeof value === "object" && value !== null && !Array.isArray(value);
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
const field = (value: unknown, ...path: string[]): unknown =>
  path.reduce<unknown>((at, key) => (isFields(at) ? at[key] : undefined), value);
const text = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);

/** The file's text, or nothing when it is missing or cannot be read. */
const read = (files: Files, path: string): Promise<string | undefined> => files.read(path).catch(() => undefined);

async function fields(files: Files, path: string, parse: (source: string) => unknown): Promise<Fields | undefined> {
  const source = await read(files, path);
  if (source === undefined) return undefined;
  try {
    const value = parse(source);
    return isFields(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

// JSON with comments and trailing commas: deno.jsonc and rush.json have them, and plain JSON is a subset.
const json = (files: Files, path: string) => fields(files, path, (source) => Bun.JSONC.parse(source));
const toml = (files: Files, path: string) => fields(files, path, (source) => Bun.TOML.parse(source));
const yaml = (files: Files, path: string) => fields(files, path, (source) => Bun.YAML.parse(source));

/** A member as a repository path: no `./`, no trailing `/`, `` for the root. Nothing for a path that leaves the repository. */
function repoPath(member: string): string | undefined {
  const path = member
    .trim()
    .replaceAll("\\", "/")
    .replace(/^(\.\/)+/, "")
    .replace(/\/+$/, "");
  if (path.startsWith("/") || path.split("/").includes("..")) return undefined;
  return path === "." ? "" : path;
}

const dirOf = (file: string): string => (file.includes("/") ? file.slice(0, file.lastIndexOf("/")) : ".");

/**
 * The directories that the patterns name and that hold one of the manifests, each with the
 * manifest found there — the first of `manifests` when a directory has several. A pattern that
 * begins with `!`, and every pattern of `excluded`, takes directories away.
 */
async function members(files: Files, patterns: string[], manifests: string[], excluded: string[] = []): Promise<Map<string, string>> {
  const matching = async (list: string[], manifest: string): Promise<string[]> => {
    const globs = list.map(repoPath).filter((path) => path !== undefined);
    if (globs.length === 0) return [];
    const found = await files.glob(globs.map((path) => (path === "" ? manifest : `${path}/${manifest}`)));
    return found.filter((file) => !file.split("/").includes("node_modules"));
  };
  const out = [...excluded, ...patterns.filter((pattern) => pattern.startsWith("!")).map((pattern) => pattern.slice(1))];
  const included = patterns.filter((pattern) => !pattern.startsWith("!"));

  const result = new Map<string, string>();
  for (const manifest of manifests) {
    const removed = new Set((await matching(out, manifest)).map(dirOf));
    for (const file of await matching(included, manifest)) {
      const dir = dirOf(file);
      if (!removed.has(dir) && !result.has(dir)) result.set(dir, file);
    }
  }
  return result;
}

/** The name a manifest gives its package. */
async function nameIn(files: Files, manifest: string): Promise<string | null> {
  const file = manifest.slice(manifest.lastIndexOf("/") + 1);
  switch (file) {
    case "package.json":
    case "deno.json":
    case "deno.jsonc":
    case "project.json":
      return text(field(await json(files, manifest), "name"));
    case "Cargo.toml":
      return text(field(await toml(files, manifest), "package", "name"));
    case "pyproject.toml":
      return text(field(await toml(files, manifest), "project", "name"));
    case "go.mod":
      return /^\s*module\s+(\S+)/m.exec((await read(files, manifest)) ?? "")?.[1] ?? null;
    case "pom.xml": {
      // The first artifactId of a module's pom is usually its parent's.
      const pom = ((await read(files, manifest)) ?? "").replace(/<parent>[\s\S]*?<\/parent>/, "");
      return /<artifactId>\s*([^<\s]+)\s*<\/artifactId>/.exec(pom)?.[1] ?? null;
    }
    default:
      return null;
  }
}

/** Which of npm, Yarn and Bun reads the `workspaces` of this `package.json`: what it says, else what its lockfiles say. */
async function packageManagers(files: Files, manifest: Fields): Promise<Workspaces[]> {
  const declared = /^(npm|yarn|bun)@/.exec(text(manifest.packageManager) ?? "")?.[1] as Workspaces | undefined;
  if (declared !== undefined) return [declared];
  const locks = new Set(await files.glob(["package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "bun.lock", "bun.lockb"]));
  const found: Workspaces[] = [];
  if (locks.has("package-lock.json") || locks.has("npm-shrinkwrap.json")) found.push("npm");
  if (locks.has("yarn.lock")) found.push("yarn");
  if (locks.has("bun.lock") || locks.has("bun.lockb")) found.push("bun");
  return found;
}

/** The directories a `go.work` uses. */
function goWorkUses(source: string): string[] {
  const uses: string[] = [];
  for (const match of source.replace(/\/\/.*$/gm, "").matchAll(/^\s*use\s*(?:\(([^)]*)\)|(\S+))/gm)) {
    uses.push(...(match[1] ?? match[2] ?? "").split(/\s+/).filter((entry) => entry !== ""));
  }
  return uses.map((entry) => entry.replace(/^["'`]|["'`]$/g, ""));
}

/** The projects a `settings.gradle` includes, as directories: `:libs:core` is `libs/core`. */
function gradleIncludes(source: string): string[] {
  const plain = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  const projects: string[] = [];
  for (const match of plain.matchAll(/\binclude\s*\(?\s*((?:["'][^"']+["']\s*,?\s*)+)/g)) {
    for (const quoted of (match[1] ?? "").matchAll(/["']([^"']+)["']/g))
      projects.push((quoted[1] ?? "").replace(/^:/, "").replaceAll(":", "/"));
  }
  return projects.filter((project) => project !== "");
}

/**
 * XML without its comments, read in one pass. A space stands where each comment was, so what stood on its two sides
 * cannot join into the start of a new comment, and a comment that never ends takes the rest of the file with it.
 */
function withoutXmlComments(source: string): string {
  let plain = "";
  let at = 0;
  let open = source.indexOf("<!--");
  while (open !== -1) {
    plain += `${source.slice(at, open)} `;
    const close = source.indexOf("-->", open + 4);
    if (close === -1) return plain;
    at = close + 3;
    open = source.indexOf("<!--", at);
  }
  return plain + source.slice(at);
}

/** What the repository is, or `null` when nothing in it says it is a monorepo. */
export async function detectMonorepo(files: Files): Promise<Monorepo | null> {
  const workspaces = new Set<Workspaces>();
  const runners = new Set<Runner>();
  const packages = new Map<string, MonorepoPackage>();

  /** Records the members under what lists them; a directory stays with the first that listed it. */
  const list = async (listedBy: Workspaces | Runner, found: Map<string, string | null>, name?: (dir: string) => string | null) => {
    for (const [path, manifest] of found) {
      if (packages.has(path)) continue;
      packages.set(path, { path, name: name ? name(path) : manifest === null ? null : await nameIn(files, manifest), manifest, listedBy });
    }
  };

  // npm, Yarn, Bun: `workspaces` in the root package.json — a list, or Yarn's { packages }.
  const manifest = await json(files, "package.json");
  const pnpm = strings(field(await yaml(files, "pnpm-workspace.yaml"), "packages"));
  const declared = manifest?.workspaces;
  const globs = strings(isFields(declared) ? declared.packages : declared);
  if (manifest !== undefined && globs.length > 0) {
    let managers = await packageManagers(files, manifest);
    // Nothing says which: npm is what reads the field unless pnpm is at work, which has its own file.
    if (managers.length === 0 && pnpm.length === 0) managers = ["npm"];
    for (const manager of managers) workspaces.add(manager);
    if (managers[0] !== undefined) await list(managers[0], await members(files, globs, ["package.json"]));
  }

  // pnpm: `packages` in pnpm-workspace.yaml. The file alone is not a workspace: it also holds settings.
  if (pnpm.length > 0) {
    workspaces.add("pnpm");
    await list("pnpm", await members(files, pnpm, ["package.json"]));
  }

  // Deno: `workspace` in deno.json — a list, or { members }.
  const deno = (await json(files, "deno.json")) ?? (await json(files, "deno.jsonc"));
  const denoMembers = strings(isFields(deno?.workspace) ? deno.workspace.members : deno?.workspace);
  if (denoMembers.length > 0) {
    workspaces.add("deno");
    await list("deno", await members(files, denoMembers, ["deno.json", "deno.jsonc", "package.json"]));
  }

  // Cargo: [workspace] members. A root that is a package as well is a member.
  const cargo = await toml(files, "Cargo.toml");
  const crates = strings(field(cargo, "workspace", "members"));
  if (crates.length > 0) {
    workspaces.add("cargo");
    const root = isFields(cargo?.package) ? ["."] : [];
    await list("cargo", await members(files, [...root, ...crates], ["Cargo.toml"], strings(field(cargo, "workspace", "exclude"))));
  }

  // Go: the modules a go.work uses.
  const uses = goWorkUses((await read(files, "go.work")) ?? "");
  if (uses.length > 0) {
    workspaces.add("go");
    await list("go", await members(files, uses, ["go.mod"]));
  }

  // Maven: <modules> of the root pom.
  const pom = withoutXmlComments((await read(files, "pom.xml")) ?? "");
  const modules = [...pom.matchAll(/<module>\s*([^<\s]+)\s*<\/module>/g)].map((match) => match[1] ?? "");
  if (modules.length > 0) {
    workspaces.add("maven");
    await list("maven", await members(files, modules, ["pom.xml"]));
  }

  // Gradle: the projects settings.gradle includes. A project needs no build file of its own.
  const settings = (await read(files, "settings.gradle.kts")) ?? (await read(files, "settings.gradle")) ?? "";
  const projects = gradleIncludes(settings)
    .map(repoPath)
    .filter((path) => path !== undefined && path !== "");
  if (projects.length > 0) {
    workspaces.add("gradle");
    const built = await members(files, projects as string[], ["build.gradle.kts", "build.gradle"]);
    await list("gradle", new Map((projects as string[]).map((path) => [path, built.get(path) ?? null])), (path) =>
      path.slice(path.lastIndexOf("/") + 1),
    );
  }

  // uv: [tool.uv.workspace] members. The root project is always a member.
  const pyproject = await toml(files, "pyproject.toml");
  const python = strings(field(pyproject, "tool", "uv", "workspace", "members"));
  if (python.length > 0) {
    workspaces.add("uv");
    const root = isFields(pyproject?.project) ? ["."] : [];
    const excluded = strings(field(pyproject, "tool", "uv", "workspace", "exclude"));
    await list("uv", await members(files, [...root, ...python], ["pyproject.toml"], excluded));
  }

  // Runners, by the file each is configured in.
  const present = new Set(
    await files.glob([
      "nx.json",
      "turbo.json",
      "turbo.jsonc",
      "lerna.json",
      "rush.json",
      "lage.config.js",
      ".moon/workspace.yml",
      "MODULE.bazel",
      "WORKSPACE",
      "WORKSPACE.bazel",
      "pants.toml",
    ]),
  );
  const has = (...names: string[]) => names.some((name) => present.has(name));
  if (has("turbo.json", "turbo.jsonc")) runners.add("turbo");
  if (has("lage.config.js")) runners.add("lage");
  if (has(".moon/workspace.yml")) runners.add("moon");
  if (has("MODULE.bazel", "WORKSPACE", "WORKSPACE.bazel")) runners.add("bazel");
  if (has("pants.toml")) runners.add("pants");

  // Three runners can name the members themselves, where no package manager does.
  if (has("nx.json")) {
    runners.add("nx");
    await list("nx", await members(files, [".", "**"], ["project.json"]));
  }
  if (has("lerna.json")) {
    runners.add("lerna");
    await list("lerna", await members(files, strings(field(await json(files, "lerna.json"), "packages")), ["package.json"]));
  }
  if (has("rush.json")) {
    runners.add("rush");
    const entries = field(await json(files, "rush.json"), "projects");
    const names = new Map<string, string | null>();
    for (const project of (Array.isArray(entries) ? (entries as unknown[]) : []).filter(isFields)) {
      const folder = repoPath(text(project.projectFolder) ?? "");
      if (folder !== undefined && folder !== "") names.set(folder, text(project.packageName));
    }
    const found = await members(files, [...names.keys()], ["package.json"]);
    await list("rush", new Map([...names.keys()].map((path) => [path, found.get(path) ?? null])), (path) => names.get(path) ?? null);
  }

  if (workspaces.size === 0 && packages.size < 2) return null;
  return {
    workspaces: WORKSPACES.filter((kind) => workspaces.has(kind)),
    runners: RUNNERS.filter((runner) => runners.has(runner)),
    packages: [...packages.values()].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)),
  };
}
