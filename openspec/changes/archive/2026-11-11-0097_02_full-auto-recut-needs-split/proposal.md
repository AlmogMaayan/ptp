# 0097_02_full-auto-recut-needs-split

## Why

When a slice's own `/ptp:plan` returns `NEEDS SPLIT`, `/ptp:full` stops and asks the user to run `/ptp:plan-multiple <slice-id>` by hand.  The user always runs it, so Phase A now runs that re-cut itself and carries on.

## Context

Part of splitting `ptp:full auto re-cuts a NEEDS SPLIT slice instead of stopping` into slices `0097_01_plan-multiple-folderless-recut`, `0097_02_full-auto-recut-needs-split`. This slice depends on `0097_01_plan-multiple-folderless-recut`.

## What Changes

- `skills/ptp-full/SKILL.md` Phase A step 1 re-cuts every `NEEDS SPLIT` slice before any plan review, one at a time in ascending id order, with the resolved `parallel` posture.  It splices the children in at the parent's position.

- The auto re-cut step under step 3 gains this "planner trigger" beside the budget trigger.  Both share one procedure and one cap budget.  A child that returns `NEEDS SPLIT` is re-cut again under the caps, and the immediate-cap rule goes.  No id is re-cut twice in one run.

- The planner trigger is always on.  `review.autoRecutOnBudgetExceeded` keeps its default and still governs only the budget halt.

- The run still stops on a cap, a repeated id, a folderless id `/ptp:plan-multiple` would not re-cut (no active container, or an archived change of that id), a refused, failed or cross-reference-unverified member, the implementation-already-started STOP, either iteration cap, and a budget halt while the key is `false`.

- The *Auto re-cut slices* report bullet names which trigger fired.

- `skills/ptp-backlog-run/SKILL.md` says a `NEEDS SPLIT` left standing by a stopped lineage is still non-convergence.

- README command rows, version `0.30.0` in both manifests, and a changelog row.

## Capabilities

### Modified Capabilities

- `full-plan`: a new requirement for the planner trigger; the budget re-cut requirement drops its `NEEDS SPLIT` stop; the report requirement names the trigger.

- `ptp-writing-plans`: the orchestrator scenario lets `/ptp:full` perform the re-cut.

- `backlog-run`: a `NEEDS SPLIT` counts as non-convergence only when a stopped lineage left it standing.

## Impact

- `/ptp:full`, `/ptp:full-plan` and `/ptp:backlog-run phase:plan` re-cut oversized slices with no user step.

- Direct `/ptp:plan` and `/ptp:plan-multiple` still only recommend the re-cut.  Cap values and config docs do not change.

## Build state

GREEN
