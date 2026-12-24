# 0115_01_narrow-recheck-pass

## Why

When `/ptp:full` reviews slice plans in parallel, a slice whose dependency changed gets a second full dual review.

That is slow, and it can stop the run on problems unrelated to the dependency.

## Context

Part of splitting the request "implement re-cut before recheck and narrow rechecks" (epic container `0115_00_recut-first-narrow-rechecks`) into slices `0115_01_narrow-recheck-pass` and `0115_02_recut-before-recheck`.  This slice depends on no other slice.

## What Changes

- The recheck becomes one main-agent pass with no second reviewer.  It asks only whether the slice still agrees with the current plans of its changed dependencies, and it may make small edits to its own slice.

- The outer session copies each slice's plan files to a temporary folder before the slice's first review.  The difference guides the recheck, and also shows edits the review did not report as fixes.

- A recheck passes or fails.  A failed one blocks the apply phase and marks the slice as not converged.

- A passed recheck no longer replaces a failed full review, which alone decides a size re-cut.

- The report shows each recheck result beside the full review's state, and adds the recheck's counts to the tally.

- The versions go to 0.60.0, with a README changelog row.

Not changed: when the recheck runs, the auto re-cut steps, serial runs, config keys, `review-plan-full` and `ptp-review-loop`.

## Capabilities

### Modified Capabilities

- `full-plan`: the recheck after a parallel plan review, the gate, the plan-phase report and its tally tables.

## Impact

- New file `skills/ptp-full/references/narrow-recheck.md`.

- `skills/ptp-full/SKILL.md`, which points to it.

- `scripts/ptp-apply-role-tests.js`, both version files and `README.md`.

- `/ptp:full-plan` and `ptp-backlog-run` get the same behavior, because they run the same Phase A.

## Build state

GREEN
