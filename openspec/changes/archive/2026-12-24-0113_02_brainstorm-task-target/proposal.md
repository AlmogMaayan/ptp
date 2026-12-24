# 0113_02_brainstorm-task-target

## Why

Every brainstorm runs at `opus.high`, even when the task is small and clear.

Choosing the model from the task makes simple brainstorms cheaper and gives risky ones more thought.

## Context

Part of splitting epic 0113 (task-based model selection) into slices 0113_01_prompt-task-target, 0113_02_brainstorm-task-target, 0113_03_plan-task-target, 0113_04_stage-record-run-model, 0113_05_authoring-run-records. This slice depends on 0113_01_prompt-task-target.

## What Changes

- The planning-stage rubric in `commands/effort.md` gains brainstorm inputs and a lowest result of `sonnet.high`.

- `/ptp:brainstorm`, `/ptp:brainstorm-only`, the brainstorm phase of `/ptp:brainstorm-full` and Phase 0 of `/ptp:full` pick their target from the task when no `model:` token and no `models.brainstorm` entry sets it.

- Without such an entry, each `/ptp:brainstorm-decompose` member is scored on its own scope and dependency notes.

- Each command prints the target of every such run and where it came from.

- `ptp-brainstorm-full` takes a second input, `review-target`.  The review run keeps the family default and is never scored.  A `model:` token still sets both runs.

- `/ptp:config` and `README.md` stop showing `opus.high` as the default of `models.brainstorm`.

- Both manifests move to 0.55.0, with a README changelog row.

Not changed: the `/ptp:review-brainstorm*` targets, the decompose run (beat 2), the scout model, the plan commands and the stage records.

## Capabilities

### Modified Capabilities

- `effort-rubric`: brainstorm inputs and floor of the planning-stage rubric.

- `run-at-model`: scored brainstorm runs, unscored review runs, and two targets in brainstorm-full.

- `review-brainstorm`: the `ptp-brainstorm-full` phases use separate targets.

- `brainstorm-decompose`: each member has its own target.

- `ptp-full`: Phase 0 hands over both targets.

- `config`: the default shown for `models.brainstorm`.

- `plugin-docs`: the README row for that key.

## Impact

- Prompt text, specs, docs and behavior fixtures only.  No script or workflow changes.

- A user who sets `models.brainstorm` keeps that target until they remove the key by hand.

- Under `main=codex` target selection does not change.

## Build state

GREEN
