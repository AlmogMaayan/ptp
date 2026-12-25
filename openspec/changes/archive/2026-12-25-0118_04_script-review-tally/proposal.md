# 0118_04_script-review-tally

## Why

Agents add up the review counts, merge two phases and draw the tally table by hand, from long rules they must load first.  A script does the same sums and the same table every time.

## Context

Part of splitting `0118_00_review-loop-slimming` into slices `0118_01_script-lifecycle-stage-records`, `0118_02_script-code-marker-fingerprint`, `0118_03_script-review-stage-records`, `0118_04_script-review-tally`, `0118_05_split-review-loop-by-kind`. This slice depends on `0118_01_script-lifecycle-stage-records` and `0118_03_script-review-stage-records`.

## What Changes

- `node scripts/ptp-stage-record.js tally` reads the agent's counts as JSON on stdin.  It prints the `reviewTally` data, or the finished table with `--table`.

- The script adds the counts of each iteration, merges the phases by reviewer, and adds the counts of a rechecked slice.

- It checks that the counts add up.  When they do not, it prints a notice and changes no count.

- The agent still supplies every count, `fixed` and `capped` included.  The script writes no file and decides nothing.

- A tally that cannot be produced is left out of the record, as today.  A failed run is reported and changes no result.

- The adding, merging and drawing rules leave the review loop skill and its references.  The table rules live only in the spec.

- The caption gets one fixed wording, and a column with no number at all totals `unknown`.

- The version becomes 0.68.0, with a README changelog row.

Not changed: what each counter means, the terminal states, the `write` job, `commands/review-fix.md` and `workflows/ptp-full-apply.js`.

## Capabilities

### Modified Capabilities

- `review-tally-format`: the script draws the table, the caption wording is fixed, and an all-unknown column has a rule.

- `review-cycle-tally`: the loop keeps counts per iteration, and the script turns them into `reviewTally`.

- `review-loop`: the dual-reviewer commands merge and print through the script.

## Impact

- Script: `scripts/ptp-stage-record.js`.

- Review loop: `skills/ptp-review-loop/` (`SKILL.md`, three references and `behavior-tests.md`).

- Callers: `commands/review-full.md`, `commands/review-plan-full.md`, `commands/brainstorm-full.md`, `agents/ptp-review.md`, and the skills `ptp-review-brainstorm-full`, `ptp-brainstorm-full`, `ptp-prompt-full`, `ptp-full` and `ptp-full-apply`.

- Tests and release: `scripts/ptp-apply-role-tests.js`, both version files and `README.md`.

## Build state

GREEN
