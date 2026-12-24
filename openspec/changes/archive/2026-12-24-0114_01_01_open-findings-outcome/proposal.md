## Why

A review that halts on size does not hand over what is still open, and its tally rules do not cover that halt.  Later steps need both to fix or split the document.

## Context

Part of splitting 0114_00_auto-fix-size-halt-reviews into 0114_01_review-loop-size-repair, 0114_02_full-review-trim-handoff, 0114_03_plan-open-findings-input, 0114_04_recut-carries-open-findings, 0114_05_auto-recut-default-true, 0114_06_full-continues-brainstorm-halt.

0114_01_review-loop-size-repair is re-cut into 0114_01_01_open-findings-outcome, 0114_01_02_growth-breach-extra-review and 0114_01_03_size-breach-trim.

This slice depends on no other slice.

## What Changes

- Plan and brainstorm reviews return `openFindings`, the list of items still open, at every end state.
- When a size halt skipped the final fix check, the list also holds the last fixes, marked `(fixed, not checked)`.  The size halt report prints the same list.
- `capped` counts the confirmed findings still open at a size halt too, not only at the iteration cap.
- `reviewTally` is returned at every end state, the size halt included.
- One patch version bump, with a README changelog row.

Not changed: when the loop halts, the stage marker format, the config keys, the `-full` commands and `/ptp:full`.  Code and prompt reviews do not return the new field.

## Capabilities

### Modified Capabilities

- `review-loop`: the `openFindings` field.
- `review-cycle-tally`: `capped` and the tally return at every end state.
- `stage-records`: what a stored `capped` means, and when a standalone run writes the tally.

## Impact

- Edited: `skills/ptp-review-loop/SKILL.md`, its `behavior-tests.md`, two files in its `references/` folder, both version manifests and `README.md`.

## Build state

GREEN
