# status Specification (delta)

## MODIFIED Requirements

### Requirement: Per-step lifecycle status table

`/ptp:status` SHALL render, for each resolved change, a per-step lifecycle status table with one row per
lifecycle step in this order: analysis, brainstorm, brainstorm review, plan, plan review, apply, apply
completed, **code review**, **archive**. Each row SHALL carry a status cell and a signal/notes cell. The
table SHALL end with a next-step recommendation.

The two rows added here are read from stage records — **code review** from
`openspec/changes/<change-id>/stages/code.json` and **archive** from
`openspec/changes/<change-id>/stages/archive.json` — through the stage-records tolerant-read rule, and
SHALL always appear in the table even when both records are absent.

#### Scenario: Table lists all nine lifecycle steps in order

- **WHEN** `/ptp:status <change-id>` runs for an existing change folder
- **THEN** it renders a table with rows, in order, for analysis, brainstorm, brainstorm review, plan, plan
  review, apply, apply completed, code review, and archive, followed by a next-step recommendation

#### Scenario: The two new rows appear even with no stage records

- **WHEN** the change folder has no `stages/code.json` and no `stages/archive.json`
- **THEN** the code-review and archive rows still appear, each rendering as unknown / not tracked, and the
  command does not error

## ADDED Requirements

### Requirement: The code-review and archive rows render from stage records

`/ptp:status` SHALL render the **code review** row from `stages/code.json` and the **archive** row from
`stages/archive.json`, resolving each through the stage-records tolerant-read rule (the recorded
`terminalState`, or **unknown** when the file is absent, unreadable, not valid JSON, missing
`terminalState`, carrying a `terminalState` outside that kind's vocabulary, or carrying a `kind` that does
not match the row being read).

For the **code review** row, a resolved `converged` SHALL render as converged and a resolved `cap-reached`
SHALL render as a generic "reviewed but not converged" state, cause-agnostically, exactly as the existing
brainstorm-review and plan-review rows render those values; the reviewer set and iteration count SHALL be
surfaced when present. `/ptp:status` SHALL NOT render, evaluate, or act on the `code` record's
`fingerprint` or `gateState` — the six-condition skip predicate is not a `/ptp:status` concern.

For the **archive** row, a resolved `archived` SHALL render as archived, surfacing the timestamp and
whether specs were synced or skipped when those optional fields are present and usable; **unknown** SHALL
render as a neutral not-archived / not-tracked value and SHALL NOT be reported as a problem.

**The archive row SHALL look in the archived location, because that is the only place its record ever
exists.** The `archive` record is written exclusively into the archived change folder, so an *active*
change folder never contains one. `/ptp:status` SHALL therefore resolve the archive row by reading
`openspec/changes/<change-id>/stages/archive.json` and, when that is absent, the archived copy at
`openspec/changes/archive/<YYYY-MM-DD>-<change-id>/stages/archive.json`. Correspondingly, when a
`<change-id>` given to `/ptp:status` has **no** active folder but **does** have an archived folder,
`/ptp:status` SHALL render its table from that archived folder instead of emitting the
"no change folder yet" note. This lookup SHALL remain strictly read-only and SHALL change no other row's
derivation and no recommendation.

#### Scenario: The archive row reads the archived copy of the change folder

- **WHEN** `/ptp:status <change-id>` runs for a change that has been archived, so no
  `openspec/changes/<change-id>/` exists but `openspec/changes/archive/<YYYY-MM-DD>-<change-id>/` does
- **THEN** the table is rendered from the archived folder rather than the "no change folder yet" note, and
  the archive row renders as archived from that folder's `stages/archive.json`

#### Scenario: An active change's archive row renders unknown

- **WHEN** `/ptp:status <change-id>` runs for a change that is still active, so neither the active folder
  nor any archived folder carries `stages/archive.json`
- **THEN** the archive row renders as unknown / not archived, neutrally and without error

An unusable **optional** field on either record SHALL be dropped or best-effort-rendered without causing
unknown and without erroring.

#### Scenario: A converged code marker renders in the code-review row

- **WHEN** `stages/code.json` is well-formed with `kind: "code"` and `terminalState: "converged"`
- **THEN** the code-review row renders as converged, surfacing the reviewer set and iteration count when
  present, and the row does not render or act on `fingerprint` or `gateState`

#### Scenario: A cap-reached code marker is distinguished from converged

- **WHEN** `stages/code.json` is well-formed with `terminalState: "cap-reached"`
- **THEN** the code-review row renders a generic "reviewed but not converged" state, visibly distinct from
  converged, without asserting a specific cause

#### Scenario: An archived change renders an archive row

- **WHEN** a resolved change folder carries a well-formed `stages/archive.json` with
  `terminalState: "archived"`
- **THEN** the archive row renders as archived, surfacing the timestamp and the specs-synced/skipped fact
  when present and usable

#### Scenario: A malformed or absent record renders unknown, never an error

- **WHEN** `stages/code.json` or `stages/archive.json` is absent, unreadable, not valid JSON, missing
  `terminalState`, carrying an out-of-vocabulary `terminalState`, or carrying a mismatched `kind`
- **THEN** the corresponding row renders as unknown / not tracked, the command does not error, and no
  file is created, repaired, or deleted

### Requirement: The apply rows stay derived from the checkbox tally; the apply record is only a note

`/ptp:status` SHALL continue to derive the **apply** and **apply completed** rows' status cells solely
from the `tasks.md` checkbox tally, exactly as specified today. When
`openspec/changes/<change-id>/stages/apply.json` resolves to a terminal state under the stage-records
tolerant-read rule, `/ptp:status` MAY surface it as a **supplementary note in the Signal/Notes cell only**
(e.g. `apply record: blocked (8/12 tasks)`).

Where the apply record and the checkbox tally disagree, the **tally SHALL win** and the status cell SHALL
be rendered from the tally; the note MAY say that the record disagrees. An absent, malformed, or
mismatched apply record SHALL change nothing about either row and SHALL NOT be an error.

The next-step recommendation ladder SHALL be entirely unchanged and SHALL NOT consult any stage record, so
no stage entry can steer the recommendation.

#### Scenario: The tally decides the apply cell even when a record disagrees

- **WHEN** `stages/apply.json` resolves to `completed` but `tasks.md` still has unchecked boxes
- **THEN** the apply-completed row renders as not complete (from the tally), and the record appears only
  as a note in the Signal/Notes cell

#### Scenario: An absent apply record changes nothing

- **WHEN** no `stages/apply.json` exists
- **THEN** the apply and apply-completed rows render exactly as they do today from the checkbox tally,
  with no note and no error

#### Scenario: The recommendation ignores stage records

- **WHEN** any combination of stage records is present or absent for a change
- **THEN** the next-step recommendation is computed from the existing ladder alone and is unaffected by
  those records

### Requirement: Reading stage records preserves the read-only posture

`/ptp:status`'s reads of `openspec/changes/<change-id>/stages/*.json` SHALL be strictly read-only: it
SHALL NOT create, repair, overwrite, or delete any stage record, SHALL NOT edit any file, SHALL NOT run
`openspec apply` or `openspec archive`, and SHALL NOT run a branch guard. Producing a stage record is the
job of that kind's writer — the review loops, the apply executor, and the archive flow — never of
`/ptp:status`.

#### Scenario: Status writes no stage record

- **WHEN** `/ptp:status` reads any stage record, including a malformed one
- **THEN** it only reads the file — it creates, repairs, overwrites, or deletes nothing, edits no file,
  and runs no branch guard
