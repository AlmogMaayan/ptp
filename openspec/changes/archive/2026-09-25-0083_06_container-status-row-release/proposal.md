# 0083_06_container-status-row-release

## Why

After slices 0083_02 to 0083_05, `/ptp:status` still hides an epic container, and nothing documents the container or ships the epic.  This slice gives the container a status row, documents it in the README, and cuts the epic's single release.

## Context

Part of splitting `epic-container-remove-prd` (epic 0083) into slices 0083_01_remove-prd-surface, 0083_02_epic-container-definition, 0083_03_container-direct-writers, 0083_04_container-planning-orchestrators, 0083_05_container-archive-closing-step, 0083_06_container-status-row-release. This slice depends on 0083_01_remove-prd-surface, 0083_02_epic-container-definition.

Apply it last, after 0083_01 to 0083_05, because its changelog row describes all of them.

## What Changes

- `/ptp:status` lists epic containers.
  - Bare `/ptp:status`, `epic:all` and `epic:XXXX` include each covered epic's container, first in its epic.
  - `epic:XXXX` over a lone container renders it instead of stopping.
  - Story selectors never list a container.  An exact container id always resolves.

- A container renders as one "container, not plannable" row.
  - The row lists the epic-level files present and notes a well-formed `stages/brainstorm.json`.
  - No validate, no task tally, no stage-record rows, no recommendation, no archive-readiness verdict.
  - An explicit container id that has moved is read from `openspec/epics_00/`.

- A story's analysis and brainstorm rows fall back to the container's file.

- `ptp-change-selector` §3 takes 0083_02's status extension point.

- README: a new "Epic container" subsection, and the `/ptp:status` row mentions container rows.

- Release: 0.18.0 becomes 0.19.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.  One README changelog row covers the PRD removal and the `_00` container.  The "PtP — PRD to PR" tagline stays.

- Out of scope: every other behavior.

## Capabilities

- `status` — ADDED the container row.  MODIFIED the derivation (story fallback), table, recommendation, missing-artifact, selector and read-only requirements.
- `change-selector` — ADDED status container resolution.

## Impact

- Bare `/ptp:status` shows one more row per epic that has a container.

## Build state

GREEN
