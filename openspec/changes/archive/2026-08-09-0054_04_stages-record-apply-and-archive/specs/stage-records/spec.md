# stage-records Specification (delta)

## ADDED Requirements

### Requirement: Stage-record family — one file per stage kind under `stages/`

A change's durable stage records SHALL live in `openspec/changes/<change-id>/stages/`, a subfolder
sibling to `specs/`, with **at most one JSON file per stage kind** and, when present, the file basename
equal to the kind: `stages/brainstorm.json`, `stages/plan.json`, `stages/prd.json`, `stages/code.json`,
`stages/apply.json`, `stages/archive.json`. A kind whose stage has not run SHALL have no file, that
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
| `prd` | review | `converged` \| `cap-reached` |
| `code` | review | `converged` \| `cap-reached` |
| `apply` | lifecycle | `completed` \| `blocked` \| `failed` |
| `archive` | lifecycle | `archived` |

The four **review** kinds, their terminal states, and their existing per-kind fields (`reviewers`,
`iterations`, `minSeverity`, and — for `code` only — `gateState` and `fingerprint`) SHALL be unchanged by
this requirement; they are listed here only to define the family membership.

The `apply` kind's `terminalState` vocabulary SHALL be exactly the `completed` / `blocked` / `failed` enum
the apply executor already returns as `stageReached`, so the record persists an existing verdict rather
than introducing a second vocabulary. An `apply` record MAY additionally carry the optional fields
`tasksChecked`, `tasksTotal`, `validationPassed`, and `writer`.

The `archive` kind's `terminalState` SHALL have exactly one value, `archived`, because a record is written
only after an archive succeeds; a refused or failed archive SHALL write no record at all. An `archive`
record MAY additionally carry the optional fields `archivedTo` (a repo-relative path), `specsSynced` (a
boolean defined by **outcome, not by flag**: `true` when the archive synchronized the change's delta specs
into the main specs, `false` when it synchronized none — which on the CLI path is exactly the
`--skip-specs` case, and on the manual-fallback path is a change with no delta specs to sync), and
`writer`.

No kind other than `code` SHALL carry a `fingerprint` field, and no kind other than `code` SHALL carry a
`gateState` field.

#### Scenario: Apply record reuses the executor's existing enum

- **WHEN** an `apply` stage record is written
- **THEN** its `terminalState` is one of `completed`, `blocked`, or `failed` — the same closed enum the
  apply executor returns as `stageReached` — and no other value is written

#### Scenario: A refused archive writes no record

- **WHEN** an archive attempt is refused by a gate or otherwise does not complete successfully
- **THEN** no `stages/archive.json` is written, so no record ever claims an archive that did not happen

#### Scenario: Lifecycle kinds carry no fingerprint and no gateState

- **WHEN** an `apply` or `archive` stage record is written
- **THEN** it carries neither a `fingerprint` nor a `gateState` field, those fields remaining exclusive to
  the `code` kind

### Requirement: The apply stage record is written by the apply executor at its terminal point

The `apply` stage record SHALL be written by the component that produces the apply verdict — the
`ptp:ptp-apply` workflow agent (`agents/ptp-apply.md`) on the workflow path, and the `/ptp:apply` subagent
(`commands/apply.md`) on the direct path — immediately before that component returns its terminal result,
using the same values it returns. It SHALL be written at **every** terminal state, including `blocked` and
`failed`.

On the workflow path the `terminalState` SHALL be the `stageReached` value the agent returns. The direct
path returns no `stageReached` — it returns the `ptp-run-at-model` relay vocabulary
`completed` / `refused` / `needs-human-action` — so its `terminalState` SHALL be derived from the **same
three definitions** the workflow agent uses (`completed` = every task checked and validation passed;
`blocked` = the run stopped needing something it could not do itself; `failed` = the run ended in error),
under which relay `completed` maps to `completed`, `refused` and `needs-human-action` map to `blocked`,
and an errored run maps to `failed`. This SHALL add no return value to `/ptp:apply` and SHALL NOT change
its relay behavior.

The record SHALL NOT be written by `workflows/ptp-full-apply.js` or by the `ptp-full-apply` skill, because
file I/O is impossible inside a workflow script. `ptp-full-apply`'s halt gate SHALL continue to read the
apply agent's **returned** `stageReached` and SHALL NOT read the record file, so the halt behavior is
unchanged.

#### Scenario: Both apply entry points write the record

- **WHEN** an apply run reaches its terminal state, whether it was launched by `/ptp:apply` or by the
  `/ptp:full-apply` workflow
- **THEN** the executing component writes `openspec/changes/<change-id>/stages/apply.json` with its own
  terminal verdict before returning its terminal result

#### Scenario: A blocked apply is recorded, not silently dropped

- **WHEN** an apply run ends with `stageReached: "blocked"`
- **THEN** `stages/apply.json` is written with `terminalState: "blocked"`, and the halt gate still keys on
  the returned value rather than on the file

### Requirement: The archive stage record is written after a successful archive, into the archived folder

The archive flow SHALL attempt the `archive` stage record write **only after** the archive operation
reports success, and SHALL write it into the **archived** change folder as
`<archive-location>/stages/archive.json`, creating `stages/` on demand. The archive location SHALL be
taken from the archive operation's own report, falling back to the deterministic
`openspec/changes/archive/<YYYY-MM-DD>-<change-id>`.

If the archive location cannot be resolved, or the write fails, the flow SHALL report that and continue —
the archive itself already succeeded, so the failure SHALL NOT change the archive's terminal state and
SHALL NOT be treated as a gate failure. The record SHALL NEVER be written to the pre-move change folder,
so a refused archive can never leave a record claiming the change was archived.

#### Scenario: The record lands in the archived folder after success

- **WHEN** `openspec archive <change-id>` reports success
- **THEN** the flow writes `openspec/changes/archive/<YYYY-MM-DD>-<change-id>/stages/archive.json` with
  `kind: "archive"`, `terminalState: "archived"`, a timestamp, and — when known — `archivedTo` and
  `specsSynced`

#### Scenario: A record write failure does not fail the archive

- **WHEN** the archive succeeds but the archive-location resolution or the record write fails
- **THEN** the failure is reported, the archive's terminal state remains successful, and the `archive`
  stage simply reads as unknown for that change

### Requirement: Tolerant read — an absent or unrecognized stage entry degrades to unknown

Any reader of a stage record SHALL resolve stage kind `K` for a change to exactly one of two outcomes: the
recorded `terminalState`, or **unknown**. It SHALL resolve to **unknown** when the file
`stages/<K>.json` is absent, is unreadable, is not valid JSON, lacks `terminalState`, carries a
`terminalState` outside `K`'s vocabulary, lacks `kind`, or carries a `kind` other than `K`.

**Unknown SHALL NOT be an error**: no reader SHALL raise, exit non-zero, report a missing artifact, or
treat it as a defect. **Unknown SHALL NOT block**: no control flow SHALL branch on unknown into a
refusal, halt, retry, or repair. A reader SHALL NOT create, repair, overwrite, or delete a stage record it
read.

A record with a valid `kind` and `terminalState` but a missing, mistyped, or semantically odd **optional**
field SHALL still resolve to its terminal state, the reader dropping or best-effort-rendering only the
unusable part — an unusable optional field SHALL NOT cause unknown and SHALL NOT cause an error.

`timestamp` SHALL be treated the same way **on read** even though every writer SHALL write it: `kind` and
`terminalState` are the only two fields a reader validates, so a record whose `timestamp` is missing,
mistyped, or not a parseable ISO-8601 UTC instant SHALL still resolve to its recorded terminal state, the
reader simply omitting the timestamp from what it renders. This keeps the read rule to exactly two
fallback triggers and matches the rendering rules, which surface a timestamp only when it is present and
usable.

Unrecognized **extra files** in `stages/` (a kind the reader does not know, or a leftover temporary file)
SHALL be ignored: readers SHALL enumerate the kinds they render rather than the directory listing.

#### Scenario: Every existing change reads as unknown for the new kinds without erroring

- **WHEN** a reader resolves the `apply` or `archive` stage for a change folder that has no such file —
  every change that exists today
- **THEN** the stage resolves to unknown, nothing errors, nothing is blocked, and no file is created

#### Scenario: A kind mismatched to its basename resolves to unknown

- **WHEN** `stages/apply.json` is valid JSON with a valid `terminalState` but its `kind` is absent or is
  not `"apply"`
- **THEN** the `apply` stage resolves to unknown rather than rendering an authoritative-but-wrong value,
  and the reader does not error

#### Scenario: An unusable optional field does not cause unknown

- **WHEN** a stage record has a valid `kind` and `terminalState` but an optional field that is missing,
  mistyped, or semantically odd (e.g. a negative `tasksTotal`, a non-boolean `specsSynced`)
- **THEN** the record still resolves to its recorded `terminalState` and the reader drops or
  best-effort-renders only the unusable field

#### Scenario: An unknown extra file in stages/ is ignored

- **WHEN** `stages/` contains a file for a kind the reader does not know, or a leftover temporary file
- **THEN** the reader ignores it, rendering only the kinds it knows, and does not error

### Requirement: Stage entries other than the code record are strictly non-deciding

Every stage entry other than the code record SHALL be strictly non-deciding. Only
`openspec/changes/<change-id>/stages/code.json`, evaluated through the existing six-condition
predicate defined by the review-loop capability, SHALL ever authorize skipping an otherwise-mandatory
`/ptp:review-full`. No other stage entry — of any kind, in any terminal state, including unknown — SHALL
authorize, block, shorten, or otherwise steer any ptp step.

Concretely: no gate, guard, precondition, halt rule, or skip predicate SHALL read `stages/apply.json` or
`stages/archive.json`; adding a stage kind SHALL NOT create a gate keyed on it; and the six-condition
code-review skip predicate, review convergence, and review eligibility SHALL be entirely unchanged by the
existence of the lifecycle kinds.

#### Scenario: Adding lifecycle kinds changes no gate

- **WHEN** a change folder contains `stages/apply.json` with `terminalState: "completed"` and
  `stages/archive.json`
- **THEN** no ptp step skips, shortens, or refuses any work on account of them, and the code-review skip
  decision continues to depend solely on `stages/code.json` through its existing six-condition predicate

#### Scenario: A future kind inherits the constraint

- **WHEN** a seventh stage kind is added to the family
- **THEN** it is non-deciding by default — it may authorize no skip and gate nothing — unless a separate
  change explicitly specifies otherwise
