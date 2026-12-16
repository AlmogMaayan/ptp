# 0083_05_container-archive-closing-step

## Why

Slice 0083_02 defines the epic container `XXXX_00_<slug>`, but nothing ever retires it.  Once an epic's stories are archived, its container should leave `openspec/changes/` too.

## Context

Part of splitting `epic-container-remove-prd` (epic 0083) into slices 0083_01_remove-prd-surface, 0083_02_epic-container-definition, 0083_03_container-direct-writers, 0083_04_container-planning-orchestrators, 0083_05_container-archive-closing-step, 0083_06_container-status-row-release. This slice depends on 0083_02_epic-container-definition.

## What Changes

- `/ptp:archive` gains a closing step 8.  It runs once, after the story loop, in the outer session.
  - It checks each epic whose stories the run archived, and each selector-covered epic that has a container and no stories.
  - It moves the container as-is to `openspec/epics_00/<YYYY-MM-DD>-XXXX_00_<slug>`, creating `epics_00/` if missing.
  - It moves only when no active story of that epic remains.  An existing target fails that epic clearly.
  - No spec sync, no `openspec archive` CLI, no `stages/archive.json`, and no edit inside the container.
  - The report gains one line per checked container: its target, or why it stayed.

- `ptp-change-selector` §3 takes 0083_02's archive extension point.
  - `epic:XXXX` and a bare container id count as matched when only a container exists.
  - `epic:all` covers lone-container epics.
  - Story selectors close only the epics they touch.  The empty-selector default never offers a container.

- `ptp-archive-force` runs the same step.  Lone-container epics join its one-time empty/all confirmation.

- `ptp-archive-and-deploy` and `ptp-archive-and-merge-to-master` run it at the end of Phase A, before the convergence gate.  A failed container move never undoes an archived story and never blocks that gate.

- The README's `/ptp:archive` row mentions the container move.

- Out of scope: the container writers (0083_03, 0083_04), the status row (0083_06), and the vendored upstream `openspec-archive-change` skill.  A re-cut never runs this step, per 0083_04.

- Release: no version bump here.  Slice 0083_06 owns the single epic release bump.

## Capabilities

- `change-selector` — ADDED the archive family's container resolution.
- `archive-and-deploy` — ADDED the closing step.  MODIFIED the rewrite-nothing requirement to allow the container move.
- `archive-and-merge-to-master` — ADDED the Phase A closing step.  MODIFIED the convergence requirement so a blocker ends the story loop, not the whole command.

## Impact

- `openspec/epics_00/` appears in a workspace after its first closed epic.

- `openspec/` is gitignored in this repository, so moved containers are untracked.

## Build state

GREEN
