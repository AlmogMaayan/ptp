# 0103_03_ptp-full-opus-trigger

## Why

A slice whose plan rates `opus` is applied at opus even when its rating comes only from its size.  Phase A of `ptp-full` already re-cuts a slice on `NEEDS SPLIT` or a budget halt.  It needs a third, optional trigger that offers an explicitly opus-rated slice one re-cut into smaller slices.  An attempt that changes nothing never stops the run.

## What Changes

- New file `skills/ptp-full/references/opus-recut.md` holds the whole opus trigger contract.  This covers when the pass runs, which slices it offers, the cheap declines, the call to `/ptp:plan-multiple <id>` with the opus re-cut input, the no-op rules and the growth and depth accounting.

- `skills/ptp-full/SKILL.md` gets only pointers.  These go in Phase A step 1's ordering, in *Auto re-cut* (two triggers become three, plus the STOP-rule, recursion-safety, depth, growth-cap and guard-recommendation exceptions) and in one new hard rule.  The front matter and the *Terminal report* section do not change.

## Capabilities

### Modified Capabilities

- `full-plan`: Phase A offers an explicitly opus-rated slice an optional re-cut.

## Impact

- The pass reads no configuration key, so nothing changes in `/ptp:config` or the README config table.

- `skills/ptp-full/SKILL.md` grows from 8,061 to at most 8,300 body words, under the 10,000-word cap in `scripts/check-prompt-budgets.js:31`.

- A run with no explicitly opus-rated slice behaves exactly as today.

## Context

Part of splitting `if an openspec change gets model opus in effort.md, try to re-cut it into sonnet-sized changes (epic 0103_00_opus-recut-to-sonnet)` into slices `0103_01_plan-multiple-opus-recut-input`, `0103_02_opus-recut-cut-rule`, `0103_03_ptp-full-opus-trigger`, `0103_04_opus-recut-report`, `0103_05_opus-recut-docs-release`. This slice depends on `0103_01_plan-multiple-opus-recut-input`, `0103_02_opus-recut-cut-rule`.

## Build state

RED — the terminal report does not name opus splits, fallbacks or failed attempts until 0103_04_opus-recut-report
