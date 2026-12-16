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
held fixed for the duration of that run. When the resolved cap is reached the loop's behavior SHALL
be unchanged: it SHALL report and stop at the `ITERATION CAP REACHED` terminal state and SHALL NOT
silently increment past the cap.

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

- **WHEN** the loop runs the resolved number of iterations without converging to zero confirmed
  findings
- **THEN** it terminates at `ITERATION CAP REACHED`, reports the open findings, and does not silently
  increment past the resolved cap

### Requirement: Review-loop convergence threshold resolved from review.minSeverity

The review/codex loop protocol (the `ptp-review-loop` skill) SHALL resolve a minimum severity
threshold (`MIN_SEVERITY`) from layered ptp config under the key `review.minSeverity`, with the JSON
shape `{ "review": { "minSeverity": "<enum>" } }`. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its precedence — the
identical layers and precedence already used to resolve `review.maxIterations`. The valid domain SHALL be the four values `low`, `medium`,
`high`, and `critical`, matched case-insensitively on read and canonicalized to lowercase. The default
value SHALL be `low`. Each layer SHALL be evaluated independently: a layer whose file is missing, is
unparseable JSON, lacks the key, or carries an invalid value (a non-string such as `2`, `true`, or an
object; or an out-of-domain string such as `"none"`, `"all"`, or `""`) SHALL be ignored, leaving the
value established by the prior valid layer in force. The resolved threshold SHALL fall back to the
default `low` only when no layer supplies a valid value. Resolution SHALL NOT throw and SHALL NOT stop
the command over a configuration typo. The threshold SHALL be resolved once at the start of a loop run
and held fixed for the duration of that run.

Severity SHALL be ordered `Low < Medium < High < Critical`. A finding SHALL be **in scope** when its
severity ranks at or above the resolved `MIN_SEVERITY`, and **below threshold** otherwise; a
`MIN_SEVERITY` of `low` therefore admits every finding, preserving the loop's pre-existing behavior
exactly. A finding whose severity is absent or is not one of the four recognized labels SHALL be
treated as **in scope** (fail-safe), so an unlabeled finding is never silently excluded.

The loop's existing per-iteration filter step SHALL apply the severity partition **after** the
existing manual-check / tests-required drop, so that a filtered suggestion is not additionally
reported as below threshold. Below-threshold findings SHALL NOT be confirmed, SHALL NOT be edited by
the fix pass, SHALL NOT be appended to `rejected_findings`, and SHALL NOT count toward the loop's
convergence check — which SHALL be stated in terms of zero CONFIRMED **in-scope** findings. The
existing lettering of the per-iteration steps SHALL be preserved so that in-skill cross-references to
a step by letter continue to name the same step.

Below-threshold findings SHALL NEVER be silently dropped. The loop SHALL surface them on three
surfaces: (1) a loop-start line naming the effective `MIN_SEVERITY`, rendered on every run including
runs at the default `low`; (2) a below-threshold **count** in each `per_iteration_summary` entry and
in the terminal per-iteration table; and (3) a `Below threshold — not blocking convergence` section in
BOTH terminal reports, sourced from the last completed review pass, listing each such finding with its
severity label and an explicit `unconfirmed` marker, rendering the literal word `None` when the bucket
is empty, and placed before the `DONE` next-command recommendation so convergence is not misread as
"the reviewer found nothing".

The iteration cap, the rejection carry-over mechanism, the stable-key schema, the manual-check /
tests-required filter, the per-kind dispatch, the fix-pass rules, and the verification step SHALL
otherwise be unchanged.

#### Scenario: Default threshold is low and preserves existing behavior

- **WHEN** no configuration layer exists, or no layer defines
  `review.minSeverity`
- **THEN** the resolved threshold is `low`, every finding is in scope, the below-threshold bucket is
  empty, the terminal `Below threshold` section renders `None`, and the loop's convergence behavior is
  indistinguishable from its behavior before this change

#### Scenario: Threshold excludes lower-severity findings from convergence

- **WHEN** the resolved `review.minSeverity` is `high` and a review pass returns one High finding, one
  Medium finding, and one Low finding
- **THEN** only the High finding is confirmed, fixed, and counted toward convergence, and the Medium
  and Low findings are reported as below threshold without being confirmed or edited

#### Scenario: Below-threshold-only review converges immediately without fixing anything

- **WHEN** the resolved `review.minSeverity` is `critical` and the first review pass returns only High
  and Medium findings
- **THEN** the loop reaches `DONE` on iteration 1 having applied no fixes, and its terminal report
  lists every High and Medium finding under `Below threshold — not blocking convergence` — each marked
  `unconfirmed` — before the next-command recommendation

#### Scenario: Project value overrides global

- **WHEN** the global config sets `review.minSeverity` to `medium` and the project config sets it to
  `critical`
- **THEN** the resolved threshold is `critical`

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `review.minSeverity` to `high` and the project config is
  unparseable, omits the key, or carries an invalid value (such as `"none"`, `2`, `true`, or `""`)
- **THEN** the invalid project layer is ignored, the resolved threshold is `high`, and the command
  proceeds without stopping, mirroring the forgiving-reader posture used for `review.maxIterations`

#### Scenario: Value is matched case-insensitively

- **WHEN** a config layer sets `review.minSeverity` to `"High"` or `"HIGH"`
- **THEN** the resolved threshold is `high` and the lowercase canonical form is what the loop reports
  and records

#### Scenario: Unlabeled severity is treated as in scope

- **WHEN** the resolved `review.minSeverity` is `critical` and a review pass returns a finding with no
  severity label or with an unrecognized label such as `Blocker`
- **THEN** that finding is treated as in scope — confirmed, fixed if CONFIRMED, and counted toward
  convergence — rather than being classified below threshold

#### Scenario: Below-threshold findings do not enter the rejection set

- **WHEN** a finding is classified below threshold
- **THEN** it is not appended to `rejected_findings`, is not assigned a stable key for carry-over
  deduplication, and is re-derived from each subsequent iteration's fresh review pass

#### Scenario: Threshold is resolved once per run

- **WHEN** a loop run is in progress and a config file's `review.minSeverity` is edited mid-run
- **THEN** the run continues using the threshold resolved at its start, with no mid-loop re-read

#### Scenario: Loop-command prose describes a configurable threshold

- **WHEN** a reader consults `/ptp:review-loop`, `/ptp:codex-review-loop`, `/ptp:review-plan-loop`,
  `/ptp:codex-review-plan-loop`, `/ptp:codex-review-prd-loop`, the `ptp-review-loop` skill
  description, `skills/ptp/SKILL.md`, or `README.md`
- **THEN** none of them describes the loop as resolving findings "at all severities"; each instead
  names the configured `review.minSeverity` floor and its `low` default (= every severity)

#### Scenario: Orchestrator prose defers the threshold rule to the loop

- **WHEN** a reader consults a `-full` review orchestrator — `commands/review-full.md`,
  `commands/review-plan-full.md`, `commands/review-brainstorm-full.md`,
  `commands/review-prd-full.md`, `skills/ptp-review-brainstorm-full/SKILL.md`, or
  `skills/ptp-review-prd-full/SKILL.md`
- **THEN** each describes a phase as converging on findings **at or above** the configured threshold,
  with below-threshold findings reported, and does NOT restate the partition rule, the domain, or the
  default — those live in `ptp-review-loop`, which the orchestrators delegate to
