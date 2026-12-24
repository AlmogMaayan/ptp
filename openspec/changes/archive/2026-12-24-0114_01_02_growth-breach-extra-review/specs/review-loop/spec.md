## ADDED Requirements

### Requirement: The extra review ends the run

The extra review SHALL be one more full iteration, exempt from the iteration cap, and always the last pass of its loop run.  It SHALL end at `DONE` when it confirms no in-scope finding, or when its fixes cause no size breach and the final-pass fix check leaves nothing open.  Every other result SHALL end at `ARTIFACT BUDGET EXCEEDED`, never at `ITERATION CAP REACHED`.

#### Scenario: A clean extra review converges

- **WHEN** the cap is 5, pass 3 starts the extra review, and that review confirms no in-scope finding
- **THEN** the run ends at `DONE` after pass 4, carrying `Converged on the extra review` in place of any final-round line

#### Scenario: The extra review's own fixes are checked

- **WHEN** the extra review fixes one finding, no artifact breaches, and the fix check reads the fix diff and leaves nothing open
- **THEN** the run ends at `DONE` carrying `Converged on the extra review`

#### Scenario: An open item halts the run, whatever the pass number

- **WHEN** the extra review runs as pass 5 of 5, and its fix check leaves a finding or a failed verify open
- **THEN** the run ends at `ARTIFACT BUDGET EXCEEDED`, and the report names the extra review and its open items as the reason
- **AND** it recommends a split and starts none

#### Scenario: A second breach halts at once

- **WHEN** the extra review's fixes breach either size condition
- **THEN** the run ends at `ARTIFACT BUDGET EXCEEDED` with no fix check and no second extra review

#### Scenario: A failed review call is not a pass

- **WHEN** pass 3 starts the extra review and its review call fails
- **THEN** the run ends at `ARTIFACT BUDGET EXCEEDED`, lists `review failed: <result>` in `openFindings`, and reports 3 iterations and 3 cycles

## MODIFIED Requirements

### Requirement: The loop measures artifact size each round and halts on a budget breach

For `kind ∈ {artifact, brainstorm}` the loop SHALL, after each fix pass, record the word count of
each artifact that kind owns — the spec deltas counted as their sum, words counted as the
`compact-artifact-contract` capability defines them — as one per-iteration entry of in-conversation
state. Round count and finding count SHALL NOT be relied on as size instruments, neither being able to
observe a growing document.

Two conditions SHALL count as a breach:

1. an artifact is over its **keyed** budget; or
2. an artifact is strictly larger than in each of the previous two entries (three consecutive growing
   rounds).

Condition 1, or any breach on the extra review, SHALL halt the loop.  Otherwise condition 2 SHALL start that review.

The halt SHALL be the distinct terminal state **`ARTIFACT BUDGET EXCEEDED`**, whose recommendation
SHALL be a **split** rather than a longer review. `kind = code` SHALL measure nothing and SHALL never
reach this terminal state.

The marker written at this terminal state SHALL record `terminalState: "cap-reached"`, the marker's
two-value domain being unchanged; the report SHALL name the state, and so SHALL the
terminal outcome returned to an orchestrator, which SHALL carry `terminalState = budget-exceeded`.

#### Scenario: An over-budget artifact halts the loop

- **WHEN** a fix round leaves `design.md` at 842 words against a resolved budget of 800
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED` recommending a split, and does not run a
  further iteration

#### Scenario: Three growing rounds halt the loop

- **WHEN** an artifact's recorded word counts rise across three consecutive rounds while staying under
  its budget, and rise again on the extra review
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED`

#### Scenario: A code review never reaches the state

- **WHEN** a `kind = code` loop runs to its cap
- **THEN** it records no artifact sizes and terminates at `ITERATION CAP REACHED`, never at
  `ARTIFACT BUDGET EXCEEDED`

#### Scenario: Growth alone starts the extra review

- **WHEN** passes 1 to 3 leave `design.md` at 500, 520 and 540 words, and every artifact is within its budget
- **THEN** the loop starts the extra review as pass 4, and pass 3 runs no final-pass fix check

#### Scenario: Growth beside an over-budget artifact halts directly

- **WHEN** `design.md` grew for three rounds within its budget and `tasks.md` is over its budget
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED` and runs no extra review

### Requirement: The last allowed pass ends with a fix check limited to the fix

On the pass numbered by the resolved cap, and on the extra review, after the fix and verify steps, the loop SHALL run a final-pass fix check in place of looping back.  Other passes SHALL loop as before.  The check SHALL NOT run when that pass confirmed zero in-scope findings, or its size check found a breach.

The reviewer that raised the findings SHALL perform the check: in session for `reviewer = ptp`, and as a second `codex exec -s read-only` call for `reviewer = codex`.  The Codex payload SHALL be only the fixed confirmed findings and the fix diff, not the review pass's required set.  The fix diff SHALL be each edit's own before and after text, recorded by the party that made the edit, and SHALL NOT be taken from `git diff`.  A fixed finding with no complete record or no verdict, and every fixed finding of a failed check, SHALL count as unresolved.

The check SHALL return one verdict per fixed finding, `resolved` or `unresolved`, plus any defect inside the fix's own hunks.  Each unresolved verdict and each new defect SHALL pass the loop's filter, carry-over and confirm steps before it counts.  A finding the fix step could not fix, and a failed verify, SHALL count as open.  A `kind = brainstorm` verify is `N/A` and SHALL never count as failed.

With nothing open the loop SHALL end at `DONE`.  Otherwise it SHALL report the open items at `ITERATION CAP REACHED`, or at `ARTIFACT BUDGET EXCEEDED` after the extra review.  A fixed finding left open SHALL lose its fixed-candidate key.  The check SHALL fix nothing, start no further pass and count as no review cycle.  Every kind and reviewer SHALL use it.  Each `-full` phase SHALL keep its own cap.

Only `ARTIFACT BUDGET EXCEEDED` SHALL be reported as a sign that the change is too large.

#### Scenario: A passed fix check ends in DONE

- **WHEN** a regular last allowed pass fixes two confirmed findings, its verify passes, and the fix check returns `resolved` for both with no new defect
- **THEN** the run terminates at `DONE` carrying `Fix check passed on the final round (N of N)`, and recommends no split

#### Scenario: A failed fix check ends in ITERATION CAP REACHED

- **WHEN** a regular pass's fix check returns `unresolved` for one fixed finding and the confirm step confirms it
- **THEN** the run terminates at `ITERATION CAP REACHED` with that finding open, its fixed-candidate key removed, and no statement that the change is too large

#### Scenario: A failed verify keeps the run open

- **WHEN** a regular pass's fix check resolves every fixed finding but its verify step failed
- **THEN** the run terminates at `ITERATION CAP REACHED` and lists the failed verify as an open item

#### Scenario: Earlier passes are unchanged

- **WHEN** pass 2 of 5 fixes confirmed findings
- **THEN** no fix check runs and the loop starts review pass 3

#### Scenario: The Codex check carries only the fixes

- **WHEN** the last allowed pass with `reviewer = codex` reaches its loop-back step
- **THEN** the check is a second `codex exec -s read-only` call whose prompt carries only the fixed findings and the fix diff

#### Scenario: A clean final round is not a split signal

- **WHEN** a regular pass returns clean on round 5 of 5
- **THEN** the run terminates at `DONE` carrying `Converged on the final round (5 of 5)`, runs no fix check, and recommends no split

### Requirement: Review-loop iteration cap is resolved from layered config over a built-in default

The review/codex loop protocol (the `ptp-review-loop` skill) SHALL resolve its maximum iteration
count (`MAX_ITERATIONS`) from layered ptp config under the key `review.maxIterations`, with the JSON
shape `{ "review": { "maxIterations": <int> } }`. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its precedence — the
identical layers and precedence used to resolve `codex.mode`. The default value SHALL be `1`. A valid value SHALL be a positive
integer (`>= 1`); no upper bound SHALL be enforced. Each layer SHALL be evaluated independently: a
layer whose file is missing, is unparseable JSON, lacks the key, or carries an invalid value (a
non-integer, a non-positive integer, or a wrong type such as a string or boolean) SHALL be ignored,
leaving the value established by the prior valid layer in force. The resolved cap SHALL fall back to
the default `1` only when no layer supplies a valid value. Resolution SHALL NOT throw and SHALL NOT
stop the command over a configuration typo. The cap SHALL be resolved once at the start of a loop run and
held fixed for the duration of that run.

The cap SHALL count full review passes, and only the extra review SHALL run past it.  Any other pass numbered by the resolved cap that reaches its loop-back step SHALL run the final-pass fix check, terminating at `DONE` when that check leaves nothing open and otherwise reporting and stopping at the `ITERATION CAP REACHED` terminal state.

#### Scenario: The built-in default applies when no config is present

- **WHEN** no configuration layer exists, or no layer defines
  `review.maxIterations`
- **THEN** the resolved iteration cap is `1`, and the loop proceeds
  without stopping

#### Scenario: Project value overrides global

- **WHEN** the global config sets `review.maxIterations` to `3` and the project config sets it to `8`
- **THEN** the resolved iteration cap is `8`

#### Scenario: Valid positive integer is honored

- **WHEN** the resolved `review.maxIterations` is a positive integer such as `10`
- **THEN** the loop uses `10` as its iteration cap and stops at `ITERATION CAP REACHED` only after
  `10` iterations

#### Scenario: No valid value anywhere falls back to the built-in default

- **WHEN** no layer supplies a valid `review.maxIterations` — for example every config file is absent,
  is unparseable JSON, omits the key, or carries an invalid value (such as `"5"`, `5.5`, `0`, `-1`,
  or `true`)
- **THEN** the resolved iteration cap is `1` and the command proceeds without stopping, mirroring the
  forgiving-reader posture used for `codex.mode`

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `review.maxIterations` to `3` and the project config is
  unparseable, omits the key, or carries an invalid value (such as `"5"`, `5.5`, `0`, `-1`, or `true`)
- **THEN** the invalid project layer is ignored, the resolved iteration cap is `3`, and the command
  proceeds without stopping

#### Scenario: Reaching the cap reports and stops

- **WHEN** a regular last allowed pass fixes confirmed findings and its final-pass fix check leaves a finding open
- **THEN** the loop terminates at `ITERATION CAP REACHED`, reports the open findings, and runs no review pass past the resolved cap

#### Scenario: The extra review runs when the cap is used up

- **WHEN** the resolved cap is `3` and pass 3 breaches the size check by growth alone
- **THEN** a completed extra review is pass 4, the resolved cap stays `3`, and the run reports 4 iterations
