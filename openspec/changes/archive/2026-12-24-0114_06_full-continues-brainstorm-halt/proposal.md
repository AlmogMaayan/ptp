# 0114_06_full-continues-brainstorm-halt

## Why

`/ptp:full` stops when a brainstorm review halts on size, and asks the user to split the work by hand.

Its next phase already splits work, so the run can go on by itself.

## Context

Part of splitting 0114_00_auto-fix-size-halt-reviews into 0114_01_03_size-breach-trim, 0114_02_full-review-trim-handoff, 0114_03_plan-open-findings-input, 0114_04_recut-carries-open-findings, 0114_05_auto-recut-default-true, 0114_06_full-continues-brainstorm-halt.

- depends on 0114_02_full-review-trim-handoff: the brainstorm review outcome carries its open findings and says when the second reviewer never ran.
- depends on 0114_03_plan-open-findings-input: `/ptp:plan-multiple` accepts an open review findings list.
- depends on 0114_04_recut-carries-open-findings: `ptp-full` keeps findings per lineage for later re-cuts.

## What Changes

- A Phase 0 that ends in `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET EXCEEDED` continues to Phase A.  No config key turns this on or off.

- Phase A gets the same change id as after a converged brainstorm, plus the brainstorm's open findings.  Later re-cuts get those findings too.

- The Phase 0 report shows the new gate status `continued`, lists the open findings, and says when the second reviewer never ran.

- The `/ptp:full` row in `README.md` describes the new behavior.  Both manifests get a patch bump, with a README changelog row.

Not changed: iteration caps, a missing `brainstorm.md`, and a refused or failed Phase 0 still stop the run.  The gate before Phase B, `/ptp:full-plan`, the Phase 0 skip check and the standalone brainstorm commands stay as they are.

## Capabilities

### Modified Capabilities

- `ptp-full`: the brainstorm-convergence gate, the handoff to Phase A and the Phase 0 report section.

## Impact

- `skills/ptp-full/SKILL.md`, `scripts/ptp-apply-role-tests.js`, `README.md` and both `.claude-plugin/` manifests.

- `/ptp:backlog-run` and `/ptp:prompt-write-and-full` run `ptp-full`, so they continue on a size halt too.

## Build state

GREEN
