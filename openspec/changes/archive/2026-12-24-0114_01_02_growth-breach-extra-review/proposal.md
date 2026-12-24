## Why

A review that halts because a document grew three rounds in a row never checks its last fixes.  Often those fixes were fine, and the user is told to split a document that is within its limit.

## Context

Part of splitting 0114_00_auto-fix-size-halt-reviews into 0114_01_review-loop-size-repair, 0114_02_full-review-trim-handoff, 0114_03_plan-open-findings-input, 0114_04_recut-carries-open-findings, 0114_05_auto-recut-default-true, 0114_06_full-continues-brainstorm-halt.

depends on 0114_01_01_open-findings-outcome

## What Changes

- For plan and brainstorm reviews, a size breach caused only by growth starts one extra full review.
- The extra review may run past `review.maxIterations`, and it is always the last pass.
- It ends at `DONE` when nothing is left open, and at `ARTIFACT BUDGET EXCEEDED` otherwise.
- The report says when a run converged, or halted, on the extra review.
- One patch version bump, with a README changelog row and a note in the `review.maxIterations` row.

Not changed: a document over its keyed budget still halts directly, a halt still only recommends a split, and code and prompt reviews behave as before.  Trimming is a later slice.

## Capabilities

### Modified Capabilities

- `review-loop`: the growth breach, the extra review, the final-pass fix check, and the iteration cap.

## Impact

- New: `skills/ptp-review-loop/references/size-repair.md`.
- Edited: that skill's `SKILL.md`, `behavior-tests.md`, and the `bounded-review.md`, `final-pass-fix-check.md` and `review-cycle-tally.md` references; both version manifests; `README.md`.

## Build state

GREEN
