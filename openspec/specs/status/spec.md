# status Specification

## Purpose
TBD - created by archiving change 0014_01_status-step-table. Update Purpose after archive.

## Requirements

### Requirement: Per-step lifecycle status table

`/ptp:status` SHALL render, for each resolved change that is not an epic container, a per-step lifecycle status table with one row per
lifecycle step in this order: analysis, brainstorm, brainstorm review, plan, plan review, apply, apply
completed, **code review**, **archive**. Each row SHALL carry a status cell and a signal/notes cell. The
table SHALL end with a next-step recommendation.  An epic container SHALL render as its single informational row instead.

The two rows added here are read from stage records — **code review** from
`openspec/changes/<change-id>/stages/code.json` and **archive** from
`openspec/changes/<change-id>/stages/archive.json` — through the stage-records tolerant-read rule, and
SHALL always appear in the table even when both records are absent.

#### Scenario: Table lists all nine lifecycle steps in order

- **WHEN** `/ptp:status <change-id>` runs for an existing change folder that is not an epic container
- **THEN** it renders a table with rows, in order, for analysis, brainstorm, brainstorm review, plan, plan
  review, apply, apply completed, code review, and archive, followed by a next-step recommendation

#### Scenario: The two new rows appear even with no stage records

- **WHEN** a non-container change folder has no `stages/code.json` and no `stages/archive.json`
- **THEN** the code-review and archive rows still appear, each rendering as unknown / not tracked, and the
  command does not error

### Requirement: Each step's status is derived from artifacts and validation

For each non-review step of a change that is not an epic container, `/ptp:status` SHALL derive the status cell read-only from the change folder, as follows: analysis from the existence of `analysis.md` (an optional step whose absence is neutral, not a problem); brainstorm from the existence of `brainstorm.md`; for these two rows only, a file absent from the change folder SHALL be looked up in the epic's active container per the `ptp-change-selector` story-then-container rule, and one found there SHALL render as present with notes naming the container, while the brainstorm review row still reads only the change's own `stages/brainstorm.json`; plan from the presence of `proposal.md` and `tasks.md` (plus `specs/` when the change has behavior deltas) AND a passing `npx -y openspec validate <change-id> --strict`; apply from at least one checked `tasks.md` checkbox; and apply completed from `tasks.md` containing at least one checkbox AND zero unchecked checkboxes remaining (an empty `tasks.md` with no checkboxes is NOT apply-completed).

`design.md` SHALL NOT be a required artifact for the plan cell. Under the compact artifact contract `design.md` exists only when a change carries non-obvious decisions, invariants, interfaces, data flow, or failure/migration behavior, so its absence is a legitimate shape rather than an incomplete plan. `/ptp:status` SHALL still inspect `design.md` and SHALL disclose its presence or absence in the plan row's Signal/Notes cell (for example `design: present` or `design: absent (conditional)`), but that disclosure SHALL NOT lower the plan status cell, SHALL NOT be rendered as a problem or a warning, and SHALL NOT change the Step E next-step recommendation. A change that does carry `design.md` SHALL render exactly as it does today.

This requirement changes no other cell's derivation, does not add or reorder a row in the nine-row lifecycle table, and does not weaken the read-only guarantee.

#### Scenario: Analysis absence is neutral

- **WHEN** neither the change folder nor its epic's container has `analysis.md`
- **THEN** the analysis row renders as not-started/optional and is NOT reported as a problem

#### Scenario: A change with no design.md still renders plan-done

- **WHEN** the change folder contains `proposal.md`, `tasks.md`, and `specs/` but no `design.md`, and `npx -y openspec validate <change-id> --strict` passes
- **THEN** the plan row renders as done, its Signal/Notes cell discloses that `design.md` is absent by design, no problem or warning is emitted for the absence, and the next-step recommendation is the same one a change carrying `design.md` would receive

#### Scenario: Plan consumes the validate result

- **WHEN** `proposal.md` and `tasks.md` are present but `npx -y openspec validate <change-id> --strict` fails
- **THEN** the plan row renders as incomplete/invalid (noting the validate failure) rather than done, and the report does not abort

#### Scenario: Apply and apply-completed reflect the checkbox tally

- **WHEN** some but not all `tasks.md` checkboxes are checked
- **THEN** the apply row renders as started/in-progress and the apply-completed row renders as not-yet-complete; **WHEN** at least one checkbox exists and all are checked, apply completed renders as done; **WHEN** `tasks.md` has no checkboxes at all, apply completed renders as not started (not done)

#### Scenario: A story planned from a container shows its brainstorm

- **WHEN** `/ptp:status 0091_01_a` runs, `0091_01_a` has no `brainstorm.md`, and `0091_00_x` holds one
- **THEN** the brainstorm row renders as present, and its notes name `0091_00_x`

### Requirement: Review steps render as inferred and tolerate marker absence

`/ptp:status` SHALL render the brainstorm review and plan review steps by PREFERRING the durable
review-convergence marker when it is present, and FALLING BACK to the inferred / not-tracked value when it
is absent. For the brainstorm review row it SHALL read `openspec/changes/<change-id>/stages/brainstorm.json`;
for the plan review row it SHALL read `openspec/changes/<change-id>/stages/plan.json`. When the marker file
is present and well-formed (valid JSON carrying a `terminalState` whose value is one of `"converged"` or
`"cap-reached"`), the row SHALL render the marker authoritatively — distinguishing `converged` (reviewed
and clean) from `cap-reached` (reviewed but not converged) and surfacing the
reviewer set and iteration count when those fields are present. `cap-reached` SHALL be rendered as a
generic "reviewed but not converged" state rather than asserting a specific cause, because
`cap-reached` is written by a loop that hit its iteration cap, by a `/ptp:review-fix` pass that left
confirmed findings unfixed, AND by a `/ptp:review-fix` pass whose post-fix verification stayed unclean even
though every finding was applied; `/ptp:status` SHALL NOT claim the iteration cap was specifically hit and
SHALL NOT assert that findings necessarily remain open. When the
marker carries a valid `terminalState` but omits `reviewers` and/or `iterations`, OR carries those optional
fields with an unexpected type (e.g. `reviewers` not an array of strings, `iterations` not an integer), the
row SHALL still render the `terminalState` authoritatively and simply omit the unusable part of the note
(it SHALL NOT error and SHALL NOT fall back on account of a missing or mistyped optional field). The same
tolerance SHALL apply to an optional field that is correctly typed but carries a semantically odd value
(e.g. `iterations: 0` or a negative integer, an empty `reviewers` array, or a `reviewers` entry outside
`{"ptp","codex"}`): such a value SHALL be rendered best-effort or omitted from the note, and SHALL
NOT cause an error or a fallback — only a missing/invalid `terminalState` or a missing/mismatched `kind`
triggers fallback. A
`terminalState` whose value is neither `"converged"` nor `"cap-reached"` SHALL be treated as malformed
(fall back). A marker whose `kind` field is absent, or is present but does NOT match the row it was read for (e.g. a
`stages/plan.json` whose `kind` is missing or is not `"plan"`), SHALL be treated as malformed for that row
(fall back), so a mis-stamped, wrong-row, or kind-less file never renders an authoritative-but-wrong cell.
A well-formed marker therefore requires BOTH a valid `terminalState` AND a `kind` matching the row. When the marker file is absent, unreadable, or malformed (not valid JSON, missing the
required `terminalState`, carrying a `terminalState` value other than `"converged"` / `"cap-reached"`, or
missing/mismatching the required `kind`), `/ptp:status` SHALL fall back to the inferred / not-tracked value exactly as
established by `0014_01`, SHALL NOT error, and SHALL NOT treat a missing or malformed marker as a missing
artifact. The two review rows SHALL always appear in the table. `/ptp:status` SHALL only READ the marker:
it SHALL NOT create, repair, overwrite, or delete it, and SHALL NOT run a branch guard.

`reviewers` names the review **phases** that ran, each by the skill set that governs it — not the agent
that filled the role — which is why its members are the same in either `roles.main` direction. The main
phase's identity is the literal `"ptp"`. A reader SHALL accept the legacy literal `"superpowers"` as
naming that same main-phase identity wherever `"ptp"` is specified here, so a marker written before the
Superpowers migration is read exactly as an equivalent `"ptp"` marker; a writer SHALL emit `"ptp"` only
and SHALL NOT rewrite a stored legacy value. The alias is owned by the `superpowers-migration` capability
and is restated here because a reader that missed it would fail silently rather than error.

#### Scenario: Present marker renders authoritatively

- **WHEN** `stages/brainstorm.json` exists and is well-formed with `kind: "brainstorm"`, `terminalState: "converged"`, `reviewers: ["ptp","codex"]`, and `iterations: 2`
- **THEN** the brainstorm review row renders as converged, surfacing the reviewer set and iteration count, rather than inferred / not-tracked

#### Scenario: cap-reached is distinguished from converged

- **WHEN** `stages/plan.json` exists and is well-formed with `kind: "plan"` and `terminalState: "cap-reached"`
- **THEN** the plan review row renders as a generic "reviewed but not converged" state, visibly distinct from a converged marker, without asserting that the iteration cap was specifically hit and without asserting that findings necessarily remain open (since `/ptp:review-fix` also writes `cap-reached` both when it leaves findings unfixed AND when every finding was applied but the post-fix verification stayed unclean)

#### Scenario: Absent marker falls back to the inferred value

- **WHEN** no `stages/<kind>.json` marker exists for the change
- **THEN** the corresponding review row renders the inferred / not-tracked value exactly as under `0014_01`, and the command does not error

#### Scenario: Malformed marker falls back without erroring

- **WHEN** a `stages/<kind>.json` file exists but is unreadable, is not valid JSON, lacks `terminalState`, or carries a `terminalState` value other than `"converged"` / `"cap-reached"`
- **THEN** the corresponding review row falls back to the inferred / not-tracked value (treated exactly like an absent marker) and the command does not error

#### Scenario: Marker with a valid terminalState but missing or mistyped optional fields still renders

- **WHEN** a `stages/<kind>.json` file is valid JSON with a `kind` matching the row and `terminalState: "converged"` (or `"cap-reached"`) but omits `reviewers` and/or `iterations`, or carries them with an unexpected type
- **THEN** the row still renders the `terminalState` authoritatively (converged vs cap-reached) and simply omits the unusable part of the reviewer/iteration note, without erroring and without falling back

#### Scenario: Marker with a semantically odd but correctly typed optional field still renders

- **WHEN** a `stages/<kind>.json` file is valid JSON with a matching `kind` and a valid `terminalState` but carries an optional field with a correctly typed yet semantically odd value (e.g. `iterations: 0`, an empty `reviewers: []`, or a `reviewers` entry outside `{"ptp","codex"}`)
- **THEN** the row still renders the `terminalState` authoritatively and renders the odd optional value best-effort or omits it from the note, without erroring and without falling back (only an invalid `terminalState` or a missing/mismatched `kind` triggers fallback)

#### Scenario: Marker whose kind is missing or does not match the row falls back

- **WHEN** `stages/plan.json` is valid JSON with a valid `terminalState` but its `kind` field is absent, or is present but not `"plan"` (a kind-less, mis-stamped, or wrong-row file)
- **THEN** the plan review row treats the marker as malformed and falls back to the inferred / not-tracked value, rather than rendering an authoritative-but-wrong cell, and the command does not error

#### Scenario: Status writes nothing

- **WHEN** `/ptp:status` reads a review marker for any change
- **THEN** it only reads the file — it creates, repairs, overwrites, or deletes no marker, edits no file, and runs no branch guard

#### Scenario: A legacy reviewer value is not treated as semantically odd

- **WHEN** `stages/plan.json` is well-formed and carries `reviewers: ["superpowers","codex"]`
- **THEN** `/ptp:status` renders the reviewer note exactly as it would for `["ptp","codex"]`, neither omitting it as an out-of-domain value nor falling back

### Requirement: Next-step recommendation

`/ptp:status` SHALL end each change's table with a recommendation for the next ptp command, derived from the per-step signals using the existing recommendation ladder (no change folder → brainstorm or plan-multiple; validation fails → plan; clearly too big and not started → plan-multiple; valid with no tasks done → review-plan then apply; some tasks done → apply; all tasks done → review; reviewed and clean → archive).  An epic container's row SHALL carry no recommendation.

#### Scenario: Recommendation follows the per-step signals

- **WHEN** a change is valid with some `tasks.md` checkboxes checked
- **THEN** the recommendation row recommends `/ptp:apply <change-id>` as the next command

### Requirement: Read-only guarantee

`/ptp:status` SHALL remain strictly read-only: it SHALL only run `openspec list`, `openspec list --specs`, `openspec show`, `openspec validate`, read files under `openspec/changes/<change-id>/` and its epic's container folder, and, for an explicit container id with no active folder, read files under `openspec/epics_00/<YYYY-MM-DD>-<change-id>/`. It SHALL NOT edit any file, SHALL NOT run `openspec apply` or `openspec archive`, and SHALL NOT run a branch guard.

#### Scenario: Status edits nothing

- **WHEN** `/ptp:status` runs for any selector
- **THEN** no file is created or modified and no `openspec apply` / `openspec archive` is run

### Requirement: Change-selector resolution and multi-change rendering

`/ptp:status` SHALL resolve its argument via the `ptp-change-selector` skill (single id, `epic:XXXX`, `story:NN`, `epic:XXXX story:NN`, `epic:all`, or empty = all active changes) and, when the selector resolves to more than one change, SHALL render one table per change in story order. One change with thin or missing artifacts SHALL NOT abort rendering of the remaining changes.

The empty selector, `epic:all` and `epic:XXXX` SHALL also list each covered epic's container, first within its epic.  `story:NN` and `epic:XXXX story:NN` SHALL never list a container.

#### Scenario: Multi-change selector renders one table per change

- **WHEN** `/ptp:status epic:0014` resolves to multiple changes
- **THEN** one per-step table is rendered for each change in story order

#### Scenario: An epic's container renders before its stories

- **WHEN** `/ptp:status epic:0083` runs and `0083_00_x` and `0083_01_a` exist
- **THEN** the container row for `0083_00_x` renders first, then the table for `0083_01_a`

### Requirement: Graceful tolerance of missing artifacts

`/ptp:status` SHALL render a sensible table when artifacts are missing, mapping each absent artifact to a not-started cell for its step rather than erroring. A change folder that is not an epic container and contains only `brainstorm.md` SHALL render a complete table (brainstorm done, downstream steps not started, review steps inferred).

#### Scenario: Fresh folder with only brainstorm.md

- **WHEN** a change folder that is not an epic container contains only `brainstorm.md`
- **THEN** the table renders with brainstorm done, plan/apply/apply-completed not started, and the review steps inferred / not-tracked — without error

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

### Requirement: An epic container renders as one informational row

When a resolved folder is an epic container `XXXX_00_<slug>`, `/ptp:status` SHALL render a section heading naming it as an epic container, with exactly one row.  Its step SHALL be `container`, its status SHALL be `container, not plannable`, and its notes SHALL list which of `prompt.md`, `brainstorm.md`, `analysis.md` and `stages/` are present.

When the container's `stages/brainstorm.json` is well-formed under the brainstorm-review marker rule, the notes SHALL add its rendering.  When its `stages/brainstorm-run.json` resolves, they SHALL add its `brainstorm run:` note.  Any other state SHALL add nothing, without error.

For a container, `/ptp:status` SHALL NOT run `openspec validate`, tally checkboxes, read any other stage record, render the nine-row table, or compute a recommendation.  The row SHALL carry no archive-readiness verdict.

When an explicit bare container id has no active folder, `/ptp:status` SHALL render it from the matching `openspec/epics_00/<YYYY-MM-DD>-<id>/` folder and say so in the notes.  When neither exists, it SHALL emit the existing "no change folder yet" note.

#### Scenario: A container renders one row

- **WHEN** `/ptp:status 0083_00_x` runs and the folder holds `prompt.md` and `brainstorm.md`
- **THEN** one row renders with status `container, not plannable` and notes naming `prompt.md` and `brainstorm.md`, and no `openspec validate` runs

#### Scenario: A container gets no archive verdict

- **WHEN** a container folder holds a `stages/archive.json` file
- **THEN** the file is not read, and no archive row or recommendation is rendered

#### Scenario: A moved container is read from epics_00

- **WHEN** `/ptp:status 0083_00_x` runs, no active `0083_00_x` exists, and `openspec/epics_00/2026-09-25-0083_00_x/` exists
- **THEN** the container row renders from that folder, and its notes name the `epics_00` location

#### Scenario: A container shows who wrote its brainstorm

- **WHEN** a container holds a `stages/brainstorm-run.json` whose `dispatch` is `opus` / `high`
- **THEN** its single row's notes include `brainstorm run: completed, ran at opus/high`, and a `stages/plan-run.json` in that folder is not read

### Requirement: The plan row notes the opus re-cut record

For a change that is not an epic container, `/ptp:status` SHALL read `stages/opus-recut.json` from the folder the table is rendered from, active or archived, through the stage-records tolerant-read rule.  It SHALL add exactly one note about it to the **plan** row's Signal/Notes cell.

When the record resolves to a terminal state, the note SHALL read `opus re-cut: <terminalState>`.  It SHALL add the record's `reason` and `opusParent` when they are present and usable, and MAY add `effortLine` and `timestamp` on the same terms.  An unusable optional field SHALL be dropped or best-effort-rendered and SHALL NOT cause unknown.

When the record resolves to **unknown**, the note SHALL read `opus re-cut: not checked`.  This SHALL NOT be an error or a warning, and `/ptp:status` SHALL NOT create, repair, or rewrite the record.

The note SHALL NOT change the plan row's status cell, any other row, or the next-step recommendation.  The table SHALL keep exactly its nine rows.

An epic container SHALL show no such note.  Its single informational row SHALL stay as specified, and `/ptp:status` SHALL NOT read the container's `stages/opus-recut.json`.

#### Scenario: A declined record renders as a plan-row note

- **WHEN** `stages/opus-recut.json` is well-formed with `kind: "opus-recut"`, `terminalState: "declined"`, and `reason: "opus.xhigh"`
- **THEN** the plan row's notes carry `opus re-cut: declined` with the reason `opus.xhigh`, and the plan status cell is the one the existing derivation gives

#### Scenario: A split record names its opus parent

- **WHEN** `stages/opus-recut.json` resolves to `split` and carries `opusParent: "0106_01_big"`
- **THEN** the plan row's notes carry `opus re-cut: split` and name `0106_01_big`

#### Scenario: An absent or unusable record shows not checked

- **WHEN** `stages/opus-recut.json` is absent, unreadable, not valid JSON, lacks `terminalState`, carries a value outside the `opus-recut` vocabulary, or carries a `kind` other than `"opus-recut"`
- **THEN** the plan row's notes carry `opus re-cut: not checked`, the command does not error, and no file is created or changed

#### Scenario: The note changes no row count and no recommendation

- **WHEN** any `opus-recut` record state is present or absent for a change
- **THEN** the table has the same nine rows in the same order, and the recommendation is the one the existing ladder gives

#### Scenario: A container shows no opus re-cut note

- **WHEN** `/ptp:status 0106_00_x` runs for an epic container whose `stages/` folder holds `opus-recut.json`
- **THEN** the file is not read, and the container's single row carries no opus re-cut note

### Requirement: Status notes show the recorded model and effort

When a stage record that `/ptp:status` renders resolves to a terminal state and carries a usable `dispatch`, the notes that show that record SHALL add `ran at <model>/<effort>`.  For a review record they SHALL name each entry as `<key>=<model>/<effort>`.

An absent or unusable `dispatch` SHALL add nothing and SHALL NOT be an error.  An unusable entry SHALL be dropped on its own.  The note SHALL NOT change any status cell or the recommendation.

#### Scenario: A review row names both reviewers' values

- **WHEN** `stages/plan.json` is well-formed and its `dispatch` holds `ptp` at `opus` / `high` and `codex` at `gpt-6-astra` / `high`
- **THEN** the plan review row's notes carry `ran at ptp=opus/high, codex=gpt-6-astra/high`

#### Scenario: The apply and archive rows name their run

- **WHEN** `stages/apply.json` or `stages/archive.json` resolves and carries `"dispatch": {"model": "sonnet", "effort": "medium"}`
- **THEN** that record's note carries `ran at sonnet/medium`, and the apply cells still come from the checkbox tally

#### Scenario: An old record renders as before

- **WHEN** a record has no `dispatch`
- **THEN** its row renders exactly as it did without this field, with no placeholder

### Requirement: The brainstorm and plan rows note their authoring run

`/ptp:status` SHALL read `stages/brainstorm-run.json` beside the `brainstorm.md` its brainstorm row shows, and `stages/plan-run.json` in the folder the table is rendered from.

A record that resolves SHALL add one note to its row, `brainstorm run: completed` or `plan run: completed`, followed by `, ran at <model>/<effort>` when it carries a usable `dispatch`.  Unknown SHALL add nothing.

A note SHALL change no status cell, other row or recommendation.

#### Scenario: Both notes render

- **WHEN** both records resolve and carry `dispatch` `opus` / `high`
- **THEN** the two rows' notes carry `brainstorm run: completed, ran at opus/high` and `plan run: completed, ran at opus/high`, and the table keeps its nine rows

#### Scenario: A record without usable values still shows its state

- **WHEN** `stages/plan-run.json` resolves but its `dispatch` is absent or unusable
- **THEN** the plan row's notes carry `plan run: completed` with no `ran at` part and no error

#### Scenario: A container brainstorm's note comes from the container

- **WHEN** a story has no `brainstorm.md` and its brainstorm row shows the container's
- **THEN** the note is read from the container's `stages/brainstorm-run.json`

#### Scenario: A story's own brainstorm never borrows the container's record

- **WHEN** a story holds its own `brainstorm.md` without a `brainstorm-run` record, and its container holds one
- **THEN** the brainstorm row carries no `brainstorm run:` note

#### Scenario: An older change shows no note

- **WHEN** neither record exists, or one is malformed
- **THEN** that row renders with no such note and no error
