## Why

Planning always runs at `opus.high`.  It is the only authoring stage whose model the user cannot pin in the config.

## Context

Part of splitting `0113_03_plan-task-target` into slices `0113_03_01_plan-model-pin`, `0113_03_02_plan-score-target`. This slice depends on `0113_01_prompt-task-target`, `0113_02_brainstorm-task-target`.

## What Changes

- New config key `models.plan`, which `/ptp:config` can set.  It is not a command family and has no `codex.*` twin.
- `/ptp:plan` steps 2-6 and each per-slice member of `/ptp:plan-multiple` run at a valid `models.plan`, else at the built-in `opus.high`.
- `/ptp:plan` and `/ptp:plan-multiple` print the target and its source before each main run.
- The family rule, the `ptp-run-at-model` target table and `ptp-full` name the plan target.
- The plugin version becomes `0.56.0`.

The decompose run, plan reviews, apply and every Codex planning run keep their targets.  No `model:` token is added.

## Capabilities

### Modified Capabilities

- `run-at-model`: adds the plan target and its Codex rule, and amends the plan-command and family requirements.
- `plan-multiple`: members run at the plan target.
- `config`: adds `models.plan` as registry entry 36.

## Impact

- Files: `commands/plan.md`, `commands/plan-multiple.md`, three skills, one reference, one behavior-test file, both `.claude-plugin/` manifests and `README.md`.
- `/ptp:full`, `/ptp:full-plan` and backlog runs plan through `/ptp:plan-multiple`, so the pin reaches them with no new input.
- Without `models.plan`, planning runs at the same model as before.

## Build state

GREEN
