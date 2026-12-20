import { defineRecipe, fail, pass, z } from "@lanterna-rubra/sdk";

const MB = 1024 * 1024;
/** The most files a result lists one by one; the rest are counted. */
const LISTED = 50;

// Nothing here depends on the provider: sizes are read from the repository's content. A file
// kept in Git LFS is in that content as its pointer, a few hundred bytes, so it never counts.
export default defineRecipe({
  id: "contents-no-large-files",
  version: "0.1.0",
  title: "Repository contains no large files",
  description:
    "Large files make every clone and every CI run slower, forever: Git keeps each version. " +
    "Build output belongs in an artifact store and large assets in Git LFS. The size that counts as large is a " +
    "parameter, and so are the paths a policy lets be.",
  severity: "low",
  category: "contents",
  params: z.object({
    maxSizeMb: z.number().positive().default(5).describe("Largest file size allowed, in megabytes."),
    ignore: z
      .array(z.string().min(1))
      .default([])
      .describe("Globs of paths that may be larger: a fixture a test needs, a font, a model the repository is there to hold."),
  }),

  async check(ctx) {
    const limit = ctx.params.maxSizeMb * MB;
    const ignored = new Set(ctx.params.ignore.length > 0 ? await ctx.files.glob(ctx.params.ignore) : []);
    const large = (await ctx.files.list())
      .filter((file) => file.size > limit && !ignored.has(file.path))
      .sort((a, b) => b.size - a.size || a.path.localeCompare(b.path));
    if (large.length === 0) return pass();

    const size = (bytes: number) => `${(bytes / MB).toFixed(1)} MB`;
    const evidence: Array<{ path?: string; detail: string }> = large
      .slice(0, LISTED)
      .map((file) => ({ path: file.path, detail: size(file.size) }));
    if (large.length > LISTED) evidence.push({ detail: `and ${large.length - LISTED} more, none larger than those above` });
    return fail({
      message: `${large.length} file${large.length === 1 ? " is" : "s are"} larger than ${ctx.params.maxSizeMb} MB; the largest is ${large[0]?.path} (${size(large[0]?.size ?? 0)})`,
      evidence,
    });
  },
});
