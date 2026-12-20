/**
 * Pack packages of the library and put them on the npm registry.
 *
 *   bun run publish:npm                       # every package
 *   bun run publish:npm packages/docs         # the ones named
 *   bun run publish:npm --stage               # stage: on the registry, and public once a person approves
 *   bun run publish:npm --dry-run             # pack, and say what would be published
 *
 * A version that is already on the registry is skipped, so a run that stopped half-way can
 * simply be repeated. The tarballs are left in dist/packages/.
 *
 * Bun packs. `npm` publishes, because that is the client npm's trusted publishing works with:
 * in the release workflow no token is involved, and on a developer's machine `npm login` is.
 * The release workflow stages (`npm stage publish`): nothing it does is public until an owner
 * of the packages approves each of them with a second factor.
 *
 * In the release workflow the packages are those of the release: RELEASED_PATHS, the JSON list
 * that release-please gives.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const destination = join(root, "dist", "packages");
const flags = process.argv.slice(2).filter((argument) => argument.startsWith("--"));
const named = process.argv.slice(2).filter((argument) => !argument.startsWith("--"));
const dryRun = flags.includes("--dry-run");
const stage = flags.includes("--stage");

const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};

function paths(): string[] {
  const released = (process.env.RELEASED_PATHS ?? "").trim();
  if (released !== "") {
    const list: unknown = JSON.parse(released);
    if (!Array.isArray(list) || !list.every((entry) => typeof entry === "string"))
      fail(`RELEASED_PATHS is not a list of paths: ${released}`);
    return list as string[];
  }
  if (named.length > 0) return named.map((path) => path.replace(/\/+$/, ""));
  const directory = join(root, "packages");
  return readdirSync(directory)
    .filter((entry) => statSync(join(directory, entry)).isDirectory())
    .sort()
    .map((entry) => `packages/${entry}`);
}

const published = (name: string, version: string): boolean => {
  const result = Bun.spawnSync(["npm", "view", `${name}@${version}`, "version"], { stdout: "pipe", stderr: "pipe" });
  if (result.exitCode === 0) return result.stdout.toString().trim() === version;
  // Anything but "there is no such package or version" is a reason to stop, not to publish.
  if (/E404/.test(result.stderr.toString())) return false;
  return fail(`Could not ask the registry about ${name}@${version}:\n${result.stderr.toString()}`);
};

/** Packs the package as it would be published, with the library's license in it, and returns the tarball. */
function pack(directory: string): string {
  const license = join(directory, "LICENSE");
  const borrowed = !existsSync(license);
  if (borrowed) copyFileSync(join(root, "LICENSE"), license);
  try {
    const result = Bun.spawnSync([process.execPath, "pm", "pack", "--destination", destination, "--quiet"], {
      cwd: directory,
      stderr: "pipe",
    });
    if (result.exitCode !== 0) fail(`Packing ${directory} failed:\n${result.stderr.toString()}`);
    const file = result.stdout.toString().trim().split("\n").pop() ?? "";
    const tarball = file.startsWith("/") ? file : join(destination, file);
    if (!tarball.endsWith(".tgz") || !existsSync(tarball)) fail(`Packing ${directory} left no tarball (${JSON.stringify(file)})`);
    return tarball;
  } finally {
    if (borrowed) rmSync(license, { force: true });
  }
}

// Look at everything before publishing anything.
const packages = await Promise.all(
  paths().map(async (path) => {
    const directory = join(root, path);
    const manifest = join(directory, "package.json");
    if (!existsSync(manifest)) fail(`${path} has no package.json`);
    const { name, version } = (await Bun.file(manifest).json()) as { name?: string; version?: string };
    if (!name?.startsWith("@lanterna-rubra/recipes-") || !version)
      fail(`${path}/package.json: not a package of this library, or it has no version`);
    return { path, directory, name: name as string, version: version as string };
  }),
);
if (packages.length === 0) fail("No package to publish.");

mkdirSync(destination, { recursive: true });
let staged = 0;
for (const { directory, name, version } of packages) {
  if (published(name, version)) {
    console.log(`${name}@${version}  already on the registry`);
    continue;
  }
  const tarball = pack(directory);
  if (dryRun) {
    console.log(`${name}@${version}  would be ${stage ? "staged" : "published"}: ${tarball}`);
    continue;
  }
  console.log(`${name}@${version}  ${stage ? "staging" : "publishing"} …`);
  // A scoped package is private unless it says otherwise. The terminal is passed through so
  // that npm can ask for a one-time password.
  const result = Bun.spawnSync(["npm", ...(stage ? ["stage", "publish"] : ["publish"]), tarball, "--access", "public"], {
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  if (result.exitCode !== 0)
    fail(
      stage
        ? `Staging ${name}@${version} failed. Packages before it in the list are staged, and a version cannot be staged twice: ` +
            "approve them (`npm stage approve`) and run again, or reject them (`npm stage reject`) and start over."
        : `Publishing ${name}@${version} failed. Packages before it in the list are published; run again to continue.`,
    );
  staged++;
}
if (stage && staged > 0)
  console.log("\nStaged, not public. An owner approves each with `npm stage list` and `npm stage approve <stage-id>`.");
