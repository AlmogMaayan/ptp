## Why

Every planning run that the user has not pinned uses `opus.high`, even for a small change whose decisions are already made.  Choosing the model from the task makes simple plans cheaper and gives risky ones more thought.

## Context

Part of splitting `0113_03_plan-task-target` into slices `0113_03_01_plan-model-pin`, `0113_03_02_plan-score-target`. This slice depends on `0113_01_prompt-task-target`, `0113_02_brainstorm-task-target`, `0113_03_01_plan-model-pin`.

## What Changes

- Without a valid `models.plan` entry, steps 2-6 of `/ptp:plan` and each per-slice member of `/ptp:plan-multiple` run at the planning-stage score.  The score is between `sonnet.high` and `opus.xhigh`, and never `haiku` or `fable`.
- The planning-stage rubric gains a `plan` row.  It scores the `brainstorm.md` the run plans from, else the slice's scope and dependency notes, else the brainstorm score's inputs.
- `/ptp:plan` scores before the branch guard.  `/ptp:plan-multiple` scores each member on its own, after the decompose run returns.
- `/ptp:config` and `README.md` show `scored per task` as the default of `models.plan`.
- The plugin version becomes `0.56.1`.

The decompose run, plan reviews, apply and every Codex planning run keep their targets.

## Capabilities

### Modified Capabilities

- `run-at-model`: planning runs become scored runs, with a fixed place in the flow.
- `effort-rubric`: the plan stage of the planning-stage rubric.
- `config`: the default shown for `models.plan`.

## Impact

- Files: `commands/effort.md`, `commands/plan.md`, `commands/plan-multiple.md`, two skills, one reference, one behavior-test file, both `.claude-plugin/` manifests and `README.md`.
- `/ptp:full`, `/ptp:full-plan` and backlog runs plan through `/ptp:plan-multiple`, so they get scored members with no new input.
- A user who wants the old behavior sets `models.plan` to `opus.high`.

## Build state

GREEN
