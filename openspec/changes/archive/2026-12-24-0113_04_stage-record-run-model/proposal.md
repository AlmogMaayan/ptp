## Why

Stage records say how a step ended, but not which model and effort ran it.  The user wants that kept in the stage files, so a past result can be judged by what produced it.

## What Changes

- Each main-run prompt of `ptp-run-at-model` names the model as well as the effort, for a Claude main run and for a Codex one.
- The apply prompt of the full-apply workflow names its model.  Its review prompt already does.
- Stage records gain the optional field `dispatch`.
  - `stages/apply.json` and `stages/archive.json` hold `{"model": …, "effort": …}`.
  - `stages/brainstorm.json`, `stages/plan.json` and `stages/code.json` hold one such entry per reviewer that ran, keyed `ptp` or `codex`.
  - `/ptp:review-fix` writes one entry under the key `fix`.
- A run copies the values it was given.  It never reports its model from its own knowledge, and it leaves the field out when it was given none.
- A Codex run records its Codex values, with `codex-default` for a value ptp left unset.
- `/ptp:status` shows the values as notes.
- Version becomes 0.57.0, with one README changelog row.

Old records stay valid, and nothing decides on the new field.  Not changed: the record kinds, `stages/opus-recut.json`, the code-review skip rule, the fingerprint, and the rule that a code fix writes no stage file.

## Capabilities

### Modified Capabilities

- `stage-records`: adds the `dispatch` field, its two shapes and the copy rule.
- `run-at-model`: the main-run prompt names its model and effort.
- `full-apply-review-target`: the apply prompt names its model.
- `status`: the notes show the recorded values.
- `review-loop`: the list of marker fields that status reads now includes `dispatch`.

## Impact

- One new file: `skills/ptp-run-at-model/references/dispatch-record.md`.
- Edited: `ptp-run-at-model`, `workflows/ptp-full-apply.js`, both workflow agents, the review, apply, archive and status surfaces, `scripts/ptp-apply-role-tests.js`, both version files and `README.md`.

## Context

Part of splitting epic 0113 (task-based model selection) into slices 0113_01_prompt-task-target, 0113_02_brainstorm-task-target, 0113_03_plan-task-target, 0113_04_stage-record-run-model, 0113_05_authoring-run-records. This slice depends on 0113_01_prompt-task-target.

## Build state

GREEN
