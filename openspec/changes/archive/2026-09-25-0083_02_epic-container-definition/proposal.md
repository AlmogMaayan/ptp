# 0083_02_epic-container-definition

## Why

Epic-level files (`prompt.md`, `brainstorm.md`, `analysis.md`) need one home per epic that is not a story.  Every later slice of epic 0083 needs a shared name and a shared set of rules for that home first.

## Context

Part of splitting `epic-container-remove-prd` (epic 0083) into slices 0083_01_remove-prd-surface, 0083_02_epic-container-definition, 0083_03_container-direct-writers, 0083_04_container-planning-orchestrators, 0083_05_container-archive-closing-step, 0083_06_container-status-row-release. This slice depends on 0083_01_remove-prd-surface.

## What Changes

- `ptp-change-selector` defines the epic container: folder `XXXX_00_<slug>`, where `<slug>` is the epic's kebab description.
  - A container is not an active change.  `epic:all`, `epic:XXXX`, `story:NN` and every empty-selector default skip it.
  - An exact bare id still resolves to it.
  - A consumer that needs planning artifacts stops on a container.
  - §4 epic allocation also scans `openspec/epics_00/`, with the date prefix stripped.
  - Archive handling and the status row are named extension points for 0083_05 and 0083_06.

- `ptp-artifact-contract` states what a container may hold: `prompt.md`, `brainstorm.md`, `analysis.md`, and `stages/` markers.  It never holds `proposal.md`, `design.md`, `tasks.md`, `specs/`, or `effort.md`.

- `scripts/ptp-compact-lint.js` reports a container as skipped, even under `--assume-contract=ptp-compact`.

- The four places that list changes outside §3 cite the skip.  `ptp-backlog-continue` skips `_00` folders in its per-epic loops.

- Out of scope: which commands write into a container, the archive move, the status row.

- Release: no version bump here.  Slice 0083_06 owns the single epic release bump.

## Capabilities

- `change-selector` — ADDED container definition, selector skip and consumer guard.  MODIFIED allocation scan.
- `compact-artifact-contract` — ADDED container contents.
- `compactness-linter` — ADDED container skip.

## Impact

- No behavior changes today, because nothing creates a container yet.

## Build state

GREEN
