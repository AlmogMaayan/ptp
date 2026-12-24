## Why

Brainstorm and plan runs now save which model and effort wrote each file, but nobody sees it without opening the JSON.  The user wants `/ptp:status` to show it.

## Context

Part of splitting `0113_05_authoring-run-records` into slices `0113_05_01_authoring-run-writers`, `0113_05_02_plan-multiple-run-records`, `0113_05_03_status-authoring-run-notes`. This slice depends on `0113_05_01_authoring-run-writers`.

## What Changes

- The brainstorm row's notes add `brainstorm run: completed`, and the plan row's notes add `plan run: completed`.
- Each note ends with `, ran at <model>/<effort>` when the record holds a usable `dispatch`.
- The brainstorm record is read beside the `brainstorm.md` that the row shows, so a container's brainstorm uses the container's record.
- The plan record is read from the folder the table is rendered from.
- An epic container's single row gains the brainstorm note.  It reads no other new record.
- Version becomes 0.58.2, with one README changelog row.

A missing or malformed record adds nothing.

Not changed: every status cell, the other rows, the nine-row table, the recommendation, and who writes or moves the records.

## Capabilities

### Modified Capabilities

- `status`: the two notes, and the container row's brainstorm note.

## Impact

- Edited: `commands/status.md`, both version manifests and `README.md`.
- Older changes have no such records and render as before.

## Build state

GREEN
