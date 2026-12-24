## Why

`/ptp:plan-multiple` writes a brainstorm into a new epic container and moves brainstorms between folders.  Without its own rules, the record of who wrote that brainstorm would be missing or deleted.

## Context

Part of splitting `0113_05_authoring-run-records` into slices `0113_05_01_authoring-run-writers`, `0113_05_02_plan-multiple-run-records`, `0113_05_03_status-authoring-run-notes`. This slice depends on `0113_05_01_authoring-run-writers`.

## What Changes

- Beat 2 saves `stages/brainstorm-run.json` beside the capsule it writes into a new container, before any member starts.
- When step 4 moves `brainstorm.md` into another change folder, it first moves `stages/brainstorm-run.json` there, unchanged.
- Every other stage file is still deleted with the parent.  No stage file goes to `openspec/brainstorms/`, and a path that moves nothing leaves `stages/` alone.
- The outer session checks the capsule's record after beat 2 and before the members.  Step 6 reports a missing record or a missing `dispatch`, and relays the record notices of the members.
- The rule on what the step-6 report may use now allows that check.  The report still does not depend on the order in which members finish.
- Version becomes 0.58.1, with one README changelog row.

Not changed: beat 2's return format, the split decision, and which other files move.

## Capabilities

### Modified Capabilities

- `plan-multiple`: the capsule record, the record move, the check and the report input.
- `change-selector`: the record that moves with its brainstorm on a re-cut and on a fresh split.

## Impact

- `commands/plan-multiple.md`
- `skills/ptp-change-selector/SKILL.md`, §4b rule 1 and §4c
- `skills/ptp-run-at-model/references/authoring-run-records.md`, created by `0113_05_01_authoring-run-writers`
- both `.claude-plugin/` manifests and `README.md`

## Build state

GREEN
