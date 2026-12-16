# Brainstorm — tldr.md in every planned change

<!-- budget-exception: 435 words; the change reverses a rule stated on 14 surfaces and 6 specs, and each surface is cited by path:line so the planner can flip it without re-searching -->

## Decision

Make `tldr.md` a compact-contract artifact, replacing the `TLDR.md` row, written by `/ptp:plan` step 3 right after `proposal.md`.

The ban flips at every surface that states it: `skills/ptp-artifact-contract/SKILL.md:39,64`, `commands/plan.md:126,187`, the `TLDR_PRESENT` code at `scripts/ptp-compact-lint.js:137,151,467,485-488`, `commands/review-plan.md:73,200`, and `schemas/ptp-compact/schema.yaml:4`.

A missing `tldr.md` becomes a new low-severity advisory linter code, so nothing blocks on it.

The file owns one plain-language summary of what the change does and why, for a reader with no ptp context.  Its fixed description is "explain this openspec/change to an idiot".  It is the one sanctioned restatement of `proposal.md`.

## Alternatives

- A `## TL;DR` section inside `proposal.md` — rejected: the request names a file, and the summary would eat `proposal.md`'s keyed 400-word budget (`skills/ptp-artifact-contract/SKILL.md:34`).
- A separate `/ptp:tldr` command — rejected: a second writer is a parallel mechanism; `/ptp:plan` already creates every story folder, and `/ptp:plan-multiple` delegates to it (`commands/plan-multiple.md:12`).
- `tldr.md` in the epic container too — rejected: a container is never an active change and holds only epic-level files (`skills/ptp-artifact-contract/SKILL.md:178-184`); the linter skips it (`ptp-compact-lint.js:399`).
- A new schema name `ptp-compact-v2` — rejected: a v1 change without `tldr.md` reads as "advisory missing", not as defective, so §5 (`SKILL.md:169-171`) calls for the integer bump to 2 at `schema.yaml:2` and `CONTRACT_VERSION` (`ptp-compact-lint.js:41`).

## Assumptions

- Lowercase `tldr.md`, matched without regard to case — `fs.existsSync(... 'TLDR.md')` at `ptp-compact-lint.js:467,486` already accepts either spelling on Windows, and Linux must agree.
- The description phrase is the schema artifact's `description:` and the ownership row's Owns text, not content pasted into the file (`schema.yaml:5-8`).
- Soft budget of 150 words through the empty `SOFT_BUDGETS` slot (`ptp-compact-lint.js:102`); a re-plan rewrites in place, a legacy uppercase `TLDR.md` included.
- The advisory fires for every `ptp-compact` change, old or new: `.openspec.yaml` carries only the schema name (`SKILL.md:170`, `ptp-compact-lint.js:424`).  Archive never gates on presence (`commands/archive.md:191-193`).
- `/ptp:review-plan` loads `tldr.md` and checks it agrees with `proposal.md`, changing `commands/review-plan.md:73,200` and `openspec/specs/review-loop/spec.md:1614,1632,1654-1656,1742-1754`; Codex payloads and code reviews keep excluding it (`skills/ptp-review-loop/SKILL.md:480`, `commands/codex-review.md:50`), so `prompt-compaction` and `run-at-model` stay.
- Specs with deltas: `compact-artifact-contract` (`:45,201-208`), `compact-writers` (`:6-35,58`), `compactness-linter` (`:52,92`), `plugin-docs` (`:300-320`), `archive-and-deploy` (`:276-278`), and `review-loop`, which a grep of `openspec/specs` added to the prompt's five.
- `scripts/ptp-token-baseline.js:194` stays: it reads six frozen archived changes (`:185-192,225-228`) carrying uppercase `TLDR.md`, and that list is never edited to pass a capture (`:183`).  This corrects prompt assumption 9.
- `tests/cli/compact-lint.json` holds no `TLDR_PRESENT` case; the new code gets fixtures.
- `/ptp:status` (`commands/status.md:52-62`) and `/ptp:apply` do not read `tldr.md`; no backfill.
- Release 0.24.0 to 0.25.0 (`.claude-plugin/plugin.json:4`, `marketplace.json:11`), README plan row `:224`, changelog row after `:374`; `skills/ptp/SKILL.md` has no artifact table to update.
