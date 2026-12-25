# stage-records Specification

## Purpose
TBD - created by archiving change 0054_04_stages-record-apply-and-archive. Update Purpose after archive.

## Requirements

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
unusable part — an unusable optional field SHALL NOT cause unknown and SHALL NOT cause an error. This
SHALL hold for `reviewTally` specifically: a reader that consumes the tally SHALL resolve an absent,
unreadable, or malformed `reviewTally` — including every record written before the field existed — to
**unknown** for the tally alone, SHALL NOT error, SHALL NOT block, and SHALL NOT rewrite or backfill the
record. Adding the field SHALL require no migration and SHALL introduce no record version.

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

#### Scenario: A pre-existing marker without reviewTally stays valid

- **WHEN** a reader that consumes `reviewTally` reads a review stage record written before the field
  existed, or one whose `reviewTally` is malformed
- **THEN** the record still resolves to its recorded `terminalState`, the tally alone resolves to
  unknown, nothing errors or blocks, and the record is neither migrated nor rewritten

#### Scenario: An unknown extra file in stages/ is ignored

- **WHEN** `stages/` contains a file for a kind the reader does not know, or a leftover temporary file
- **THEN** the reader ignores it, rendering only the kinds it knows, and does not error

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

### Requirement: The optional `reviewTally` field on review stage records

A review stage record — `stages/brainstorm.json`, `stages/plan.json`, or `stages/code.json` — SHALL be permitted to carry the **optional** field `reviewTally`.
It SHALL be a JSON object whose keys are
reviewer identities drawn from the closed set `ptp` | `codex`, and whose every value is an object
carrying `cycles`, `found`, `accepted`, `rejected`, `belowThreshold`, `droppedManual`, `fixed` and
`capped` — **each a non-negative integer**, `capped` being the count of in-scope accepted findings
still open at a non-converged terminal state (and `0` on convergence), never a boolean flag. The counter set
SHALL be exactly the one the producing run returns, so the record SHALL NOT drop, rename, or derive a
counter. `reviewTally` SHALL apply to all three review kinds; it SHALL NOT
be a `code`-only field, and it SHALL NOT be written to a lifecycle (`apply` / `archive`) record.

**Every writer of a review stage record SHALL write `reviewTally`** — the standalone `ptp-review-loop`
run at every terminal state, each `-full` orchestrator's single combined write, the
`ptp-review` workflow agent, and `/ptp:review-fix` for the kinds for which it stamps a marker at all.
The field SHALL be a member of the same record object written by the **unchanged** atomic
write-temp-then-rename protocol: no writer SHALL gain a second write, a second file, or a second
failure mode on account of it. A writer that cannot produce a tally SHALL **omit `reviewTally`
entirely** rather than write a partial, zero-filled, or fabricated one. A run that writes no record
at all SHALL continue to write none.

`reviewTally`'s key set SHALL equal the record's `reviewers` set. Where a record is written from more
than one phase, the phases' tallies SHALL be combined by **key union** — each phase runs exactly one
reviewer, so no counter is summed, averaged, or resolved last-phase-wins, and a phase that did not
run contributes no key. This differs deliberately from `iterations` and `minSeverity`, which take the
last phase that ran.

`reviewTally` SHALL be **non-deciding**: it SHALL NOT be an input to the six-condition code-review
skip predicate, SHALL NOT be an input to any content fingerprint, and SHALL NOT authorize, block,
shorten, or otherwise steer any ptp step.

#### Scenario: A converged review persists its per-reviewer tally

- **WHEN** a review run that ran both the `ptp` and `codex` phases writes its stage record
- **THEN** the record carries `reviewTally` with exactly the keys `ptp` and `codex`, each holding
  `cycles`, `found`, `accepted`, `rejected`, `belowThreshold`, `droppedManual`, `fixed`, and `capped`
  as non-negative integers, written by the same single atomic write that wrote the rest of the record

#### Scenario: A phase that did not run contributes no key

- **WHEN** a `-full` run's Codex phase is skipped or its Phase 1 hits the iteration cap, so only one
  phase ran
- **THEN** the combined record's `reviewTally` carries exactly the key for the phase that ran, and its
  key set equals the record's `reviewers`

#### Scenario: An unproducible tally is omitted, never fabricated

- **WHEN** a writer reaches its terminal state but cannot produce a tally
- **THEN** it writes the record with `reviewTally` omitted entirely and notes the omission, writing no
  partial or zero-filled tally, and its terminal state is unchanged

#### Scenario: The tally decides nothing

- **WHEN** a `stages/code.json` record carries a `reviewTally`
- **THEN** the six-condition code-review skip predicate, the code fingerprint, review convergence, and
  review eligibility are all evaluated exactly as they would be without the field

#### Scenario: A standalone size halt persists its tally

- **WHEN** a standalone `ptp-review-loop` run halts at `ARTIFACT BUDGET EXCEEDED` with one accepted finding still open
- **THEN** its marker records `terminalState: "cap-reached"` and a `reviewTally` whose `capped` is `1`

### Requirement: The optional `tests` array on the apply stage record

An `apply` stage record — `stages/apply.json` — SHALL be permitted to carry the **optional**,
**apply-only** field `tests`: a JSON array holding at most one entry per task, recording the
test-driven-development evidence behind that task. It SHALL NOT be written to any other stage kind.
Each entry SHALL be a JSON object in exactly one of two closed shapes:

- an **executed** entry `{ task, test, red, green }`, where `red` is a human-readable string of the
  form `<command> -> failed: <reason>` recording the failing test that was run for the intended
  reason, and `green` a string `<command> -> passed` recording the same test made to pass; or
- an **exempt** entry `{ task, exempt: "prose contract", reader }`, where `reader` names who the prose
  contract binds — the prose-contract exemption the `ptp-test-driven-development` skill owns.

The `tests` array SHALL be an **audit trail, not a re-runner**: its `red` / `green` strings are
evidence, not machine-parsed commands, and a reader SHALL NOT execute them.

Under resolved `tdd: mandatory`, a task that touches executable code SHALL NOT be checked `[x]` in
`tasks.md` unless the run produced a `red` entry (or a valid `exempt` entry) for it; when such a task
is otherwise complete without that evidence, the apply executor SHALL return `stageReached: "blocked"`
naming that task in `notes`. Under resolved `tdd: advisory`, the executor SHALL record `tests` entries
when it ran the tests but SHALL NOT block on their absence and SHALL NOT withhold the `[x]`.

This gate SHALL be enforced from the executor's own per-task knowledge at check-off time and SHALL NOT
read `stages/apply.json`: the record is written once at the terminal point and only *records* the
outcome, so the `tests` array SHALL remain **strictly non-deciding** exactly as every other apply-record
field is — no gate, guard, predicate, or skip rule SHALL read it.

The `tests` array SHALL be governed by the tolerant-read rule for optional fields: a missing,
unreadable, or malformed `tests` array SHALL resolve the record to its recorded `terminalState`, the
reader dropping or best-effort-rendering only the unusable part, never resolving to **unknown** and
never erroring. Adding the field SHALL require no migration and SHALL introduce no record version. The
apply executor's **return contract** — `{ stageReached, tasksChecked, tasksTotal, validationPassed,
notes }` — SHALL be unchanged: the `tests` evidence lives only in the record file and SHALL NOT appear
in the returned JSON, so `ptp-full-apply`'s halt gate keeps reading the returned `stageReached`.

#### Scenario: An executed task records its red/green pair

- **WHEN** an apply run test-drives a task touching executable code and writes its stage record
- **THEN** `stages/apply.json` carries a `tests` entry `{ task, test, red, green }` for that task, the
  `red` string naming the failing run and the `green` string naming the passing run, written by the
  same single atomic write that wrote the rest of the record

#### Scenario: A prose-only task records an exemption

- **WHEN** an apply run completes a prose-only task under the prose-contract exemption
- **THEN** its `tests` entry is `{ task, exempt: "prose contract", reader }` naming the bound reader,
  and no `red` / `green` pair is required for that task

#### Scenario: Under mandatory, an executable task without evidence blocks the apply

- **WHEN** `tdd` resolves to `mandatory` and a task touching executable code is otherwise complete but
  the run produced neither a `red` entry nor a valid `exempt` entry for it
- **THEN** the task is not checked `[x]`, the apply executor returns `stageReached: "blocked"` naming
  that task in `notes`, and `stages/apply.json` records `terminalState: "blocked"`

#### Scenario: Under advisory, absent evidence never blocks

- **WHEN** `tdd` resolves to `advisory` and a task is complete but the run recorded no `tests` entry
  for it
- **THEN** the task is checked `[x]` on its existing acceptance condition and the apply proceeds; the
  absence of a `tests` entry blocks nothing

#### Scenario: A malformed tests array does not cause unknown

- **WHEN** a reader resolves an `apply` record whose `tests` field is missing, unreadable, or malformed
- **THEN** the record still resolves to its recorded `terminalState`, the reader drops or
  best-effort-renders only the unusable `tests` data, nothing errors or blocks, and the record is
  neither migrated nor rewritten

#### Scenario: The tests array decides nothing and stays out of the returned JSON

- **WHEN** an `apply` record carries a `tests` array
- **THEN** no gate, guard, predicate, or skip rule reads it, the apply return contract
  `{ stageReached, tasksChecked, tasksTotal, validationPassed, notes }` is unchanged, and
  `ptp-full-apply`'s halt gate continues to key on the returned `stageReached`

### Requirement: The optional `dispatch` field records the model and effort a run used

A stage record of any kind except `opus-recut` SHALL be permitted to carry the optional field `dispatch`.  On a lifecycle record it SHALL be one object `{"model": <string>, "effort": <string>}` for the run that did the work.

The writers of `stages/apply.json` and `stages/archive.json` SHALL write it in the record's existing single atomic write.  It SHALL be non-deciding, and no gate, skip rule or fingerprint SHALL read it.

#### Scenario: Both apply writers record their run

- **WHEN** `/ptp:apply` or the `ptp-apply` workflow agent runs at `sonnet.high` and writes `stages/apply.json` at any terminal state
- **THEN** the record carries `"dispatch": {"model": "sonnet", "effort": "high"}`, and the agent's returned JSON is unchanged

#### Scenario: Archive and force-archive record their run

- **WHEN** `/ptp:archive` or `/ptp:archive-force` runs at `sonnet.medium` and the archive succeeds
- **THEN** `stages/archive.json` in the archived folder carries `"dispatch": {"model": "sonnet", "effort": "medium"}`

#### Scenario: An old record stays valid

- **WHEN** a reader resolves a record with no `dispatch`, or with a malformed one
- **THEN** the record still resolves to its `terminalState`, nothing errors or blocks, and the file is not rewritten

#### Scenario: The code-review skip rule ignores the field

- **WHEN** two `stages/code.json` records differ only in `dispatch`
- **THEN** the six-condition skip predicate and the fingerprint comparison give the same answer for both

### Requirement: Review records key `dispatch` by reviewer

On `stages/brainstorm.json`, `stages/plan.json` and `stages/code.json`, `dispatch` SHALL be an object with one `{"model", "effort"}` entry per reviewer that ran, keyed as in `reviewers`.  Every writer of these records SHALL write it: the standalone loops, the `-full` orchestrators and the `ptp-review` agent.

`/ptp:review-fix` runs no reviewer, so it SHALL write its own run under the single key `fix`.

#### Scenario: A dual-reviewer run records both reviewers

- **WHEN** a `-full` review or the `ptp-review` agent runs its `ptp` pass at `opus.high` and its `codex` pass with model `gpt-6-astra` and effort `high`
- **THEN** the record carries `"dispatch": {"ptp": {"model": "opus", "effort": "high"}, "codex": {"model": "gpt-6-astra", "effort": "high"}}`

#### Scenario: A phase that did not run has no entry

- **WHEN** Phase 1 hits its cap, or `codex.mode` skips the Codex phase
- **THEN** `dispatch` holds only the key of the phase that ran

#### Scenario: A standalone Codex loop records the Codex values

- **WHEN** `/ptp:codex-review-loop` writes `stages/code.json`
- **THEN** `dispatch` holds the single key `codex` with the model and effort sent to `codex exec`, not those of the run driving the loop

#### Scenario: review-fix records its own run

- **WHEN** `/ptp:review-fix` fixes a frozen Codex artifact review at `sonnet.high`
- **THEN** `stages/plan.json` carries `reviewers: ["codex"]` and `"dispatch": {"fix": {"model": "sonnet", "effort": "high"}}`

### Requirement: `dispatch` values are copied, never self-reported

A writer SHALL copy `dispatch` values from the prompt that started the run or, for a `codex exec` call the run started, from the model and effort it sent.  It SHALL NOT report a model or effort from its own knowledge.

A Codex value ptp left unset SHALL be recorded as `codex-default`.  An entry missing either value SHALL be omitted whole, and `dispatch` SHALL be omitted when no entry remains.  An omission SHALL NOT change the terminal state or stop the write.

#### Scenario: A Codex run with an unset model

- **WHEN** an apply runs under `roles.main=codex` with effort `high` sent and no model sent
- **THEN** `stages/apply.json` carries `"dispatch": {"model": "codex-default", "effort": "high"}`

#### Scenario: A run that was given no values

- **WHEN** a writer reaches its terminal state and its prompt named no model
- **THEN** it writes the record without that entry, guesses nothing, and its report says the values were left out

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

### Requirement: One script writes stage records

`node scripts/ptp-stage-record.js write` SHALL write any of the eight stage records into the change folder it is given, active or archived.

Every step that writes a stage record SHALL run it, and its instructions SHALL forbid the agent to write a script of its own for a record.

Who writes a record, when, and with which values SHALL stay as the other requirements of this capability say.

#### Scenario: Each lifecycle writer calls the script

- **WHEN** `/ptp:apply`, the `ptp-apply` agent, `/ptp:archive`, `/ptp:archive-force`, the opus re-cut pass, or a run that writes a brainstorm or a plan saves its record
- **THEN** it runs the script with the folder, the kind and its fields, and writes neither the file nor a script by hand

#### Scenario: An archive record goes into the archived folder

- **WHEN** an archive succeeded and the script runs with the archived folder and kind `archive`
- **THEN** `<archived folder>/stages/archive.json` exists, and the script created `stages/` when it was missing

#### Scenario: The script creates no change folder

- **WHEN** the script is given a folder that does not exist
- **THEN** it fails and creates nothing

### Requirement: The script checks a record before it writes

The script SHALL take the record's fields as one JSON object on stdin, and SHALL add `kind` and `timestamp` itself.

It SHALL refuse the whole record when `terminalState` is missing or outside the kind's vocabulary, when a field does not belong to the kind, or when a value breaks that field's shape.  It SHALL refuse `kind`, `timestamp` and `fingerprint` as passed fields.

It SHALL add the `fingerprint` of a `code` record itself, as the `review-loop` capability defines, and its output SHALL say when the record holds none.

#### Scenario: A valid record is written

- **WHEN** the script gets `{"terminalState": "completed", "dispatch": {"model": "opus", "effort": "high"}}` for kind `plan-run`
- **THEN** `stages/plan-run.json` holds those fields, `"kind": "plan-run"` and the current UTC time, and the script exits 0

#### Scenario: A field of another kind is refused

- **WHEN** the script gets a `tests` list for kind `archive`, a `reviewTally` for kind `apply`, or a `dispatch` for kind `opus-recut`
- **THEN** it exits non-zero, names the field, and writes nothing

#### Scenario: A state of another kind is refused

- **WHEN** the script gets `"terminalState": "completed"` for kind `archive`
- **THEN** it exits non-zero and writes nothing

#### Scenario: A code record has no fingerprint

- **WHEN** the script writes a valid `code` record without `--update` and cannot compute its fingerprint
- **THEN** the file holds no `fingerprint`, and the output says that none was added

### Requirement: An update changes only the passed fields

With `--update`, the script SHALL change only the passed fields of the existing record and SHALL renew `timestamp`.  Every other field SHALL stay as it was.  The passed fields SHALL go through the same check, and `terminalState` MAY be left out.

It SHALL do so only when the existing record is a JSON object that names this kind and holds a known `terminalState`.  Otherwise it SHALL fail and write nothing.

#### Scenario: One field changes

- **WHEN** a day-old `stages/plan.json` is `converged` and the script runs with `--update` and `{"terminalState": "cap-reached"}`
- **THEN** only `terminalState` and `timestamp` differ from before

#### Scenario: There is nothing to update

- **WHEN** the script runs with `--update` and the record is absent, is not valid JSON, names another kind, or holds an unknown state
- **THEN** it exits non-zero, and any file that was there stays byte for byte the same

### Requirement: A failed script run changes nothing

When the script cannot write a record, it SHALL exit non-zero with a one-line reason, remove its temporary file and leave an existing record as it was.

The caller SHALL report the reason, unless its return allows no extra line.  Its terminal state SHALL NOT change.

#### Scenario: A failed replace keeps the old record

- **WHEN** the rename over an existing `stages/apply.json` fails
- **THEN** the old file is unchanged, `stages/` holds no temporary file, and the script exits non-zero with one line

#### Scenario: An apply survives a failed record

- **WHEN** an apply finished as `completed` and the script fails
- **THEN** the apply still returns `completed`, and its report names the script's reason

### Requirement: The suite tests the record script

The script SHALL accept `--self-test`, which uses only a temporary folder.  It SHALL cover each kind, a partial update, a refused field, and a failed write that keeps the old file.

`scripts/ptp-test.js` SHALL run it as the step `stage-record-self-test`.

#### Scenario: The suite lists the step

- **WHEN** `node scripts/ptp-test.js --list` runs
- **THEN** its output includes `stage-record-self-test`
