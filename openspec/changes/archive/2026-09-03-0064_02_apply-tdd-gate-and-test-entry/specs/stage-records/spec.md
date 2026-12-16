## MODIFIED Requirements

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

The four **review** kinds, their terminal states, and their per-kind fields (`reviewers`,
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

- **WHEN** an `apply` or `archive` stage record is written
- **THEN** it carries neither a `fingerprint` nor a `gateState` nor a `reviewTally` field, those fields
  remaining exclusive to the review kinds, and only an `apply` record ever carries a `tests` array

## ADDED Requirements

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
