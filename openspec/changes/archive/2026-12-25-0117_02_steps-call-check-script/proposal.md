# 0117_02_steps-call-check-script

## Why

The planning and artifact-review steps validate a change, lint it and count its words in separate calls.  One `scripts/ptp-check.js` call can give all three results.

## What Changes

- `/ptp:plan` writes `effort.md` first and then makes one check call for validation, lint and sizes.  It checks again after it trims a keyed overrun.

- `/ptp:review-plan`, `/ptp:codex-review-plan` and `/ptp:review-plan-full` make one check call before the model review.  Codex still runs nothing, because the caller puts the whole output into the prompt.

- The review loop takes the result of its verify step and the artifact sizes from one call.  A brainstorm review, and the measurement after a size trim, use the sizes-only mode.

- When the output has no validation result, the caller validates directly.  A missing lint stays a note.  When a size is missing, the review loop counts the words itself.

- Every call passes the workspace root as `--workspace` and changes no directory.

- The version goes from 0.63.0 to 0.64.0, with a README changelog row.

Not changed: how `scripts/ptp-check.js` works, both size breach rules, and the steps that only validate.  Those are apply, code review, `review-fix`, narrow recheck, status, archive and backlog.

## Capabilities

### Modified Capabilities

- `compactness-linter`: the callers reach the linter through the check script.

- `compact-writers`: the plan step runs validation and lint in one call, and only a keyed overrun that the linter reports binds it.

- `review-loop`: where the sizes come from, and the order of an artifact review pass.

- `prompt-compaction`: the artifact payload for Codex holds the whole check output.

## Impact

- Commands: `commands/plan.md`, `commands/review-plan.md`, `commands/codex-review-plan.md`, `commands/review-plan-full.md`.

- Skills: `skills/ptp-review-loop/` (`SKILL.md`, two reference files and `behavior-tests.md`) and `skills/ptp-run-at-model/references/` (`authoring-run-records.md` and `scout-prestep.md`).

- Tests and release: `scripts/ptp-apply-role-tests.js`, both version files and `README.md`.

## Context

Part of splitting `0117_00_one-check-command` into slices `0117_01_check-script`, `0117_02_steps-call-check-script`. This slice depends on `0117_01_check-script`.

## Build state

GREEN
