## MODIFIED Requirements

### Requirement: Review-loop iteration cap resolved from layered config

The review/codex loop protocol (the `ptp-review-loop` skill) SHALL resolve its maximum iteration
count (`MAX_ITERATIONS`) from layered ptp config under the key `review.maxIterations`, with the JSON
shape `{ "review": { "maxIterations": <int> } }`. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its precedence — the
identical layers and precedence used to resolve `codex.mode`. The default value SHALL be `5`. A valid value SHALL be a positive
integer (`>= 1`); no upper bound SHALL be enforced. Each layer SHALL be evaluated independently: a
layer whose file is missing, is unparseable JSON, lacks the key, or carries an invalid value (a
non-integer, a non-positive integer, or a wrong type such as a string or boolean) SHALL be ignored,
leaving the value established by the prior valid layer in force. The resolved cap SHALL fall back to
the default `5` only when no layer supplies a valid value. Resolution SHALL NOT throw and SHALL NOT
stop the command over a configuration typo. The cap SHALL be resolved once at the start of a loop run and
held fixed for the duration of that run.

The cap SHALL count full review passes, and the loop SHALL NOT run a review pass past it.  A pass numbered by the resolved cap that reaches its loop-back step SHALL instead run the final-pass fix check, terminating at `DONE` when that check leaves nothing open and otherwise reporting and stopping at the `ITERATION CAP REACHED` terminal state.

#### Scenario: Default cap is 5 when no config is present

- **WHEN** no configuration layer exists, or no layer defines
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

- **WHEN** the last allowed pass fixes confirmed findings and its final-pass fix check leaves a finding open
- **THEN** the loop terminates at `ITERATION CAP REACHED`, reports the open findings, and runs no review pass past the resolved cap

## REMOVED Requirements

### Requirement: The loop distinguishes converging at the cap from capping with findings

**Reason**: The last allowed pass now ends with a fix check, so reaching the cap no longer means the change is too large.  At a low cap it can follow a single pass.

**Migration**: See *The last allowed pass ends with a fix check limited to the fix*.

## ADDED Requirements

### Requirement: The last allowed pass ends with a fix check limited to the fix

On the pass where `iteration` equals the resolved cap, after the fix step and the verify step, the loop SHALL run a final-pass fix check in place of looping back.  Earlier passes SHALL loop exactly as before.  The check SHALL NOT run when that pass confirmed zero in-scope findings, or when the artifact budget check ended the run.

The reviewer that raised the findings SHALL perform the check: in session for `reviewer = ptp`, and as a second `codex exec -s read-only` call for `reviewer = codex`.  The Codex payload SHALL be only the fixed confirmed findings and the fix diff, not the review pass's required set.  The fix diff SHALL be each edit's own before and after text, recorded by the party that made the edit, and SHALL NOT be taken from `git diff`.  A fixed finding with no complete record or no verdict, and every fixed finding of a failed check, SHALL count as unresolved.

The check SHALL return one verdict per fixed finding, `resolved` or `unresolved`, plus any defect inside the fix's own hunks.  Each unresolved verdict and each new defect SHALL pass the loop's filter, carry-over and confirm steps before it counts.  A finding the fix step could not fix, and a failed verify, SHALL count as open.  A `kind = brainstorm` verify is `N/A` and SHALL never count as failed.

The loop SHALL terminate at `DONE` when nothing is open, and at `ITERATION CAP REACHED` with the open items reported otherwise.  A fixed finding left open SHALL lose its fixed-candidate key.  The check SHALL fix nothing, SHALL start no further pass, and SHALL NOT count as a review cycle.  This SHALL hold for the `code`, `artifact` and `brainstorm` kinds and for both reviewers, and each `-full` phase SHALL keep its own cap.

Neither terminal state SHALL be reported as a sign that the change is too large.

#### Scenario: A passed fix check ends in DONE

- **WHEN** the last allowed pass fixes two confirmed findings, its verify passes, and the fix check returns `resolved` for both with no new defect
- **THEN** the run terminates at `DONE` carrying `Fix check passed on the final round (N of N)`, and recommends no split

#### Scenario: A failed fix check ends in ITERATION CAP REACHED

- **WHEN** the fix check returns `unresolved` for one fixed finding and the confirm step confirms it
- **THEN** the run terminates at `ITERATION CAP REACHED` with that finding open, its fixed-candidate key removed, and no statement that the change is too large

#### Scenario: A failed verify keeps the run open

- **WHEN** the fix check resolves every fixed finding but the last pass's verify step failed
- **THEN** the run terminates at `ITERATION CAP REACHED` and lists the failed verify as an open item

#### Scenario: Earlier passes are unchanged

- **WHEN** pass 2 of 5 fixes confirmed findings
- **THEN** no fix check runs and the loop starts review pass 3

#### Scenario: The Codex check carries only the fixes

- **WHEN** the last allowed pass with `reviewer = codex` reaches its loop-back step
- **THEN** the check is a second `codex exec -s read-only` call whose prompt carries only the fixed findings and the fix diff

#### Scenario: A clean final round is not a split signal

- **WHEN** a change's review returns clean on round 5 of 5
- **THEN** the run terminates at `DONE` carrying `Converged on the final round (5 of 5)`, runs no fix check, and recommends no split
