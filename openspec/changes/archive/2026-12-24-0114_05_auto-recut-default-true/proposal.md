## Why

A plan that still halts on size stops `/ptp:full` and `/ptp:full-plan`, unless the user has already turned on `review.autoRecutOnBudgetExceeded`.  The user wants the run to split that plan without asking.

## Context

Part of splitting 0114_00_auto-fix-size-halt-reviews into 0114_01_03_size-breach-trim, 0114_02_full-review-trim-handoff, 0114_03_plan-open-findings-input, 0114_04_recut-carries-open-findings, 0114_05_auto-recut-default-true, 0114_06_full-continues-brainstorm-halt.

This slice depends on 0114_04_recut-carries-open-findings.

## What Changes

- `review.autoRecutOnBudgetExceeded` defaults to `true` when no configuration layer sets a valid boolean.
- The `/ptp:config` menu marks `on (true)` as the default.
- The README key row shows the new default, and the changelog row names the change.
- The version goes up one patch step.

A resolved `false` still stops the run and reports.

Not changed: how layers are merged, what the key governs, the re-cut steps and their caps, and `plan.recutOpusSlices`.

## Capabilities

### Modified Capabilities

- `config`: the key's default and the menu option marked as default.
- `full-plan`: the value the reader uses when no layer sets the key.

## Impact

- Edited: `skills/ptp-config/SKILL.md`, `skills/ptp-full/SKILL.md`, `scripts/ptp-apply-role-tests.js`, `README.md` and both version manifests.
- Users who never set the key get the split after they upgrade.  To keep the stop, set the key to `false` with `/ptp:config`.

## Build state

GREEN
