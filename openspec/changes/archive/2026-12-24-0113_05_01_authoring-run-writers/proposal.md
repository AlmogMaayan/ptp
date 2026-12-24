## Why

Runs that write a brainstorm or a plan leave no stage record, so nobody can see later which model and effort wrote them.  The user asked for that to be kept in the stage files.

## Context

Part of splitting `0113_05_authoring-run-records` into slices `0113_05_01_authoring-run-writers`, `0113_05_02_plan-multiple-run-records`, `0113_05_03_status-authoring-run-notes`. This slice depends on `0113_04_stage-record-run-model`.

## What Changes

- Two new lifecycle stage kinds, `brainstorm-run` and `plan-run`.  Each has one state, `completed`, and carries `dispatch`.  Nothing decides on them.
- A run that writes its own `brainstorm.md` in a change folder saves `stages/brainstorm-run.json` beside it at once.  This covers `/ptp:brainstorm`, `/ptp:brainstorm-full`, `/ptp:brainstorm-decompose` with its container capsule, and `/ptp:plan`.
- A successful plan run saves `stages/plan-run.json` as its last write.
- The per-slice members of `/ptp:plan-multiple` run the steps of `/ptp:plan`, so they save both records too.
- An epic container may hold the `brainstorm-run` record.
- A run's report names a record it could not write, or one it wrote without `dispatch`.
- Version becomes 0.58.0, with one README changelog row.

These get no record: a copied or materialized `brainstorm.md`, a review fix, and a brainstorm under `openspec/brainstorms/`.

Not in this slice: the capsule, file moves and report of `/ptp:plan-multiple` (`0113_05_02_plan-multiple-run-records`), and the `/ptp:status` notes (`0113_05_03_status-authoring-run-notes`).

## Capabilities

### Modified Capabilities

- `stage-records`: the two kinds, who writes them, and when.
- `compact-artifact-contract`: what a container may hold.

## Impact

- One new file: `skills/ptp-run-at-model/references/authoring-run-records.md`.
- Edited: `commands/brainstorm.md`, `commands/brainstorm-decompose.md`, `commands/plan.md`, the skills `ptp-brainstorm-full` (with its behavior test), `ptp-full`, `ptp-review-loop` and `ptp-artifact-contract`, both manifests and `README.md`.
- Older changes have no such records and read as before.

## Build state

GREEN
