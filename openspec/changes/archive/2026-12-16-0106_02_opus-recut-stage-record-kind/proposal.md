## Why

The opus re-cut pass leaves no trace on disk, so nobody can later show that it ran or why it kept a slice.

The stage-record family allows exactly five kinds, so there is no place yet for that trace.

## What Changes

- The stage-record family gains a sixth, lifecycle kind `opus-recut`, stored at `stages/opus-recut.json`.

- Its closed `terminalState` vocabulary is `split`, `declined`, `fallback`, `failed` and `not-needed`.  Its optional fields are `reason`, `effortLine` and `opusParent`.  It carries no `reviewTally`, `fingerprint`, `gateState` or `tests`.

- The kind is non-deciding: no gate reads it, and a missing record blocks nothing.

- `/ptp:status` adds one read-only note to the plan row: `opus re-cut: <state>`, or `opus re-cut: not checked` when the record is absent or unusable.  The table keeps nine rows, and a container shows no note.

- `skills/ptp-review-loop/SKILL.md` describes a six-kind family.

- The plugin version becomes 0.43.0.

## Capabilities

### Modified Capabilities

- `stage-records`: the family's kind list, the vocabulary table, and the non-deciding rule.
- `status`: a new plan-row note for the opus re-cut record.

## Impact

- Edited: `commands/status.md`, `skills/ptp-review-loop/SKILL.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `README.md`.

- `skills/ptp-review-loop/SKILL.md` grows by about 20 words, from about 9,340 toward its 10,000-word cap.

- No writer of the record is added, and the `ptp-full` report does not change.  Slice `0106_04_opus-recut-record-writer` writes the records.

- Until then every plan row shows `opus re-cut: not checked` in `/ptp:status`.

## Context

Part of splitting epic 0106 (report and record the opus re-cut) into slices 0106_01_opus-recut-report-lines, 0106_02_opus-recut-stage-record-kind, 0106_03_drop-split-parent-stages, 0106_04_opus-recut-record-writer. This slice depends on nothing.

Slice `0106_01_opus-recut-report-lines` releases 0.42.0 first.

## Build state

GREEN
