# stage-records Specification

## ADDED Requirements

### Requirement: The optional `reviewTally` field on review stage records

A review stage record — `stages/brainstorm.json`, `stages/plan.json`, `stages/prd.json`, or `stages/code.json` — SHALL be permitted to carry the **optional** field `reviewTally`.
It SHALL be a JSON object whose keys are
reviewer identities drawn from the closed set `ptp` | `codex`, and whose every value is an object
carrying `cycles`, `found`, `accepted`, `rejected`, `belowThreshold`, `droppedManual`, `fixed` and
`capped` — **each a non-negative integer**, `capped` being the count of in-scope accepted findings
still open at `ITERATION CAP REACHED` (and `0` on convergence), never a boolean flag. The counter set
SHALL be exactly the one the producing run returns, so the record SHALL NOT drop, rename, or derive a
counter. `reviewTally` SHALL apply to all four review kinds; it SHALL NOT
be a `code`-only field, and it SHALL NOT be written to a lifecycle (`apply` / `archive`) record.

**Every writer of a review stage record SHALL write `reviewTally`** — the standalone `ptp-review-loop`
run at both of its terminal states, each `-full` orchestrator's single combined write, the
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
`tasksChecked`, `tasksTotal`, `validationPassed`, and `writer`.

The `archive` kind's `terminalState` SHALL have exactly one value, `archived`, because a record is written
only after an archive succeeds; a refused or failed archive SHALL write no record at all. An `archive`
record MAY additionally carry the optional fields `archivedTo` (a repo-relative path), `specsSynced` (a
boolean defined by **outcome, not by flag**: `true` when the archive synchronized the change's delta specs
into the main specs, `false` when it synchronized none — which on the CLI path is exactly the
`--skip-specs` case, and on the manual-fallback path is a change with no delta specs to sync), and
`writer`.

No kind other than `code` SHALL carry a `fingerprint` field, and no kind other than `code` SHALL carry a
`gateState` field. No lifecycle kind SHALL carry a `reviewTally` field.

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
  remaining exclusive to the review kinds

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
