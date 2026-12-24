## Why

The shared review loop now trims a document that breaks the size check.  A full review runs that loop twice, so without a handoff the same document could be trimmed twice.  A leftover size halt also has to show what is still open.

## Context

Part of splitting 0114_00_auto-fix-size-halt-reviews into 0114_01_03_size-breach-trim, 0114_02_full-review-trim-handoff, 0114_03_plan-open-findings-input, 0114_04_recut-carries-open-findings, 0114_05_auto-recut-default-true, 0114_06_full-continues-brainstorm-halt.

This slice depends on `0114_01_03_size-breach-trim`.

## What Changes

- `/ptp:review-plan-full` and `/ptp:review-brainstorm-full` pass Phase 1's trimmed document names into Phase 2.  The rest of Phase 2's loop state stays fresh.
- On `ARTIFACT BUDGET EXCEEDED` and `PHASE 2 ARTIFACT BUDGET EXCEEDED`, their report and returned outcome carry the open findings.
- When Phase 1 halted, both also say that the second reviewer never ran.
- `/ptp:brainstorm-full` lists both size halts in its terminal table, and relays them with the open findings and the split recommendation.
- One patch version bump, with a README changelog row.

Not changed: the loop's trim rules, the stage marker format, and the `/ptp:full` gates.  These commands recommend a split and never start one.

## Capabilities

### Modified Capabilities

- `review-loop`: the trim handoff, the size-halt outcome, and the tally at size halts.
- `review-brainstorm`: the six end states in both brainstorm orchestration skills.

## Impact

- Edited: `commands/review-plan-full.md`, the `ptp-review-brainstorm-full` and `ptp-brainstorm-full` skills with their behavior tests, one remark in `skills/ptp-full/SKILL.md`, `scripts/ptp-apply-role-tests.js`, both version manifests and `README.md`.

## Build state

GREEN
