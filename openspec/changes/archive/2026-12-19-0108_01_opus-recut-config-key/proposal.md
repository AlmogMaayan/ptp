## Why

The opus re-cut pass always runs today, but a split saves at most half of the parent's apply and apply-review cost, because Opus 5.5 costs exactly twice what Sonnet 5.5 costs.

The split itself adds one `opus.high` decompose run, one `opus.high` `/ptp:plan` per child, and one plan review per child, so the user wants the pass off unless they turn it on.

## What Changes

- A new boolean config key `plan.recutOpusSlices`, default `false`, is resolved once in `ptp-full`'s *Precondition*, right after `review.autoRecutOnBudgetExceeded`, with the same forgiving reader.  A missing, non-boolean or unreadable value resolves to `false` and never stops the run.
- With `false`, the opus pass does not run.  No slice is offered, no `/ptp:plan-multiple` opus re-cut call is made, no `stages/opus-recut.json` is written, and each opus-rated slice is applied at its own rating.  The *Opus re-cut* report section is the one line `Opus re-cut: disabled by config (plan.recutOpusSlices is false)`.
- With `true`, the pass behaves exactly as it does today.
- The `NEEDS SPLIT` planner trigger and the budget trigger do not read the key.
- `skills/ptp-full/references/opus-recut.md` holds the new rules.  `skills/ptp-full/SKILL.md` gets only short edits, because it is close to its 10,000-word cap.
- `/ptp:config` gets the key as entry 7, a `boolean` under a new `plan` parent, with its own menu text, parent rules, error rows and Never rule.
- `scripts/ptp-apply-role-tests.js` gains text checks that pin the gate.
- `README.md` gets a Key reference row, updated `/ptp:full` and `/ptp:full-plan` rows, and a changelog row.  Both manifests move one minor version.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `full-plan`: the key's resolution and its off path are added, and the opus pass and its report section now depend on the key.
- `config`: the new registry entry is added, and the two entries after it move down one place.
- `plugin-docs`: the README documents the key and the release, and the orchestrator rows say the re-cut depends on the key.

## Impact

- Edited: `skills/ptp-full/SKILL.md`, `skills/ptp-full/references/opus-recut.md`, `skills/ptp-config/SKILL.md`, `scripts/ptp-apply-role-tests.js`, `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`.
- `/ptp:status` and the stage-record contract do not change.  With the pass off, a slice has no new record, so status shows `opus re-cut: not checked`, as it already does for a missing record.
- `ptp-backlog-run` and `/ptp:prompt-write-and-full` run `ptp-full` inline, so they follow the key with no edit.

## Build state

GREEN
