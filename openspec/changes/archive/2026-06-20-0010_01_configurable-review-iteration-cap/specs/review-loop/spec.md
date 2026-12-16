# review-loop — spec delta for `0010_01_configurable-review-iteration-cap`

## ADDED Requirements

### Requirement: Review-loop iteration cap resolved from layered config

The review/codex loop protocol (the `ptp-review-loop` skill) SHALL resolve its maximum iteration
count (`MAX_ITERATIONS`) from layered ptp config under the key `review.maxIterations`, with the JSON
shape `{ "review": { "maxIterations": <int> } }`. Resolution SHALL read the global config
(`~/.claude/ptp/config.json`) and then the project config (`<repo>/.claude/ptp/config.json`), with
the project value overriding the global value key-by-key — the identical two files and precedence
used to resolve `codex.mode`. The default value SHALL be `5`. A valid value SHALL be a positive
integer (`>= 1`); no upper bound SHALL be enforced. Each layer SHALL be evaluated independently: a
layer whose file is missing, is unparseable JSON, lacks the key, or carries an invalid value (a
non-integer, a non-positive integer, or a wrong type such as a string or boolean) SHALL be ignored,
leaving the value established by the prior valid layer in force. The resolved cap SHALL fall back to
the default `5` only when no layer supplies a valid value. Resolution SHALL NOT throw and SHALL NOT
stop the command over a configuration typo. The cap SHALL be resolved once at the start of a loop run and
held fixed for the duration of that run. When the resolved cap is reached the loop's behavior SHALL
be unchanged: it SHALL report and stop at the `ITERATION CAP REACHED` terminal state and SHALL NOT
silently increment past the cap.

#### Scenario: Default cap is 5 when no config is present

- **WHEN** neither the global nor the project config file exists, or neither defines
  `review.maxIterations`
- **THEN** the resolved iteration cap is `5`, preserving today's behavior, and the loop proceeds
  without stopping

#### Scenario: Project value overrides global

- **WHEN** the global config sets `review.maxIterations` to `3` and the project config sets it to `8`
- **THEN** the resolved iteration cap is `8`

#### Scenario: Valid positive integer is honored

- **WHEN** the resolved `review.maxIterations` is a positive integer such as `10`
- **THEN** the loop uses `10` as its iteration cap and stops at `ITERATION CAP REACHED` only after
  `10` iterations

#### Scenario: No valid value anywhere defaults to 5

- **WHEN** no layer supplies a valid `review.maxIterations` — for example every config file is absent,
  is unparseable JSON, omits the key, or carries an invalid value (such as `"5"`, `5.5`, `0`, `-1`,
  or `true`)
- **THEN** the resolved iteration cap is `5` and the command proceeds without stopping, mirroring the
  forgiving-reader posture used for `codex.mode`

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `review.maxIterations` to `3` and the project config is
  unparseable, omits the key, or carries an invalid value (such as `"5"`, `5.5`, `0`, `-1`, or `true`)
- **THEN** the invalid project layer is ignored, the resolved iteration cap is `3`, and the command
  proceeds without stopping

#### Scenario: Reaching the cap reports and stops

- **WHEN** the loop runs the resolved number of iterations without converging to zero confirmed
  findings
- **THEN** it terminates at `ITERATION CAP REACHED`, reports the open findings, and does not silently
  increment past the resolved cap
