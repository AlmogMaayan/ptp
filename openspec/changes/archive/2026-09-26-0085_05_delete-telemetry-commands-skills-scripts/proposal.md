# 0085_05_delete-telemetry-commands-skills-scripts

## Why

After 0085_01 to 0085_04, nothing live consumes ptp telemetry, but the capability still ships its commands, skills, scripts and spec.  This slice deletes them and clears the small mentions that still cite them.

## Context

Part of splitting `0085_00_remove-telemetry` into slices `0085_01_token-baseline-drop-telemetry`, `0085_02_unwire-claude-run-telemetry`, `0085_03_unwire-codex-and-fanout-telemetry`, `0085_04_remove-telemetry-config-and-workspace-exception`, `0085_05_delete-telemetry-commands-skills-scripts`, `0085_06_docs-and-version-0-21-0`. This slice depends on `0085_01_token-baseline-drop-telemetry`, `0085_02_unwire-claude-run-telemetry`, `0085_03_unwire-codex-and-fanout-telemetry`, `0085_04_remove-telemetry-config-and-workspace-exception`.

It closes 0085_04's RED state, because no live file cites `ptp-telemetry` any more.

## What Changes

- Delete the 8 `commands/telemetry*.md` files and the 8 `skills/ptp-telemetry*/` directories, including the 22 references.

- Delete `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js`.

- Remove the telemetry mentions from `skills/ptp/SKILL.md` (8 router rows), `ptp-branch-guard`, `ptp-change-selector`, `ptp-workflow-cache-heal`, `ptp-backlog-continue`, `ptp-review-loop` and its `review-cycle-tally.md` reference, and the `ptp-compact-lint.js` comment.

- Re-target pressure tests PT-B1 and PT-B6 in `skills/ptp-brainstorming/pressure-tests.md` to surviving files.

- Delete `openspec/specs/telemetry/` by hand.

- Out of scope: `README.md`, versions, `baselines/`, the on-disk `openspec/telemetry/` store.

## Capabilities

- `telemetry` — retired by hand deletion, with no delta.

- `change-selector` — REMOVED the telemetry-report consumer.

- `review-cycle-tally` — the "depends on no telemetry" requirement is replaced by one that needs no external record.

- `fast-mode`, `compactness-linter`, `prompt-compaction`, `review-severity`, `workflow-packaging` — MODIFIED to drop telemetry text.

## Impact

- The `/ptp:telemetry*` commands and `ptp-telemetry*` skills disappear.  No other behavior changes.

## Build state

RED — docs only: README.md still documents the removed `/ptp:telemetry*` commands until 0085_06_docs-and-version-0-21-0
