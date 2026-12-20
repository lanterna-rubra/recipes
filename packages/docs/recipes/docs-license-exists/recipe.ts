import { defineRecipe, fail, pass, z } from "@lanterna-rubra/sdk";

/**
 * The licenses the fix can add: the text of each is a template of this package,
 * `docs-license-<name in lower case>.hbs`. `proprietary` is no license at all — a statement
 * that none is granted, which is what a repository without a license file already means.
 */
export const LICENSES = [
  "proprietary",
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "MPL-2.0",
  "GPL-3.0",
  "AGPL-3.0",
  "Unlicense",
] as const;

export type License = (typeof LICENSES)[number];

/** Where a license is looked for: the names GitHub takes for one, at the repository root, and the directory of the REUSE convention. */
export const LICENSE_FILES = [
  "{LICENSE,LICENCE,License,Licence,license,licence}{,.md,.txt,.rst}",
  "{LICENSE,LICENCE}-*",
  "{COPYING,Copying,copying}{,.md,.txt,.LESSER}",
  "{UNLICENSE,Unlicense,unlicense}{,.md,.txt}",
  "LICENSES/*",
];

export interface LicenseLocation {
  /** The license files that were found, in order of name. */
  paths: string[];
}

export default defineRecipe({
  id: "docs-license-exists",
  version: "0.1.0",
  title: "Repository has a license",
  description:
    "A license file states under which terms the code may be used. Without one, nobody outside the team can tell " +
    "whether they may use it — and by default they may not. It is looked for at the repository root, under the names " +
    "GitHub takes for one: LICENSE, COPYING, UNLICENSE, with or without an extension, and a LICENSES directory.",
  severity: "medium",
  category: "legal",
  tags: ["community"],

  params: z.object({
    license: z
      .enum(LICENSES)
      .default("proprietary")
      .describe(
        "The license the fix adds. The default grants nothing: it says in words what a repository without a license already means.",
      ),
    holder: z
      .string()
      .default("")
      .describe("Who holds the copyright, as the license the fix adds names them. Left empty: the owner of the repository."),
  }),

  async check(ctx) {
    const paths = await ctx.files.glob(LICENSE_FILES);
    if (paths.length > 0) return pass<LicenseLocation>({ data: { paths } });
    return fail({
      message:
        "No license file found at the repository root. Add a LICENSE file with the license your organization uses for this kind of repository.",
      evidence: [{ path: "LICENSE", detail: "not found" }],
    });
  },

  async fix(ctx) {
    const { license } = ctx.params;
    // The owner is what comes before the repository's name: an organization, or a person.
    const owner = ctx.repo.fullName.includes("/") ? ctx.repo.fullName.slice(0, ctx.repo.fullName.indexOf("/")) : ctx.repo.name;
    const holder = ctx.params.holder.trim() || owner;
    const year = ctx.clock.now().getUTCFullYear();
    ctx.changes.write("LICENSE", await ctx.templates.render(`docs-license-${license.toLowerCase()}.hbs`, { year, holder }));

    if (license === "proprietary") {
      return {
        title: "Add a license file that says no license is granted",
        body:
          "This repository has no license file.\n\n" +
          `This pull request adds a \`LICENSE\` that reserves all rights to ${holder}. It changes nothing about what anyone ` +
          "may do with the code — without a license nobody may use it — and says so where people look.\n\n" +
          "If this repository is meant to be open source, close this pull request and set the `license` parameter of " +
          "`docs-license-exists` in your policy to the license you use.",
      };
    }
    return {
      title: `Add the ${license} license`,
      body:
        "This repository has no license file.\n\n" +
        `This pull request adds the ${license} license as \`LICENSE\`, which is the license your organization's policy names, ` +
        `with ${holder} as the copyright holder where the license names one.\n\n` +
        "Merging it grants everyone who can read this repository the rights the license gives. Check that this is what " +
        "you intend for this repository before you merge.",
    };
  },
});
