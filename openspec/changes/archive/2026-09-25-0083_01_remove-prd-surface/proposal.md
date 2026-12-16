# 0083_01_remove-prd-surface

## Why

The `/ptp:prd*` family is not in use.  It still costs routing rows, review-loop branches, spec text and README space.  This slice removes it from ptp completely.

## Context

Part of splitting `epic-container-remove-prd` (epic 0083) into slices 0083_01_remove-prd-surface, 0083_02_epic-container-definition, 0083_03_container-direct-writers, 0083_04_container-planning-orchestrators, 0083_05_container-archive-closing-step, 0083_06_container-status-row-release. This slice depends on none.

## What Changes

- Delete six commands: `prd`, `prd-full`, `review-prd`, `review-prd-full`, `codex-review-prd`, `codex-review-prd-loop`.

- Delete four skills: `ptp-prd`, `ptp-prd-full`, `ptp-review-prd`, `ptp-review-prd-full`.

- Strip every PRD mention from the router, the other skills and their references, `commands/plan.md`, `commands/plan-multiple.md`, three scripts, and the README.
  - `ptp-review-loop` loses its `prd` kind.  Three loop kinds remain.
  - The compactness linter loses its `prd.md` soft budget.
  - The README loses the prd-taskmaster prerequisite, the PRD command rows, the skill names and the routing lines.

- Retire the `prd-authoring`, `prd-location` and `review-prd` specs by hand.  Sweep the remaining PRD wording out of the other main specs by hand.

- Remove the empty leftover folder `openspec/changes/0083_01_epic-container-remove-prd`, if it is empty.

- Out of scope, kept on purpose:
  - the external prd-taskmaster plugin (`prd:*` skills and MCP server);
  - old README changelog rows and `baselines/*.json`;
  - the "PtP — PRD to PR" product tagline in `.claude-plugin/*.json`;
  - anything about the `_00` container.

- Release: no version bump here.  Slice 0083_06 owns the single epic release bump, so the repo `CLAUDE.md` bump rule is met once, at epic level.

## Capabilities

- `change-selector` — REMOVED the two `/ptp:prd` free-text producer requirements.
- `run-at-model` — REMOVED the `prd-full` `model:` override requirement.
- `prd-authoring`, `prd-location`, `review-prd` — retired by hand (see `design.md`).

## Impact

- Users lose `/ptp:prd*`.  No other command changes behavior.

- Existing `prd.md` files and `stages/prd.json` markers in old changes stay on disk.  No reader uses them any more.

## Build state

GREEN
