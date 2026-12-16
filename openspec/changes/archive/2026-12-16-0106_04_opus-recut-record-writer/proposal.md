# 0106_04_opus-recut-record-writer

## Why

The opus re-cut pass leaves no trace on disk.  After the session ends, nobody can tell whether a slice was checked, split, declined or never reached.  This slice makes the pass write that outcome into each slice's `stages/` folder.

## What Changes

- `skills/ptp-full/references/opus-recut.md` gains a `## Record` section.  When the pass ends or STOPs, it writes `stages/opus-recut.json` for every slice it walked, in one batch, after the failure check's last listing.

- Each walked slice gets one `terminalState`: `split`, `declined`, `fallback`, `failed` or `not-needed`.  A split's record goes into every surviving descendant and names the original opus parent.  A kept opus child of a split parent gets that record with the kept reason.

- After a STOP on a changed listing, the failing slice gets a `failed` record if its folder still exists.  Otherwise the report says no record was written.

- Records go only into slice folders that already exist.  Each write is atomic, a re-run overwrites, and the record blocks nothing.

- In `opus-recut.md` part 5, a no-op now "leaves the plan untouched", not "the folder".

- Release 0.45.0: `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and a README changelog row.

## Capabilities

### Modified Capabilities

- `full-plan`: the opus pass records each walked slice's outcome, and a no-op leaves the plan, not the folder, untouched.

## Impact

- `/ptp:full`, `/ptp:full-plan`, `/ptp:backlog-run` and `/ptp:prompt-write-and-full` all run the ptp-full skill, so all four write the records.  The last two pass the report through and need no edit.

- `skills/ptp-full/SKILL.md` is not edited, so its prompt budget is unchanged.

- The report wording, the record kind and its `/ptp:status` reader, and the parent-drop rule belong to the sibling slices.

## Context

Part of splitting epic 0106 (report and record the opus re-cut) into slices 0106_01_opus-recut-report-lines, 0106_02_opus-recut-stage-record-kind, 0106_03_drop-split-parent-stages, 0106_04_opus-recut-record-writer. This slice depends on 0106_01, 0106_02 and 0106_03.

## Build state

GREEN
