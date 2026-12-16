# review-loop Specification (delta)

## ADDED Requirements

### Requirement: The review-convergence markers are members of the stage-record family

The per-kind review-convergence markers SHALL be members of the **stage-record family** defined by the
`stage-records` capability. The markers written by `ptp-review-loop`, the `-full` orchestrators, and
`/ptp:review-fix` are the family's four **review** kinds (`brainstorm`, `plan`, `prd`,
`code`), one file per kind under the change's stage-record folder, written with the shared atomic
write-temp-then-rename protocol.

Their behavior SHALL be unchanged by that membership. The review kinds' terminal states (`converged` /
`cap-reached`), their fields (`reviewers`, `iterations`, `minSeverity`, and — for `code` only —
`gateState` and `fingerprint`), the `deferMarker` rule, the `/ptp:review-fix` mapping, review convergence,
and review eligibility SHALL all remain exactly as specified. Where the `stage-records` capability and
this capability both describe a review kind, this capability SHALL remain authoritative for that kind.

#### Scenario: Membership adds no behavior to the review kinds

- **WHEN** a review loop or `-full` orchestrator writes a `brainstorm`, `plan`, `prd`, or `code` record
- **THEN** the file it writes, the fields it records, the terminal-state values it uses, and the deferral
  rule it follows are exactly as already specified, family membership adding nothing and removing nothing

### Requirement: Widening the stage family creates no new review gate

The addition of the lifecycle stage kinds (`apply`, `archive`) SHALL NOT change the code-review skip
decision in any way. The six-condition predicate SHALL continue to be evaluated over the `code` record
alone, and SHALL be neither widened, narrowed, nor restated by the existence of any other stage kind. No
lifecycle stage record SHALL be an input to that predicate, and no lifecycle stage record SHALL carry a
`fingerprint` or a `gateState`.

A caller SHALL NOT treat a `completed` apply record, an `archived` record, or any combination of stage
records as evidence that a code review converged, is unnecessary, or may be shortened.

#### Scenario: A completed apply authorizes no review skip

- **WHEN** a change carries `stages/apply.json` with `terminalState: "completed"` but no `code` record
  satisfying the six-condition predicate
- **THEN** an otherwise-mandatory `/ptp:review-full` still runs in full, the apply record having
  authorized nothing

#### Scenario: The predicate's inputs are unchanged

- **WHEN** a caller evaluates whether it may skip an otherwise-mandatory code review
- **THEN** it evaluates the six-condition predicate over the `code` record alone, consulting no lifecycle
  stage record
