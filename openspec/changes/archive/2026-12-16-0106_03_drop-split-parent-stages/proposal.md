## Why

When `/ptp:plan-multiple` splits a parent, nothing says what happens to the parent's `stages/` folder.

On a fresh decomposition it moves into the first slice as one of the "other files", so that slice shows review records for reviews it never had.

## What Changes

- A split parent's `stages/` folder is deleted with the parent and never moved, on both the re-cut path and the fresh-decomposition path of `/ptp:plan-multiple` step 4.
- `commands/plan-multiple.md` step 4 says so on the re-cut bullet and the fresh "Preserve first" bullet, and its hard rule on parent deletion names the drop.
- `skills/ptp-change-selector/SKILL.md` §4b rule 1 and the §4c "Fresh-split container" bullet say the same.
- "The folder stays untouched" for the opus re-cut fallback (`commands/plan-multiple.md:217`) stays word for word.  Container mode and the folderless re-cut still move and delete nothing.
- The plugin version becomes 0.44.0, with a README changelog row.

## Capabilities

### Modified Capabilities

- `plan-multiple`: a split parent's stage records are dropped with it, on both split paths.
- `change-selector`: §4b rule 1 and the fresh-split container rule exclude `stages/` from the moved files.

## Impact

- Edited: `commands/plan-multiple.md`, `skills/ptp-change-selector/SKILL.md`, `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`.
- Not edited: `skills/ptp-full/`, `commands/brainstorm-decompose.md`, `commands/status.md`.

## Context

Part of splitting epic 0106 (report and record the opus re-cut) into slices 0106_01_opus-recut-report-lines, 0106_02_opus-recut-stage-record-kind, 0106_03_drop-split-parent-stages, 0106_04_opus-recut-record-writer. This slice depends on nothing.

It releases 0.44.0, after 0106_01 (0.42.0) and 0106_02 (0.43.0).

## Build state

GREEN
