# 0103_02_opus-recut-cut-rule

## Why

An opus-rated change should be re-cut into sonnet-sized changes only when the cut is safe and really moves the work below opus.  Beat 2 of `/ptp:plan-multiple` has no rule that says when such a cut is good enough to keep.

## What Changes

- `commands/plan-multiple.md` step 2 gains one paragraph that binds only under the opus re-cut input.  Each parent checkbox and spec requirement goes to exactly one slice, together with every parent-plan constraint on it.  Each slice's rating is predicted with the unchanged `commands/effort.md` rubric, and the prediction never sets a model.

- Step 3 gains the opus re-cut rule.  Under the input it splits only when all four conditions in the spec delta hold, and otherwise returns `PLAN-MULTIPLE-FALLBACK`.

- Step 3's closing note points at *Beat 2's return* for what the outer session does next, instead of saying it always runs `/ptp:plan`.

- No other region of `commands/plan-multiple.md` changes.  No release bump: `0103_05_opus-recut-docs-release` owns versions and the changelog.

## Capabilities

### Modified Capabilities

- `plan-multiple`: adds "An opus re-cut splits only when its cut rule holds".  It is separate from the requirement `0103_01` modifies.

## Impact

- No caller passes the input yet, so every run behaves as it does today.

- `scripts/check-prompt-budgets.js` exempts `commands/plan-multiple.md` (`:99`) and keeps its 8 existing violations.

## Context

Part of splitting `if an openspec change gets model opus in effort.md, try to re-cut it into sonnet-sized changes (epic 0103_00_opus-recut-to-sonnet)` into slices `0103_01_plan-multiple-opus-recut-input`, `0103_02_opus-recut-cut-rule`, `0103_03_ptp-full-opus-trigger`, `0103_04_opus-recut-report`, `0103_05_opus-recut-docs-release`. This slice depends on `0103_01_plan-multiple-opus-recut-input`.

## Build state

GREEN
