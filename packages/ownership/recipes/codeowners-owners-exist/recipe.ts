import { defineRecipe, fail, pass } from "@lanterna-rubra/sdk";
import { parseCodeowners } from "@lanterna-rubra/sdk/parsers";

/** Remove the given owners from one CODEOWNERS line, leaving pattern, spacing and comments alone. */
export function removeOwnersFromLine(line: string, owners: readonly string[]): string {
  let out = line;
  for (const owner of owners) {
    const escaped = owner.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`[ \\t]+${escaped}(?=[ \\t#]|$)`, "g"), "");
  }
  return out;
}

export default defineRecipe({
  id: "codeowners-owners-exist",
  version: "0.1.1",
  title: "Everyone in CODEOWNERS is a current member of the organization",
  description:
    "An owner who has left the organization, or a team that no longer exists, cannot review anything. " +
    "Review requests to them go nowhere, and the code they were listed for is effectively unowned.",
  severity: "high",
  category: "ownership",
  dependsOn: ["codeowners-exists"],
  inputs: ["content", "org"],
  // checklist: allow provider-in-id — CODEOWNERS is not GitHub's alone — other providers read one too — but Azure DevOps has none, and another name would break every policy that names this one
  providers: ["github"],

  async check(ctx) {
    const { path } = ctx.dep<{ path: string }>("codeowners-exists").data;
    const { entries } = parseCodeowners(await ctx.files.read(path));

    // The organization's directory answers for the provider the repository is on, so nothing
    // here names one. What a handle is differs by provider — on GitLab an owner may be a group,
    // a nested group or a role (`@@maintainer`) — and `ctx.org.exists` has to resolve each.
    const evidence: Array<{ path: string; line: number; detail: string }> = [];
    const known = new Map<string, boolean>();
    for (const entry of entries) {
      for (const owner of entry.owners) {
        // E-mail owners cannot be resolved against the directory by handle; they are left alone.
        if (!owner.startsWith("@")) continue;
        if (!known.has(owner)) known.set(owner, await ctx.org.exists(owner));
        if (!known.get(owner)) evidence.push({ path, line: entry.line, detail: `${owner} is not in the organization` });
      }
    }

    if (evidence.length === 0) return pass();
    const unknown = [...known].filter(([, exists]) => !exists).map(([owner]) => owner);
    return fail({
      message: `${path} names ${unknown.length} owner${unknown.length === 1 ? "" : "s"} not in the organization: ${unknown.join(", ")}`,
      evidence,
      data: { path, unknown },
    });
  },

  async fix(ctx, result) {
    const { path, unknown } = result.data as { path: string; unknown: string[] };
    const affected = new Set(result.evidence.map((item) => item.line));
    const text = await ctx.files.read(path);
    const lines = text.split("\n").map((line, index) => (affected.has(index + 1) ? removeOwnersFromLine(line, unknown) : line));
    ctx.changes.write(path, lines.join("\n"));

    // A line that is left with a pattern alone clears ownership of that path: say which, so the reviewer assigns them.
    const { entries } = parseCodeowners(lines.join("\n"));
    const unowned = entries.filter((entry) => affected.has(entry.line) && entry.owners.length === 0);
    return {
      title: "Remove former members from CODEOWNERS",
      body:
        `These owners in \`${path}\` are no longer members of the organization and cannot review pull requests:\n\n` +
        `${unknown.map((owner) => `- \`${owner}\``).join("\n")}\n\n` +
        "This pull request removes them." +
        (unowned.length > 0
          ? ` That leaves ${unowned.length === 1 ? "this path" : "these paths"} without an owner — please assign the team that owns ${unowned.length === 1 ? "it" : "them"} now, before merging:\n\n` +
            unowned.map((entry) => `- \`${entry.pattern}\` (line ${entry.line})`).join("\n")
          : " Every line it touches still has an owner."),
    };
  },
});
