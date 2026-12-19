## Why

A review loop now runs up to 5 full passes by default, and each pass costs a full review.

Slice `0107_01_review-loop-fix-check` lets the last pass end in `DONE` after a check limited to the fix, so one pass is enough by default.

## What Changes

- The built-in default of `review.maxIterations` becomes `1`.  The key keeps its domain (a positive integer, no upper bound) and its forgiving layered reader.
- Every restated default moves from 5 to 1: `skills/ptp-review-loop/SKILL.md` (the resolution block, the `MAX_ITERATIONS` row and the cap hard rule), `skills/ptp-config/SKILL.md` (the registry entry, the unset-value example and the integer-kind example), `skills/ptp-review-brainstorm-full/SKILL.md`, `commands/review-full.md`, `commands/review-plan-full.md`, and the `README.md` config example and key table.
- The backlog `count:` default and the resolver test argument in `scripts/ptp-resolve-workspace.js` stay at 5.
- The plugin version goes up one minor, with a README changelog row.

## Capabilities

### Modified Capabilities

- `review-loop`: the cap requirement is replaced by one with number-free titles that defaults to `1` and carries slice 1's fix-check ending; the artifact-review rubric requirement names the new default.
- `run-at-model`: the review-family requirement points at the cap's owner instead of restating 5.
- `config`: the `review.maxIterations` editor requirement is replaced by one with number-free titles that presents `1` as the unset default.

## Impact

- Edited: the six files above, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`.
- A user config that sets `review.maxIterations` still wins over the default.  The user's global file sets 5 (`C:\Users\maaya\.claude\ptp\config.json:8`).  No task edits it, because it is outside the repo.

## Success criteria

- After installing the release that carries slice 1, the user sets `review.maxIterations` to `1` in the global config with `/ptp:config`, so the new default takes effect for them.

## Context

Part of splitting `0107_00_orchestration-token-time-efficiency` into slices `0107_01_review-loop-fix-check`, `0107_02_review-max-iterations-default-1`, `0107_03_openspec-version-check`. This slice depends on `0107_01_review-loop-fix-check`.

## Build state

GREEN
