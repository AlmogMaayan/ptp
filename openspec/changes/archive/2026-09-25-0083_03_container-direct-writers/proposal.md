# 0083_03_container-direct-writers

## Why

Epic-level files still land in a story folder `XXXX_01_<desc>`, even though slice 0083_02 defined the epic container `XXXX_00_<slug>` for them.  This slice makes the single-change writers put those files in the container, and makes `/ptp:plan` find them there.

## Context

Part of splitting `epic-container-remove-prd` (epic 0083) into slices 0083_01_remove-prd-surface, 0083_02_epic-container-definition, 0083_03_container-direct-writers, 0083_04_container-planning-orchestrators, 0083_05_container-archive-closing-step, 0083_06_container-status-row-release. This slice depends on 0083_01_remove-prd-surface, 0083_02_epic-container-definition.

## What Changes

- A fresh epic allocated by `/ptp:prompt-write`, `/ptp:analyze`, `/ptp:brainstorm` or `/ptp:brainstorm-full` is the container `XXXX_00_<desc>`.  The epic-level file goes there, and no `_01` story is created.
  - `/ptp:analyze` always allocates a fresh container.
  - An existing id keeps its folder.  A story-level brainstorm stays in its story.

- `/ptp:plan` handed a container id plans the epic's next story.  It allocates no epic, reads the container's files in place, and writes nothing into the container.

- Readers look for an epic-level file in the story first, then in the epic container.  Old epics that keep these files in `_01` still work, so nothing is migrated.  The brainstorm reviewers and the plan reviewers' disputed-decision carve-out use this lookup.

- `ptp-change-selector` §4 owns these rules.  Slice 0083_04 cites them for `/ptp:plan-multiple`, `/ptp:brainstorm-decompose` and `/ptp:full`.

- Out of scope: the orchestrators (0083_04), archive (0083_05), status (0083_06).  `/ptp:brainstorm-only` is unchanged.

- Release: no version bump here.  Slice 0083_06 owns the single epic release bump.

## Capabilities

- `change-selector` — ADDED container writers, planning from a container, and the epic-level file lookup.
- `analyze` — REMOVED the stale "appropriate change folder" requirement and ADDED its container replacement.  MODIFIED the hard rules and the producer listing.
- `ptp-prompt-write` — MODIFIED fresh allocation.
- `review-brainstorm` — MODIFIED the `brainstorm-full` command's allocation.  ADDED the container fallback.

## Impact

- A new epic started by one of these writers now shows a `_00` folder first, and a `_01` story only after planning.

- Until 0083_04 lands, `/ptp:full` and `/ptp:plan-multiple` do not plan from a container id, so the writers recommend `/ptp:plan <container-id>` for now.

## Build state

GREEN
