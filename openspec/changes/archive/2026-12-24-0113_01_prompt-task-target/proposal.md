## Why

The prompt commands restate every request at `opus.high`, whatever the request is.  A small, clear request does not need that, and the user cannot see which model ran.

## What Changes

- `commands/effort.md` gains a *Planning-stage rubric*.  It scores a request by subject risk, reach and how much is undecided.
- `family-default-target.md` gains a *Scored target* section.  It lists the scored runs and says the score replaces only the built-in `opus.high`.
- The restatement runs of `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`, `/ptp:prompt-full` and `/ptp:prompt-fix-full` use the score.  The result is between `sonnet.medium` and `opus.xhigh`.
- These commands print one line per main run with the model, the effort and where they came from.
- The review run of the two `-full` commands gets its own target, which stays at the family default.  A `model:` token still sets both runs.
- `/ptp:config` and the README show `scored per task` as the `models.prompt` default.
- The plugin version becomes `0.54.0`.

`/ptp:learn`, the `/ptp:prompt-write*` commands, every review run and every Codex main run keep their targets.

## Capabilities

### Modified Capabilities

- `effort-rubric`: adds the planning-stage rubric and its prompt stage.
- `run-at-model`: adds the scored target and the printed line, and amends the family, judgment and prompt-token rules.
- `config`: the shown default of an entry whose family has scored runs.
- `ptp-prompt-draft`, `ptp-prompt-new`: the restatement run uses the scored target.
- `ptp-prompt-full`: two targets, one per run.

## Impact

- Files: `commands/effort.md`, five skills under `skills/`, both `.claude-plugin/` manifests and `README.md`.
- A user whose config sets `models.prompt` keeps that fixed target until they remove the key.
- Later slices reuse the names *Planning-stage rubric*, *Scored target* and `codex-default`.

## Context

Part of splitting epic 0113 (task-based model selection) into slices 0113_01_prompt-task-target, 0113_02_brainstorm-task-target, 0113_03_plan-task-target, 0113_04_stage-record-run-model, 0113_05_authoring-run-records. This slice depends on nothing.

## Build state

GREEN
