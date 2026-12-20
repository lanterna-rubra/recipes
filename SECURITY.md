# Security policy

## Reporting a vulnerability

Report it privately, through the repository's
[private vulnerability reporting](https://github.com/lanterna-rubra/recipes/security/advisories/new)
— the **Security** tab on GitHub, then **Report a vulnerability**. Please do not open a public
issue, discussion or pull request about it.

A report is most useful with:

- the package and its version, and the recipe;
- the version of the engine that ran it — `lr --version`, or the tag of the container image;
- what an attacker has to begin with — a repository they can push to, a pull request to this
  library, nothing;
- the steps, and what they lead to. A repository state that shows it — the files a test case
  would have — is the best report there is.

## What happens next

- The report is acknowledged within seven days.
- You are told whether it is accepted as a vulnerability, and what is planned for it.
- The fix is released as a new version of the package, and an advisory is published in this
  repository. You are credited in it unless you would rather not be.
- Please keep the report private until the fix is released. If ninety days pass without one,
  you are free to publish.

There is no bounty.

## Supported versions

Until a package reaches version 1.0, fixes are made in its latest release alone.

| Version of a package | Fixed |
|---|---|
| The latest release | Yes |
| Anything older | No — upgrade to the latest |

## Scope

Everything this repository releases: the recipes, the templates their fixes render, the
`@lanterna-rubra/recipes-*` packages, and the workflows that check and publish them.

A recipe reads repositories it has no reason to trust, and its fix proposes changes to them.
Of particular interest:

- content of a repository that makes a recipe report `pass` where the standard is not met —
  above all for a standard about security;
- content of a repository that makes a recipe run without end, or use memory without bound;
- a fix that changes more than its pull request says, writes outside the files it names, or
  adds something that grants access or rights nobody asked for;
- text from a repository carried into a pull request where it acts — mentioning people,
  closing issues, running in a workflow;
- a recipe that uses anything at run time but the SDK and the files of its own package;
- a way to publish a package from this repository that was not built from its `main` branch.

What belongs elsewhere:

- What a recipe's process can reach — the network, the file system, a credential — is the
  engine's to confine, and a way around it is a vulnerability of the engine: report it to
  [lanterna-rubra](https://github.com/lanterna-rubra/lanterna-rubra/security/policy).
- A recipe that is wrong without anyone gaining by it — a false `fail`, a clumsy fix — is a
  bug, and welcome as an issue.
- A template is a starting point that a person reviews in a pull request. What an organization
  merges without reading is its review's matter.
