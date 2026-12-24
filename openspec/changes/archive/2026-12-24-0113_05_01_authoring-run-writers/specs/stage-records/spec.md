## ADDED Requirements

### Requirement: A run that authors a brainstorm records itself beside it

The steps of `/ptp:brainstorm`, `/ptp:brainstorm-full` Phase A and `/ptp:plan`, and the decompose run of `/ptp:brainstorm-decompose`, SHALL save `stages/brainstorm-run.json` right after writing their own `brainstorm.md` into an `openspec/changes/<id>/` folder, an epic container included.  It SHALL carry `dispatch` under that field's copy and omit rules.

A rule that limits a run to writing `brainstorm.md` SHALL allow this record.

#### Scenario: Every authoring path leaves the record

- **WHEN** `/ptp:brainstorm`, `/ptp:brainstorm-full` Phase A, a `/ptp:brainstorm-decompose` member, `/ptp:plan` or a `/ptp:plan-multiple` member writes its own `brainstorm.md`
- **THEN** `openspec/changes/<id>/stages/brainstorm-run.json` is `completed` and carries the `dispatch` named in that run's prompt

#### Scenario: A container capsule is recorded

- **WHEN** the decompose run of `/ptp:brainstorm-decompose` writes its capsule into the new container `0092_00_big`
- **THEN** that run saves `0092_00_big/stages/brainstorm-run.json` before any member starts

#### Scenario: A capsule without its record is reported

- **WHEN** that decompose run returns its slices, and the container's record is missing or has no `dispatch`
- **THEN** the members still run, and the final report of `/ptp:brainstorm-decompose` names the problem

#### Scenario: A later planning failure keeps the brainstorm record

- **WHEN** `/ptp:plan` writes `brainstorm.md` inline and the run then fails validation
- **THEN** `stages/brainstorm-run.json` exists and that run writes no `stages/plan-run.json`

### Requirement: A brainstorm that no run authored in place gets no record

A copied or materialized `brainstorm.md`, a review fix, and a file under `openspec/brainstorms/` SHALL get no `brainstorm-run` record.

#### Scenario: A copied brainstorm gets no record

- **WHEN** `/ptp:plan` copies a general brainstorm into the change folder, or `/ptp:full` materializes `brainstorm.md` from `prompt.md`
- **THEN** no `stages/brainstorm-run.json` is written

#### Scenario: A review fix is not an author

- **WHEN** a brainstorm review edits `brainstorm.md`
- **THEN** `stages/brainstorm-run.json` stays as it was, absent or present

### Requirement: A successful plan run records itself last

A run of `/ptp:plan`'s planning steps, a `/ptp:plan-multiple` member included, SHALL save `stages/plan-run.json` as its last write.  It SHALL carry `dispatch` under that field's copy and omit rules.

It SHALL do so only when every planning artifact is written and `openspec validate <id> --strict` passed on the final text.

A refused or failed run, or one that returns `NEEDS SPLIT`, SHALL write no `plan-run` record and SHALL leave an earlier one as it is.

#### Scenario: A validated plan is recorded

- **WHEN** a plan run has written `effort.md`, validation passed and the linter has reported
- **THEN** it saves `stages/plan-run.json` as `completed` with its `dispatch`, and writes nothing after it

#### Scenario: A run that needs a split leaves no record

- **WHEN** `/ptp:plan` returns `NEEDS SPLIT` for a change that was never planned
- **THEN** the folder holds no `stages/plan-run.json`

## MODIFIED Requirements

### Requirement: Stage-record family — one file per stage kind under `stages/`

A change's durable stage records SHALL live in `openspec/changes/<change-id>/stages/`, a subfolder
sibling to `specs/`, with **at most one JSON file per stage kind** and, when present, the file basename
equal to the kind: `stages/brainstorm.json`, `stages/plan.json`, `stages/code.json`,
`stages/apply.json`, `stages/archive.json`, `stages/opus-recut.json`, `stages/brainstorm-run.json`,
`stages/plan-run.json`. A kind whose stage has not run SHALL have no file, that
absence being the tolerant-read **unknown** below rather than a defect. There SHALL be no index file and
no file containing more than one stage's record, so no writer of one kind ever rewrites another kind's
record.

Every stage record SHALL be a JSON object carrying at minimum `kind` (equal to the file basename),
`terminalState` (a value from that kind's closed vocabulary, per the vocabulary requirement below), and
`timestamp` (an ISO-8601 UTC instant). All other fields SHALL be optional and per-kind.

`stages/` SHALL NOT be an OpenSpec artifact: its presence SHALL NOT affect
`npx -y openspec validate <change-id> --strict`, and `openspec archive` SHALL carry the entire `stages/`
folder and every file in it along with the archived change rather than dropping or rejecting them as
unrecognized artifacts.

Every writer of a stage record SHALL use the atomic write-temp-then-rename protocol already established
for the review markers: serialize to a uniquely named temporary file **in the same `stages/` directory**,
then replace the live file via a replace-if-exists rename only after the complete write succeeds; on any
failure clean up the temporary file and leave any existing live file untouched. A successful write for a
kind whose file already exists SHALL overwrite it: writes to one kind's file resolve
**last-successful-rename-wins**, and because each write lands via a single atomic replace, a reader SHALL
never observe a partial or blended record even when two runs write the same kind. A stage-record write
failure SHALL be reported and SHALL NOT change the terminal state the writer already reached.

#### Scenario: Each kind is one file named after the kind

- **WHEN** a writer records the outcome of a stage kind for a change
- **THEN** it writes exactly `openspec/changes/<change-id>/stages/<kind>.json`, whose `kind` field equals
  the file basename, and writes no index file and no multi-stage document

#### Scenario: Stage records survive archiving and do not affect validation

- **WHEN** a change whose folder contains `stages/` files is validated and then archived
- **THEN** `npx -y openspec validate <change-id> --strict` still passes and `openspec archive` carries the
  whole `stages/` folder and its files along with the archived change

#### Scenario: A failed stage-record write leaves the prior file intact and the outcome unchanged

- **WHEN** a writer's stage-record write fails (e.g. a read-only filesystem) for a kind whose file already
  exists
- **THEN** the temporary file is cleaned up, the existing file is left unchanged, the failure is reported,
  and the terminal state the writer reached is not altered by the failure

### Requirement: Stage vocabulary and per-kind terminal states

The stage vocabulary SHALL be exactly eight kinds in two families, each with a closed `terminalState`
vocabulary:

| Kind | Family | `terminalState` values |
|---|---|---|
| `brainstorm` | review | `converged` \| `cap-reached` |
| `plan` | review | `converged` \| `cap-reached` |
| `code` | review | `converged` \| `cap-reached` |
| `apply` | lifecycle | `completed` \| `blocked` \| `failed` |
| `archive` | lifecycle | `archived` |
| `opus-recut` | lifecycle | `split` \| `declined` \| `fallback` \| `failed` \| `not-needed` |
| `brainstorm-run` | lifecycle | `completed` |
| `plan-run` | lifecycle | `completed` |

The three **review** kinds, their terminal states, and their per-kind fields (`reviewers`,
`iterations`, `minSeverity`, the optional `reviewTally`, and — for `code` only — `gateState` and
`fingerprint`) SHALL be unchanged by this requirement.

The `apply` kind's `terminalState` vocabulary SHALL be exactly the `completed` / `blocked` / `failed` enum
the apply executor already returns as `stageReached`. An `apply` record MAY additionally carry the optional fields
`tasksChecked`, `tasksTotal`, `validationPassed`, `writer`, and the **apply-only** `tests` array defined
in *The optional `tests` array on the apply stage record* below.

The `archive` kind's `terminalState` SHALL have exactly one value, `archived`, because a record is written
only after an archive succeeds; a refused or failed archive SHALL write no record at all. An `archive`
record MAY additionally carry the optional fields `archivedTo` (a repo-relative path), `specsSynced` (a
boolean defined by **outcome, not by flag**: `true` when the archive synchronized the change's delta specs
into the main specs, `false` when it synchronized none — which on the CLI path is exactly the
`--skip-specs` case, and on the manual-fallback path is a change with no delta specs to sync), and
`writer`.

The `opus-recut` kind records the outcome of `ptp-full`'s opus re-cut pass for one slice.  Its `terminalState` values mean:

- `split` — the slice came from an opus split, whatever else holds.
- `declined` — the pass made no re-cut attempt for a slice that `not-needed` does not cover.
- `fallback` — a re-cut attempt fell back, keeping the slice as one plan.
- `failed` — a re-cut attempt neither split nor fell back.
- `not-needed` — line 1 of the slice's `effort.md` is a well-formed rating that is not `opus`.

An `opus-recut` record MAY additionally carry three optional string fields: `reason` (the cause, in words), `effortLine` (line 1 of `effort.md` as the pass saw it), and `opusParent` (the change id of the original opus-rated parent, for a `split` record).

`brainstorm-run` records the run that wrote the folder's `brainstorm.md`, and `plan-run` the run that wrote its plan.

No kind other than `code` SHALL carry a `fingerprint` field, and no kind other than `code` SHALL carry a
`gateState` field. No lifecycle kind SHALL carry a `reviewTally` field. No kind other than `apply` SHALL
carry a `tests` array.

#### Scenario: Apply record reuses the executor's existing enum

- **WHEN** an `apply` stage record is written
- **THEN** its `terminalState` is one of `completed`, `blocked`, or `failed` — the same closed enum the
  apply executor returns as `stageReached` — and no other value is written

#### Scenario: A refused archive writes no record

- **WHEN** an archive attempt is refused by a gate or otherwise does not complete successfully
- **THEN** no `stages/archive.json` is written, so no record ever claims an archive that did not happen

#### Scenario: Lifecycle kinds carry no fingerprint, gateState, or reviewTally

- **WHEN** an `apply`, `archive`, `opus-recut`, `brainstorm-run`, or `plan-run` stage record is written
- **THEN** it carries neither a `fingerprint` nor a `gateState` nor a `reviewTally` field, those fields
  remaining exclusive to the review kinds, and only an `apply` record ever carries a `tests` array

#### Scenario: An opus-recut record uses its own closed vocabulary

- **WHEN** an `opus-recut` stage record is written
- **THEN** its `kind` is `"opus-recut"`, its `terminalState` is one of `split`, `declined`, `fallback`, `failed`, or `not-needed`, and its only other fields are `timestamp` and any of `reason`, `effortLine`, and `opusParent`

### Requirement: Stage entries other than the code record are strictly non-deciding

Every stage entry other than the code record SHALL be strictly non-deciding. Only
`openspec/changes/<change-id>/stages/code.json`, evaluated through the existing six-condition
predicate defined by the review-loop capability, SHALL ever authorize skipping an otherwise-mandatory
`/ptp:review-full`. No other stage entry — of any kind, in any terminal state, including unknown — SHALL
authorize, block, shorten, or otherwise steer any ptp step.

Concretely: no gate, guard, precondition, halt rule, or skip predicate SHALL read a lifecycle
record; adding a stage kind SHALL NOT create a gate keyed on it; and the six-condition
code-review skip predicate, review convergence, and review eligibility SHALL be entirely unchanged by the
existence of the lifecycle kinds.

#### Scenario: Adding lifecycle kinds changes no gate

- **WHEN** a change folder contains `stages/apply.json` with `terminalState: "completed"`,
  `stages/archive.json`, `stages/brainstorm-run.json`, `stages/plan-run.json`, and
  `stages/opus-recut.json` in any terminal state
- **THEN** no ptp step skips, shortens, or refuses any work on account of them, and the code-review skip
  decision continues to depend solely on `stages/code.json` through its existing six-condition predicate

#### Scenario: A missing opus-recut record blocks nothing

- **WHEN** a change folder has no `stages/opus-recut.json`, or one that resolves to unknown
- **THEN** plan review, apply, code review, and archive each start and run exactly as they would with a record present

#### Scenario: A future kind inherits the constraint

- **WHEN** a further stage kind is added to the family
- **THEN** it is non-deciding by default — it may authorize no skip and gate nothing — unless a separate
  change explicitly specifies otherwise
