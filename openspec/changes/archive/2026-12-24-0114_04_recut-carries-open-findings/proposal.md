# 0114_04_recut-carries-open-findings

## Why

When a plan review halts on size, `/ptp:full` can split the slice, but the open review findings are lost with the old plan.

The new plans can then repeat the same mistakes.

## Context

Part of splitting 0114_00_auto-fix-size-halt-reviews into 0114_01_03_size-breach-trim, 0114_02_full-review-trim-handoff, 0114_03_plan-open-findings-input, 0114_04_recut-carries-open-findings, 0114_05_auto-recut-default-true, 0114_06_full-continues-brainstorm-halt.

depends on 0114_02_full-review-trim-handoff

depends on 0114_03_plan-open-findings-input

## What Changes

- A budget-trigger re-cut in `/ptp:full` and `/ptp:full-plan` passes the halted slice's open findings to `/ptp:plan-multiple`.

- Any later re-cut of that slice's children passes them again, whichever trigger fires.

- The *Auto re-cut slices* report entry and the plan-convergence STOP list the open findings and say when the second reviewer never ran.

- The plugin and marketplace versions get a patch bump, with a README changelog row.

Not changed: the re-cut guards, the depth and growth caps, the one-unit fallback STOP, the iteration-cap STOPs, the default of `review.autoRecutOnBudgetExceeded` and the Phase 0 gate.

## Capabilities

### Modified Capabilities

- `full-plan`: open findings travel with a re-cut lineage and appear in the terminal report.

## Impact

- `skills/ptp-full/SKILL.md`, its assertions in `scripts/ptp-apply-role-tests.js`, the manifests and `README.md`.

- `ptp-backlog-run` gets the same behavior, because it runs the same Phase A.

## Build state

GREEN
