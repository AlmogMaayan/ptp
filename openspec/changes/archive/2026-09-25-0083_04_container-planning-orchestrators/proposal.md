# 0083_04_container-planning-orchestrators

## Why

The decomposing flows still move epic-level files into a slice, or to `openspec/brainstorms/`, and cannot start from an epic container.  This slice makes `/ptp:plan-multiple`, `/ptp:brainstorm-decompose` and `/ptp:full` keep those files in `XXXX_00_<slug>`.

## Context

Part of splitting `epic-container-remove-prd` (epic 0083) into slices 0083_01_remove-prd-surface, 0083_02_epic-container-definition, 0083_03_container-direct-writers, 0083_04_container-planning-orchestrators, 0083_05_container-archive-closing-step, 0083_06_container-status-row-release. This slice depends on 0083_01_remove-prd-surface, 0083_02_epic-container-definition, 0083_03_container-direct-writers.

## What Changes

- A container id is a third input mode for `/ptp:plan-multiple` and `/ptp:brainstorm-decompose`.
  - No epic is allocated.  Slices are numbered from the epic's next story, per §4c.
  - The container is read in place and never written, moved or deleted.

- A fresh decomposition that splits gives its new epic a container.
  - `/ptp:plan-multiple` moves the input folder's `prompt.md`, `brainstorm.md` and `analysis.md` there, instead of into the first slice or `openspec/brainstorms/`.
  - Beat 2 writes its epic capsule there when no `brainstorm.md` was moved.  `/ptp:brainstorm-decompose` always writes it.

- A re-cut never touches the container.

- `/ptp:full <container-id>` materializes `prompt.md` inside the container and plans the slices into its epic.  The container is never plan-reviewed or applied.  Legacy `_01` ids behave as today.

- `/ptp:prompt-write` also suggests `/ptp:full <container-id>`.

- Out of scope: the direct writers and `/ptp:plan` (0083_03), archive (0083_05), status (0083_06).  `ptp-full-apply` needs no edit.

- Release: no version bump here.  Slice 0083_06 owns the single epic release bump.

## Capabilities

- `change-selector` — ADDED container decomposition, the fresh-split container, and the re-cut rule.
- `plan-multiple` — MODIFIED the preserve-before-delete and mode-selection (re-cut) requirements.
- `brainstorm-decompose` — MODIFIED the command and beat requirements for a container input and the capsule write.
- `ptp-full` — ADDED planning from a container id.
- `ptp-prompt-write` — ADDED the `/ptp:full` suggestion.

## Impact

- Every epic split by a fresh decomposition now has a `_00` folder beside its slices.

## Build state

GREEN
