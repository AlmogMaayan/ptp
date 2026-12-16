# 0097_01_plan-multiple-folderless-recut

## Why

A story planned from an epic container's brainstorm leaves no folder when its plan returns `NEEDS SPLIT`.  `/ptp:plan` still recommends `/ptp:plan-multiple <story-id>`, but that id names no folder, so it is read as a fresh request and gets a new epic instead of a re-cut.

## Context

Part of splitting `ptp:full auto re-cuts a NEEDS SPLIT slice instead of stopping` into slices `0097_01_plan-multiple-folderless-recut`, `0097_02_full-auto-recut-needs-split`. This slice depends on no other slice.

## What Changes

- `commands/plan-multiple.md` adds a folderless re-cut reading to its input interpretation.  A full story id (story path not `00`) that names no active folder and no archived change selects re-cut mode when its epic has an active container `XXXX_00_*`.  With no active container it stays a fresh request.

- The three-mode table's re-cut row names the folderless case.  Step 1 reads the container's `prompt.md`, `brainstorm.md` and `analysis.md` in place, and the "implementation already started" check passes because there is no `tasks.md` or `proposal.md`.

- Step 4 and the hard rules say a folderless re-cut moves and deletes nothing.  The member prompt names the container as read-only context.  The step-6 report names the parent as folderless, with nothing moved.

- Children are still named per `ptp-change-selector` §4b, no epic is allocated, and the container is never written (§4c).

- `README.md` notes the folderless re-cut under the epic container section.  Release 0.29.0 bumps the plugin and marketplace versions and adds a changelog row.

## Capabilities

### Modified Capabilities

- `plan-multiple`: the re-cut requirement gains the folderless story id reading and its scenarios.

## Impact

- The `/ptp:plan-multiple <story-id>` command that `/ptp:plan` recommends after a container-planned `NEEDS SPLIT` now re-cuts that story into its children.

- Container mode, fresh decomposition and folder-backed re-cuts are unchanged.  `ptp-full`, `/ptp:full-plan`, `ptp-backlog-run` and `ptp-writing-plans` are not touched here.

## Build state

GREEN
