# Prompt

## Understanding

The user's request, word for word: "in every openspec/change create also tldr.md . the description of this file is as follow always 'explain this openspec/change to an idiot'".

Every OpenSpec change folder that ptp creates gets a new file named `tldr.md`.

The file's fixed description is "explain this openspec/change to an idiot".

The file holds a short, plain-language summary of what the change does and why.

This reverses a rule that exists today.  Today ptp bans a TLDR in change artifacts.

The ban is stated or enforced in these places:

- `skills/ptp-artifact-contract/SKILL.md:39` and `:64` ("No TLDR").
- `commands/plan.md:126` and `:187`.
- `scripts/ptp-compact-lint.js:485-488`, which raises a high-severity `TLDR_PRESENT` finding.

The work is to make `tldr.md` a required artifact.

The work also updates every surface that states or enforces the ban.

## Assumptions

1. `/ptp:plan` writes `tldr.md` in step 3 of `commands/plan.md`.  `/ptp:plan-multiple`, `/ptp:full-plan`, and `/ptp:full` reuse that step.
2. The phrase "explain this openspec/change to an idiot" is the artifact's `description:` in `schemas/ptp-compact/schema.yaml`.  It is also the text of the contract's ownership row, word for word.  It is not pasted into `tldr.md` itself.
3. These surfaces change together: the artifact contract, the schema, `commands/plan.md`, the linter and `tests/cli/compact-lint.json`, `commands/review-plan.md`, and the live specs `compact-artifact-contract`, `compact-writers`, `compactness-linter`, `plugin-docs`, and `archive-and-deploy`.
4. Archive and status do not gate on `tldr.md`.  A missing file is at most a low-severity advisory linter finding.  The linter raises it only on new changes.
5. The file has a soft budget of about 150 words.  A re-plan rewrites it in place.
6. Plan reviewers check that `tldr.md` agrees with the proposal.  Code reviews and Codex payloads still leave it out.
7. Existing changes are not backfilled.
8. The release follows the project CLAUDE.md.  Bump `plugin.json` and `marketplace.json` from 0.24.0 to 0.25.0 and update README.md.  Bump the schema version from 1 to 2.
9. The filename is lowercase `tldr.md`.  The linter and `scripts/ptp-token-baseline.js:194` must match it without regard to case, because Windows file names are case-insensitive.
10. Epic containers (`XXXX_00_*`) do not get a `tldr.md`.  Story folders (`NN` of 01 or higher) do.
11. Brainstorm-only and analyze-only folders get `tldr.md` when they are planned.
12. `/ptp:apply` does not touch `tldr.md`.  Only planning and plan review write it.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-09-29.
