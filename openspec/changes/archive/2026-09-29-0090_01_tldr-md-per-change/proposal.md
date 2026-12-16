# 0090_01_tldr-md-per-change

## Why

The user wants a plain-language `tldr.md` in every planned change, described as "explain this openspec/change to an idiot".

Today the compact artifact contract bans a TLDR, and the linter flags one at high severity.

## Context

This story is planned from the epic container `0090_00_tldr-md-per-change`, whose `brainstorm.md` is the decision, read in place.

## What Changes

- `skills/ptp-artifact-contract/SKILL.md` replaces the `TLDR.md` row with a `tldr.md` row whose Owns text is "explain this openspec/change to an idiot", with a soft 150-word budget.  The "No TLDR" shape rule becomes a `tldr.md` rule.  The contract version moves to `ptp-compact` / `2`.

- `schemas/ptp-compact/` gains a `tldr` artifact and template, and its `version` becomes `2`.  The installed copy under `openspec/schemas/ptp-compact/` is re-synced.

- `scripts/ptp-compact-lint.js` drops `TLDR_PRESENT` and adds the low `TLDR_MISSING` advisory.  It matches the file name without regard to case and budgets it through `BUDGET_OVERRUN`.

- `/ptp:plan` step 3 writes `tldr.md` right after `proposal.md`, and a re-plan rewrites it in place.

- `/ptp:review-plan` loads `tldr.md` and treats a contradiction with `proposal.md` as "two artifacts disagree".  Its absence raises nothing.  Codex payloads still leave it out.

- The archive surfaces name `tldr.md` among the absent artifacts that never gate.

- Release 0.25.0: plugin and marketplace versions, the README `/ptp:plan` row, and a changelog row.

## Capabilities

### Modified Capabilities

- `compact-artifact-contract`: the ownership rows, the soft-budget posture, the tldr shape rule, and the schema fork's added artifact.
- `compact-writers`: REMOVED the TLDR ban requirement and ADDED its tldr-writing replacement; the design-asymmetry sentence goes.
- `compactness-linter`: `TLDR_MISSING` replaces `TLDR_PRESENT`; `tldr.md` gets the soft budget.
- `review-loop`: artifact review loads `tldr.md` and checks it against the proposal.
- `plugin-docs`: REMOVED and re-ADDED the `/ptp:plan` output-set requirement to name `tldr.md`; ADDED the 0.25.0 lockstep bump.
- `archive-and-deploy`: the no-gate artifact list names `tldr.md`.
- `run-at-model`: the plan-outputs sentence says `/ptp:plan` writes a `tldr.md` it does not require.

## Impact

- `scripts/ptp-token-baseline.js`, `/ptp:status`, `/ptp:apply`, code reviews, and the `prompt-compaction` spec are unchanged.

- Existing changes are not backfilled.  This story itself carries no `tldr.md`, because it is planned under the current contract.

## Build state

GREEN
