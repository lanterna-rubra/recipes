/**
 * What every recipe of the library says of itself, read from where it is written: the document
 * of a declarative recipe, and the recipe a code recipe's module exports, as the engine loads it.
 * The checklist (`check-checklist.ts`) and the index (`build-index.ts`) both stand on this.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

export const root = resolve(import.meta.dir, "..");
export const packagesDir = join(root, "packages");

/** The tag that marks a recipe as experimental. A recipe without it is stable. */
export const EXPERIMENTAL = "experimental";

export interface Manifest {
  id: string;
  version: string;
  title: string;
  description: string;
  severity: string;
  category: string;
  tags: string[];
  providers: string[];
  /** Whether the recipe says which repositories it is about. */
  appliesTo: boolean;
  /** Whether the recipe has a fix. */
  fix: boolean;
  /** The parameters that have no default, by name. */
  withoutDefault: string[];
}

/** A recipe where it lives: its package, its directory, and the file that holds it. */
export interface LibraryRecipe {
  /** The package's subject: `docs` for `@lanterna-rubra/recipes-docs`. */
  subject: string;
  /** The name of the recipe's directory, which is its id. */
  id: string;
  dir: string;
  file: string;
}

export const isFields = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
export const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
export const list = (value: unknown): string[] => (Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : []);
export const directories = (dir: string): string[] =>
  readdirSync(dir)
    .filter((entry) => statSync(join(dir, entry)).isDirectory())
    .sort();

/** The packages of the library, by subject. */
export const subjects = (): string[] => (existsSync(packagesDir) ? directories(packagesDir) : []);

/** The recipes of one package: every directory under `recipes/` that holds a recipe. */
export function recipesOf(subject: string): LibraryRecipe[] {
  const recipesDir = join(packagesDir, subject, "recipes");
  const found: LibraryRecipe[] = [];
  for (const id of existsSync(recipesDir) ? directories(recipesDir) : []) {
    const dir = join(recipesDir, id);
    const file = ["recipe.yml", "recipe.yaml", "recipe.ts"].map((name) => join(dir, name)).find((path) => existsSync(path));
    // A directory without a recipe is `bun run library`'s to report.
    if (file !== undefined) found.push({ subject, id, dir, file });
  }
  return found;
}

/** What a declarative recipe says of itself. */
async function declarative(file: string): Promise<Manifest> {
  const parsed: unknown = Bun.YAML.parse(await Bun.file(file).text());
  const metadata = isFields(parsed) && isFields(parsed.metadata) ? parsed.metadata : {};
  const spec = isFields(parsed) && isFields(parsed.spec) ? parsed.spec : {};
  const params = isFields(spec.params) ? spec.params : {};
  return {
    id: text(metadata.id),
    version: text(metadata.version),
    title: text(metadata.title),
    description: text(metadata.description),
    severity: text(metadata.severity),
    category: text(metadata.category),
    tags: list(metadata.tags),
    providers: list(spec.providers),
    appliesTo: spec.appliesTo !== undefined,
    fix: spec.fix !== undefined,
    withoutDefault: Object.keys(params).filter((name) => !isFields(params[name]) || params[name].default === undefined),
  };
}

/** What a code recipe says of itself: the recipe its module exports, as the engine loads it. */
async function coded(file: string): Promise<Manifest> {
  const module: unknown = await import(file);
  const recipe = isFields(module) && isFields(module.default) ? module.default : {};
  // The parameters are a Zod object. One that accepts nothing and answers with a value has a default.
  const shape = isFields(recipe.params) && isFields(recipe.params.shape) ? recipe.params.shape : {};
  const withoutDefault = Object.keys(shape).filter((name) => {
    const schema = shape[name] as { safeParse?: (value: unknown) => { success: boolean; data?: unknown } };
    const parsed = schema.safeParse?.(undefined);
    return parsed === undefined || !parsed.success || parsed.data === undefined;
  });
  return {
    id: text(recipe.id),
    version: text(recipe.version),
    title: text(recipe.title),
    description: text(recipe.description),
    severity: text(recipe.severity),
    category: text(recipe.category),
    tags: list(recipe.tags),
    providers: list(recipe.providers),
    appliesTo: recipe.appliesTo !== undefined,
    fix: recipe.fix !== undefined,
    withoutDefault,
  };
}

/** What the recipe in `file` says of itself. */
export const manifestOf = (file: string): Promise<Manifest> => (file.endsWith(".ts") ? coded(file) : declarative(file));
