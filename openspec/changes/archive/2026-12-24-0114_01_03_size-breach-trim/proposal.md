## Why

A document that breaks the size check often only repeats itself.  Trimming it once is cheaper than splitting the change.

## Context

Part of splitting 0114_00_auto-fix-size-halt-reviews into 0114_01_review-loop-size-repair, 0114_02_full-review-trim-handoff, 0114_03_plan-open-findings-input, 0114_04_recut-carries-open-findings, 0114_05_auto-recut-default-true, 0114_06_full-continues-brainstorm-halt.

This slice depends on 0114_01_01_open-findings-outcome.

This slice depends on 0114_01_02_growth-breach-extra-review.

## What Changes

- The review loop trims every document that breaks a size rule, once per run, and then runs the extra review.  This covers plan files and brainstorms.
- The extra reviewer sees each cut, and reports a lost required fact as a finding.
- A trim that misses the word limit, fails, or is not fully recorded is undone.  The run then halts with no extra review.
- If the new optional input `trimmedDocuments` names a breaching document, the run halts with no trim.
- The outcome returns the same field, and the report shows word counts.
- One minor version bump, with a README changelog row.

Not changed: the size limits, the stage marker format, and code and prompt reviews.  Passing names between review phases and starting a split are not part of this slice.

## Capabilities

### Modified Capabilities

- `review-loop`: the size repair, its undo, and the returned names.
- `prompt-compaction`: the extra review's prompt may carry the trim record.

## Impact

- Edited: `skills/ptp-review-loop/SKILL.md`, its `behavior-tests.md`, three files in its `references/` folder, both version manifests and `README.md`.

## Build state

GREEN
