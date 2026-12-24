## Why

When a review halts on size, its open findings are lost as soon as the document is split or planned again.  The planners need a way to receive them and settle them.

## Context

Part of splitting 0114_00_auto-fix-size-halt-reviews into 0114_01_03_size-breach-trim, 0114_02_full-review-trim-handoff, 0114_03_plan-open-findings-input, 0114_04_recut-carries-open-findings, 0114_05_auto-recut-default-true, 0114_06_full-continues-brainstorm-halt.

This slice depends on no other slice.

## What Changes

- `/ptp:plan-multiple` and `/ptp:plan` accept an optional list of open review findings from an orchestrating caller.
- `/ptp:plan-multiple` hands the list to the decompose run, to every slice planner, and to the single `/ptp:plan` call when it does not split.
- Each finished plan resolves every finding in its scope, or rejects it with the check it ran, and reports which.
- The `/ptp:plan-multiple` report lists every finding, and offers no `/ptp:apply` while one is open.

Not changed: any run without the list, the slice-list format, id allocation, deletion rules and artifact budgets.  No caller supplies the list yet.

## Capabilities

### Modified Capabilities

- `plan-multiple`: the input, how it is handed down, and its report.
- `compact-writers`: how `/ptp:plan` settles and reports findings.

## Impact

- `commands/plan-multiple.md`
- `commands/plan.md`
- both `.claude-plugin/` manifests and `README.md`

## Build state

GREEN
