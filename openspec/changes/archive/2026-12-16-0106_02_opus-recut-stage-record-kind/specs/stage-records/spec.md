## MODIFIED Requirements

### Requirement: Stage-record family — one file per stage kind under `stages/`

A change's durable stage records SHALL live in `openspec/changes/<change-id>/stages/`, a subfolder
sibling to `specs/`, with **at most one JSON file per stage kind** and, when present, the file basename
equal to the kind: `stages/brainstorm.json`, `stages/plan.json`, `stages/code.json`,
`stages/apply.json`, `stages/archive.json`, `stages/opus-recut.json`. A kind whose stage has not run SHALL have no file, that
absence being the tolerant-read **unknown** below rather than a defect. There SHALL be no index file and
no file containing more than one stage's record, so no writer of one kind ever rewrites another kind's
record.

Every stage record SHALL be a JSON object carrying at minimum `kind` (equal to the file basename),
`terminalState` (a value from that kind's closed vocabulary, per the vocabulary requirement below), and
`timestamp` (an ISO-8601 UTC instant). All other fields SHALL be optional and per-kind.

`stages/` SHALL NOT be an OpenSpec artifact: its presence SHALL NOT affect
`npx -y openspec validate <change-id> --strict`, and `openspec archive` SHALL carry the entire `stages/`
folder and every file in it along with the archived change rather than dropping or rejecting them as
unrecognized artifacts — the same carry-along the `reviews/` folder had before it was renamed.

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

The stage vocabulary SHALL be exactly six kinds in two families, each with a closed `terminalState`
vocabulary:

| Kind | Family | `terminalState` values |
|---|---|---|
| `brainstorm` | review | `converged` \| `cap-reached` |
| `plan` | review | `converged` \| `cap-reached` |
| `code` | review | `converged` \| `cap-reached` |
| `apply` | lifecycle | `completed` \| `blocked` \| `failed` |
| `archive` | lifecycle | `archived` |
| `opus-recut` | lifecycle | `split` \| `declined` \| `fallback` \| `failed` \| `not-needed` |

The three **review** kinds, their terminal states, and their per-kind fields (`reviewers`,
`iterations`, `minSeverity`, the optional `reviewTally`, and — for `code` only — `gateState` and
`fingerprint`) SHALL be unchanged by this requirement; they are listed here only to define the family
membership and to enumerate which fields belong to the review kinds.

The `apply` kind's `terminalState` vocabulary SHALL be exactly the `completed` / `blocked` / `failed` enum
the apply executor already returns as `stageReached`, so the record persists an existing verdict rather
than introducing a second vocabulary. An `apply` record MAY additionally carry the optional fields
`tasksChecked`, `tasksTotal`, `validationPassed`, `writer`, and the **apply-only** `tests` array whose
shape and semantics are defined in the requirement *The optional `tests` array on the apply stage
record* below.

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

- **WHEN** an `apply`, `archive`, or `opus-recut` stage record is written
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

Concretely: no gate, guard, precondition, halt rule, or skip predicate SHALL read `stages/apply.json`,
`stages/archive.json`, or `stages/opus-recut.json`; adding a stage kind SHALL NOT create a gate keyed on it; and the six-condition
code-review skip predicate, review convergence, and review eligibility SHALL be entirely unchanged by the
existence of the lifecycle kinds.

#### Scenario: Adding lifecycle kinds changes no gate

- **WHEN** a change folder contains `stages/apply.json` with `terminalState: "completed"`,
  `stages/archive.json`, and `stages/opus-recut.json` in any terminal state
- **THEN** no ptp step skips, shortens, or refuses any work on account of them, and the code-review skip
  decision continues to depend solely on `stages/code.json` through its existing six-condition predicate

#### Scenario: A missing opus-recut record blocks nothing

- **WHEN** a change folder has no `stages/opus-recut.json`, or one that resolves to unknown
- **THEN** plan review, apply, code review, and archive each start and run exactly as they would with a record present

#### Scenario: A future kind inherits the constraint

- **WHEN** a seventh stage kind is added to the family
- **THEN** it is non-deciding by default — it may authorize no skip and gate nothing — unless a separate
  change explicitly specifies otherwise
