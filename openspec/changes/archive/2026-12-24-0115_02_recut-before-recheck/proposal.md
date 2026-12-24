# 0115_02_recut-before-recheck

## Why

When slices are reviewed in parallel, `/ptp:full` rechecks dependent slices first and splits the oversized ones afterwards.

A split then forces another recheck, so a slice can be checked twice, the first time against a plan that is about to be deleted.

## Context

Part of splitting the request "implement re-cut before recheck and narrow rechecks" (epic container `0115_00_recut-first-narrow-rechecks`) into slices `0115_01_narrow-recheck-pass` and `0115_02_recut-before-recheck`.  This slice depends on `0115_01_narrow-recheck-pass`.

## What Changes

- On the parallel path of `/ptp:full` and `/ptp:full-plan`, every allowed size re-cut now finishes before the recheck.  The new children are planned and reviewed first, and a child that is still too big is split first.

- One recheck walk then runs over the final slices, and the gate follows.  No slice is rechecked twice.

- A split counts as a change.  A slice that depended on the split slice is always rechecked against all the slices that replaced it.

- The walk still runs when the gate must fail anyway, so the report shows every problem at once.

- The plugin and marketplace versions go from 0.60.0 to 0.61.0, with a README changelog row.

Not changed: what a recheck checks and reports, the serial path, the planner and opus triggers, the guards and caps, the re-cuts that stop a run today, and every config key.

## Capabilities

### Modified Capabilities

- `full-plan`: size re-cuts settle before one recheck walk, and a split counts as a change.

## Impact

- `skills/ptp-full/SKILL.md`, only inside *Auto re-cut*.

- The recheck reference file that `0115_01_narrow-recheck-pass` creates under `skills/ptp-full/references/`, which gets one new section and loses its rule for a repeated walk.

- `scripts/ptp-apply-role-tests.js`, both version files and `README.md`.

- `ptp-backlog-run` gets the same order, because it runs the same Phase A.

## Success criteria

- In a real parallel run where one slice halts on size, the report shows its re-cut, and each dependent slice is rechecked once.  The repository has no test that runs Phase A, so its checks cover only the written rules.

## Build state

GREEN
