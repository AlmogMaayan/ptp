# 0118_03_script-review-stage-records

## Why

Review runs still write their records by hand, from several copies of the same steps.  `scripts/ptp-stage-record.js` now does this work, so the copies only cost reading time and drift apart.

## What Changes

- Every writer of `stages/brainstorm.json`, `stages/plan.json` and `stages/code.json` calls `scripts/ptp-stage-record.js write`.  Each one says never to write its own script for a record.

- Section "Review-convergence marker" of `skills/ptp-review-loop/SKILL.md` loses the old JSON example, the temp-file steps and the field rules the script enforces.  It keeps what the writer decides, the last-phase rules, the `deferMarker` contract, and the rule that a failed write changes no result.

- `skills/ptp-review-loop/references/code-marker-fingerprint.md` is deleted.  Its rules stay in the `review-loop` spec, and every live citation is changed.

- A failed recheck changes the slice's plan record with `--update`.  With no usable record, it writes a whole one.

- `skills/ptp-full-apply/SKILL.md` no longer says that `/ptp:backlog-continue` uses the marker to skip a review.

- The version goes to 0.67.0, with a README changelog row.

Not changed: record shapes, when a record is written, the cases that write none, one combined write per dual-reviewer run, the tally rules, and the loop steps.

## Capabilities

### Modified Capabilities

- `review-loop`: review records are written by the script.

- `stage-records`: a review record may no longer be written by hand with the same steps.

## Impact

- Skills: `skills/ptp-review-loop/` (`SKILL.md`, two reference files, `behavior-tests.md`), `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-full/references/narrow-recheck.md`, `skills/ptp-full-apply/SKILL.md`.

- Commands and agent: `commands/review-full.md`, `commands/review-plan-full.md`, `commands/review-fix.md`, `agents/ptp-review.md`.

- Tests and release: `scripts/ptp-apply-role-tests.js`, both version files, `README.md`.

## Context

Part of splitting `0118_00_review-loop-slimming` into slices `0118_01_script-lifecycle-stage-records`, `0118_02_script-code-marker-fingerprint`, `0118_03_script-review-stage-records`, `0118_04_script-review-tally`, `0118_05_split-review-loop-by-kind`. This slice depends on `0118_01_script-lifecycle-stage-records` and `0118_02_script-code-marker-fingerprint`.

## Build state

GREEN
