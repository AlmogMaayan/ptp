# backlog — delta for `0046_01_status-enum-and-default-columns`

The definitional half: the enum, the ready-set predicate, the transition table, and the repair rule.

**Scope note.** Every requirement below is one this slice's three owning skills define. Requirements of
this capability that describe a **consumer's** use of `pending` — `/ptp:backlog-add`'s creation, the
pre-dispatch snapshot's ready-set remark, the creation-orphan repair, and the status commit's option
selection — are deliberately **not** touched here; they belong to `0046_02_ready-split-consumer-alignment`
and are enumerated in `proposal.md > Deliberate residue for later slices`.

## MODIFIED Requirements

### Requirement: The view withholds the ready set exactly when a runner would refuse to act

`/ptp:backlog` SHALL display a ready set only when the backlog is free of both fatal and structural
validation problems. When any such problem is present, the ready set SHALL be **withheld** and the
defect named in its place, so that the view can never present a ready set that a backlog runner would
refuse to consume.

One condition of an otherwise valid file SHALL NOT be reported as a defect: **an empty backlog** (no
entries at all) SHALL be reported as a no-op, naming how entries are added.

**Blocked-predecessor starvation SHALL NOT be reported, defined, or named**, and neither SHALL
structural starvation. Both remain unsatisfiable because no dependency graph exists, and retaining
either would leave the view describing a state it can never render.

**An empty ready set SHALL NOT be taken to mean that no un-run work remains.** On a file free of fatal
and structural problems the ready set is exactly the `ready` entries, so an empty ready set means no
`ready` entry remains — while any number of `backlog` entries may be present. That state SHALL be
recognized as a **deliberate triage state**, entered by a human deferring or never promoting an entry and
exited by a human promoting one, and SHALL NOT be classified as a starvation cause, reported as a defect,
or given a problem code. The pre-split implication *empty ready set ⇒ no un-run work* SHALL NOT be
relied on by any artifact.

#### Scenario: A structural problem withholds the ready set

- **WHEN** `/ptp:backlog` runs against a backlog carrying a `malformed-entry` on an entry's `status`
- **THEN** no ready set is displayed, and the defect is named in its place

#### Scenario: An empty ready set means no ready entries remain

- **WHEN** the backlog validates cleanly and no entry has status `ready`
- **THEN** the ready set section reports zero ready entries without classifying any starvation cause,
  because no `ready` entry can be waiting on anything

#### Scenario: An empty ready set alongside backlog entries is not a defect

- **WHEN** the backlog validates cleanly, holds several `backlog` entries, and holds no `ready` entry
- **THEN** the ready set is empty, no problem code is raised, no starvation cause is named, and the state
  is treated as a deliberate triage state rather than as an empty backlog

#### Scenario: An empty backlog is a no-op rather than a defect

- **WHEN** `/ptp:backlog` runs against a valid backlog holding no entries
- **THEN** it reports the empty backlog as a no-op and names how entries are added

### Requirement: The backlog status transition table is enforced on every edit

`/ptp:backlog-edit` SHALL permit only the user-performed rows of the status transition table:
`in-progress` → `blocked` | `ready` via the recovery gate, `blocked` → `ready`, any → `cancelled`,
`cancelled` → `ready`, `backlog` → `ready`, and `ready` → `backlog`.

`cancelled` → `ready` SHALL be **unconditional**. The revival refusal that previously gated it was keyed
on entries listing the target in `dependsOn`, and both of its bypasses were edge operations; with no
dependency graph no entry can depend on a cancelled one, so there is no ordering inversion to refuse.
This SHALL be stated rather than left to be inferred from the mere absence of a refusal requirement.
Revival SHALL land on `ready` rather than on `backlog`, preserving the pre-split behavior in which a
revived entry re-enters the run queue; deferring it afterwards is one further edit through the
`ready` → `backlog` row.

The `backlog` → `ready` and `ready` → `backlog` rows SHALL be **unconditional and carry no guard**.
Neither endpoint implies a run attempt: **no writer of this contract produces a `backlog` or `ready`
entry holding a non-null `runBaseline`** — the runner writes the baseline only in the same write as
`in-progress`, and every settling edit clears it **before** the settling status commit — so there is
nothing to reconcile and no prior attempt to acknowledge.

That state SHALL NOT be asserted to be impossible. A **hand edit on the board** can produce it, as it can
produce any shape the board's fields admit. This version SHALL add **no** guard, gate, or trigger for it:
the gate's trigger set SHALL remain exactly the two the recovery contract already enumerates —
`in-progress` with a status-changing instruction, or a non-null `runBaseline` under an
unset-or-out-of-enum-status repair — and rows 9 and 10 SHALL leave such an entry's `runBaseline`
untouched. This is the treatment the pre-split rows into the runnable state already gave the same
hand-edited shape, so the split SHALL introduce no new exposure, and this SHALL be stated rather than
left to inference.

It SHALL refuse every runner-only row — `ready` → `in-progress`, `in-progress` → `done`, and
`in-progress` → `blocked` other than as a recovery disposition — naming the row and its performer.

It SHALL refuse every transition absent from the table. **`backlog` → `in-progress` SHALL be named first
among those refusals**, because a backlog runner takes only `ready` entries and that separation is the
whole purpose of the split. The refusal list SHALL also include `backlog` → `done`, `ready` → `done`,
`done` → `ready`, `done` → `backlog`, `done` → `in-progress`, `cancelled` → `done`, `cancelled` →
`blocked`, `cancelled` → `backlog`, and `blocked` → `backlog`.

**No row of the table SHALL write `in-review` and no row other than `any` → `cancelled` SHALL leave it**,
and no performer SHALL be named for it in this version. Every requested transition into or out of
`in-review`, other than a cancellation, SHALL be refused as absent from the table. The table SHALL carry
an in-place note stating that `in-review` has no performer yet, that it is reachable only by a hand edit
on the board or by the unset/out-of-enum repair, and that its transitions land in a later change.

The table contains row 8, `blocked` → `done`, performed only by `/ptp:backlog-continue` and only as the
direct, same-invocation result of that command's own bare-flow `/ptp:review-full` → `/ptp:archive`
sequence converging for every change-epic prefix recorded in the entry's `changeEpics`. Row 8 grants
`/ptp:backlog-edit` **no new capability**: `/ptp:backlog-edit` SHALL continue to refuse `blocked` →
`done` unconditionally in every case, naming it as row 8 rather than as a transition absent from the
table.

The table SHALL hold **ten** rows. The two new rows SHALL be **appended as rows 9 and 10**, and rows 1
through 8 SHALL keep their existing numbers, so that every existing citation of a row by number — in this
capability, in the backlog skills, and in the backlog commands — remains correct without amendment. The
table SHALL NOT be renumbered into pipeline order.

`done` → `cancelled` SHALL be permitted and unconditional: the table's "any → `cancelled`" row names
`blocked` and stale `in-progress` as its only gated sources.

A requested status write that would leave the status unchanged SHALL be refused as a no-op rather than
reported as success.

#### Scenario: A runner-only transition is refused

- **WHEN** an edit requests `ready` → `in-progress` or `in-progress` → `done`
- **THEN** the command refuses, naming the transition table row and stating that `/ptp:backlog-run`
  performs it

#### Scenario: A backlog entry cannot be started

- **WHEN** an edit requests `backlog` → `in-progress`
- **THEN** the command refuses, because no such row exists and a backlog runner takes only `ready`
  entries

#### Scenario: Promoting and deferring are both permitted and unguarded

- **WHEN** an edit requests `backlog` → `ready`, or `ready` → `backlog`, on an entry with a null
  `runBaseline`
- **THEN** the transition is permitted with no acknowledgement, no disposition, and no gate

#### Scenario: A hand-edited baseline on a ready entry does not gate a deferral

- **WHEN** a hand edit leaves a `ready` entry holding a non-null `runBaseline` and an edit requests
  `ready` → `backlog`
- **THEN** the transition is permitted with no gate and no disposition, and `runBaseline` is left exactly
  as it was, this being the same treatment the pre-split rows gave the same hand-edited shape

#### Scenario: Reviving a cancelled entry is never refused and lands on ready

- **WHEN** an edit requests `cancelled` → `ready` on an entry while other entries are `in-progress` or
  `done`
- **THEN** the transition is permitted with no refusal, no bypass, and no acknowledgement, and the entry
  lands in `ready` rather than in `backlog`

#### Scenario: A transition into in-review is refused in this version

- **WHEN** an edit requests `in-progress` → `in-review`
- **THEN** the command refuses as for a transition absent from the table, and the table's note records
  that `in-review` has no performer yet

#### Scenario: Existing row numbers survive the addition

- **WHEN** any artifact cites row 1, row 4, or row 8 of the transition table after this change
- **THEN** the citation still names `ready` → `in-progress`, the recovery row, and `blocked` → `done`
  respectively, the two new rows having been appended as 9 and 10

#### Scenario: Transition legality is checked before the recovery gate

- **WHEN** an edit asks to mark a **stale** `in-progress` entry `done`
- **THEN** the refusal names the illegal transition and the never-`done` rule, and does **not** instead
  print the availability table, because no disposition could satisfy the request

#### Scenario: A transition absent from the table is refused

- **WHEN** an edit requests `done` → `ready`
- **THEN** the command refuses, because no such row exists

#### Scenario: `/ptp:backlog-edit` still refuses `blocked → done` after row 8 lands

- **WHEN** a user instructs `/ptp:backlog-edit <id>` to set a `blocked` entry's status to `done`, even
  after `/ptp:backlog-continue` (row 8) exists
- **THEN** the command refuses, naming the transition as row 8, owned exclusively by
  `/ptp:backlog-continue`

### Requirement: Resetting a blocked entry retains the prior attempt and requires acknowledgement

A `blocked` → `ready` reset SHALL retain the entry's `changeEpics` in full — never clearing, pruning, or
relabelling them — and SHALL require the instruction to carry an acknowledgement that the prior attempt's
unconverged slices have been resolved, either by finishing their review via `/ptp:review-full` or by
abandoning the folders. An instruction that does not carry the acknowledgement SHALL be refused, and the
refusal SHALL list the retained `changeEpics` ids.

The acknowledgement SHALL be report-time only. This version SHALL persist no "prior attempt resolved"
field, no attempt id, no attempt boundary, and no per-attempt grouping of `changeEpics`. The report SHALL
name the carried-over ids so a later `done` is never mistaken for a clean slate.

The reset SHALL perform no `runBaseline` step, because a `blocked` entry's baseline was already cleared
by the runner's terminal write.

There SHALL be no `blocked` → `backlog` row. A user who wants a blocked entry off the run queue performs
the acknowledged reset to `ready` and then defers it through the `ready` → `backlog` row, so the
acknowledgement can never be bypassed by choosing a different destination.

#### Scenario: A bare reset of a blocked entry is refused

- **WHEN** a `blocked` entry holding `changeEpics` ids is reset without an acknowledgement
- **THEN** the command refuses and lists the retained ids

#### Scenario: The reset never prunes the prior attempt's ids

- **WHEN** an acknowledged reset succeeds
- **THEN** every `changeEpics` id is still present with its attribution unchanged, and the report names
  them

#### Scenario: A blocked entry cannot be deferred straight to backlog

- **WHEN** an edit requests `blocked` → `backlog`
- **THEN** the command refuses as a transition absent from the table, and the acknowledged reset to
  `ready` followed by a deferral remains the only route

### Requirement: Cancelling a blocked or stale in-progress entry carries the same guard

Cancelling a `backlog` entry, a `ready` entry, or a `done` entry SHALL be unconditional.

Cancelling a `blocked` entry SHALL require the identical acknowledgement that a `blocked` → `ready` reset
requires. The retained `changeEpics` and `attributionWarnings` SHALL survive the cancellation unchanged,
and no `runBaseline` step is performed.

Cancelling a stale `in-progress` entry SHALL require the identical acknowledgement, SHALL additionally
run the full recovery machinery — reconcile against `runBaseline`, require a disposition from the
availability table — and **SHALL clear `runBaseline` in the same write *group*, dispatched as a payload
write before the `cancelled` commit**. The clear is mandatory because `cancelled` is terminal and
`/ptp:backlog-run` never takes a `cancelled` entry, so a baseline left set could never be cleared by any
later writer.

**The clear SHALL NOT be dispatched after the commit.** Committing `cancelled` first and clearing
afterwards would, on a partial failure, leave a terminal entry holding a baseline no writer could ever
clear. Dispatching the clear first instead leaves, on a partial failure, an entry still `in-progress`
with a null baseline, which remains gated and on which the cancellation guard **re-applies in full** — its
acknowledgement included — on the next attempt. The operation SHALL report that residual per the
settling-edit report obligation.

When the post-reconciliation state falls on the availability table's ungated first row — no `changeEpics`
ids and no `attributionWarnings` — **no disposition SHALL be required and none SHALL be offered**. The
cancellation SHALL proceed on the acknowledgement alone and SHALL still clear `runBaseline` before the
commit. An entry SHALL never be uncancellable for want of a disposition the table does not offer it.

In a cancellation edit the disposition SHALL govern the `changeEpics` outcome while the cancellation
governs the status, and **`rerun anyway` SHALL NOT be offered**.

#### Scenario: A backlog entry is cancelled unconditionally

- **WHEN** an edit cancels an entry whose status is `backlog`
- **THEN** the cancellation succeeds with no acknowledgement and no disposition, exactly as for a `ready`
  entry

#### Scenario: Cancelling a stale entry clears the baseline first

- **WHEN** a stale `in-progress` entry is cancelled with a valid disposition and acknowledgement and
  every dispatch lands
- **THEN** the entry ends `cancelled` with `runBaseline` null, the clear having been dispatched before the
  `cancelled` commit

#### Scenario: A partial cancellation never strands a terminal entry with a baseline

- **WHEN** the baseline clear lands and the `cancelled` commit does not
- **THEN** the entry is still `in-progress` with a null baseline, remains gated, and the report states
  that the cancellation guard re-applies in full on the next attempt

#### Scenario: An empty stale entry can still be cancelled

- **WHEN** a stale `in-progress` entry whose reconciliation yields no `changeEpics` ids and no
  `attributionWarnings` is cancelled with the acknowledgement
- **THEN** the cancellation succeeds without a disposition, and `runBaseline` is cleared before the commit

### Requirement: The reconciliation gate offers only the dispositions the availability table allows

An ordinary reset of a stale `in-progress` entry SHALL be refused while the entry holds **any**
`changeEpics` id — whatever its attribution — **or** any undispositioned `attributionWarnings` entry. The
gate SHALL be keyed on "ids exist" rather than "unconfirmed ids exist", because the runner writes
`changeEpics` before the status write and a crash in that window leaves an entry carrying only
`terminal-report` ids.

Calling an id **confirmed** when its attribution is `terminal-report` or `user-confirmed-reconciliation`
and **provisional** when it is `folder-diff-unconfirmed`, the dispositions offered SHALL be determined by
the post-reconciliation state:

| Entry holds | Gate | Dispositions offered |
|---|---|---|
| no `changeEpics` ids and no `attributionWarnings` | none | ordinary reset — nothing to reconcile |
| `attributionWarnings` only | gated | **promote** or **dismiss**, per warned prefix |
| provisional ids only | gated | **claim**, **disown**, **rerun anyway** |
| any confirmed id, alone or alongside provisional ones | gated | **claim**, **rerun anyway** — **`disown` withheld** |

The disposition outcomes SHALL be exactly: **claim** — only `folder-diff-unconfirmed` ids relabelled to
`user-confirmed-reconciliation`, every already-confirmed id keeping its attribution unchanged; status →
`blocked`. **disown** — only `folder-diff-unconfirmed` ids dropped, every confirmed id retained with its
attribution unchanged; status → `ready`. **rerun anyway** — every id retained and none relabelled; status
→ `ready`, with the duplication acknowledged in the report. **promote** (per warned prefix) — the prefix
removed from `attributionWarnings` and appended to `changeEpics` as `user-confirmed-reconciliation`, or,
if already present there, the warning still removed and the existing element left with its attribution
unchanged and never appended a second time. **dismiss** (per warned prefix) — the prefix removed from
`attributionWarnings` and not added to `changeEpics`.

**No disposition SHALL land an entry in `backlog`.** A disposition that returns an entry to the run queue
restores the state the runner took it from, and the runner takes only `ready` entries; landing recovery in
`backlog` would silently demote work a human had already promoted.

`attributionWarnings` SHALL be dispositioned in the same edit in every gated row. When an id disposition
and warning dispositions are combined, the resulting status SHALL be: `blocked` for **claim** with any
warning disposition; `ready` for **rerun anyway** with any warning disposition; `ready` for **disown**
with `dismiss` only; `blocked` for a warnings-only entry when any `promote` is present, `ready` when all
are `dismiss`. **disown** combined with any **promote** SHALL be refused as self-contradictory.

**Every edit that settles a stale `in-progress` entry — any disposition, the ungated reset of the first
table row, and a cancellation — SHALL clear `runBaseline` in the same write *group*, dispatched as a
payload write **before** the settling `status` commit.** The enumeration SHALL remain complete. The clear
SHALL NOT be deferred to a later invocation, and the settling `status` write SHALL NOT be dispatched
before it.

Where the clear lands and the commit does not, the entry is left `in-progress` with a null `runBaseline`
— the residual the ordered write sequence accepts — and the operation SHALL report it per the
settling-edit report obligation: that the baseline was cleared and no transition was committed, the
cleared value verbatim, that a re-issued identical instruction converges while reconciliation will not
re-run, and that the entry remains gated.

An instruction against a gated entry that does not unambiguously name a disposition the table offers for
that entry SHALL be refused, and the refusal SHALL print the offered dispositions.

#### Scenario: Disowning a recovered entry returns it to ready

- **WHEN** the user disowns the recovered folders on a stale entry holding only provisional ids
- **THEN** the provisional ids are dropped and the entry's status becomes `ready`, not `backlog`

#### Scenario: Settling a stale entry clears the baseline before it commits

- **WHEN** any settling edit — an ungated reset, a disposition, or a cancellation — is applied to a stale
  entry and every dispatch lands
- **THEN** `runBaseline` is null and the status is the settled one, the clear having been dispatched
  before the commit

#### Scenario: A partial settle leaves the accepted residual and reports it

- **WHEN** the baseline clear lands and the settling status commit does not
- **THEN** the entry is `in-progress` with a null `runBaseline`, and the report names the cleared value
  verbatim, states that no transition was committed, and states that the entry remains gated

#### Scenario: A terminal-report-only stale entry is still gated

- **WHEN** an ordinary reset is requested for a stale entry whose `changeEpics` ids are all
  `terminal-report`
- **THEN** the reset is refused and the offered dispositions are **claim** and **rerun anyway**

### Requirement: The backlog entry model is a versioned document read tolerantly from the store

The backlog document SHALL be, in memory, an object with exactly two recognized top-level keys:
`version` (an integer, `1` in this version) and `epics` (an array of entry objects, possibly empty).

Each entry object SHALL support exactly these ten recognized fields, in this canonical order: `id`,
`title`, `description`, `status`, `changeEpics`, `attributionWarnings`, `runBaseline`, `createdAt`,
`updatedAt`, `notes`.

- `id` SHALL be the **board item's node id**, an opaque string carrying no ptp-defined format.
- `title` SHALL be a non-empty string; `description` and `notes` SHALL be strings.
- `status` SHALL be one of **seven** values, in this canonical order: `backlog`, `ready`, `in-progress`,
  `in-review`, `done`, `blocked`, `cancelled`. The first five SHALL be the **pipeline** values and the
  last two SHALL be **auxiliary** values that are not pipeline stages. `pending` SHALL NOT be a value of
  this enum.
- `changeEpics` SHALL be an array of objects `{ id, attribution }`, where `id` is a 4-digit ptp
  change-epic prefix as a string and `attribution` is exactly one of `terminal-report`,
  `folder-diff-unconfirmed`, or `user-confirmed-reconciliation`. Ids SHALL be unique within the array.
- `attributionWarnings` SHALL be an array of 4-digit change-epic prefixes as strings.
- `runBaseline` SHALL be either `null` or an array of 4-digit change-epic prefixes as strings.
- `createdAt` and `updatedAt` SHALL each be either `null` or an ISO-8601 UTC instant string.

**`backlog` SHALL mean accepted but not yet ready to run, and `ready` SHALL mean ready to run.** The two
SHALL be the split of the single value `pending` that preceded them: `ready` SHALL carry every behavior
`pending` carried, and `backlog` SHALL be a state no rule of the previous version could express. The
canonical status order SHALL be the order listed above wherever an artifact enumerates the values.

**`in-review` SHALL be part of the enum and SHALL have no performer in this version.** It is defined here
so that a later change adds behavior without re-opening the schema, the default option table, and the
configuration surface a second time.

Reading SHALL be tolerant. Exactly three fields — `id`, `title`, and `status` — SHALL be required; every
other recognized field MAY have no value in the store and SHALL be supplied **in memory only** with its
empty value (`""` for strings, `[]` for arrays, `null` for `runBaseline`, `createdAt`, and `updatedAt`).
An absent required field SHALL be reported as a validation problem and SHALL NOT be defaulted. `id`'s
requirement SHALL be satisfied **by construction** — the transport supplies a node id on every item — so
only `title` and `status` SHALL be able to be absent in practice, and this SHALL be stated rather than
left to inference.

A value of the wrong type, an out-of-enum `status`, or a malformed `attribution` or change-epic prefix
SHALL be reported as a validation problem and SHALL NOT be coerced to a valid value. A malformed `id`
SHALL NOT be among these conditions, a node id being unable to be malformed from ptp's perspective.

The fields `dependsOn`, `dependencyEvidence`, and `dependencyRejected` SHALL NOT be recognized fields of
the entry model, in the store or anywhere else. Data carrying one of those names SHALL be handled by the
unrecognized-data rule alone — preserved with its complete value, never reported as a validation problem,
and never read by any rule of this capability.

Data the entry model does not recognize SHALL be preserved with its name and its complete value, at every
recognized object scope, SHALL NOT be dropped, and SHALL NOT be reported as a validation problem.

#### Scenario: An entry supplying only the required fields is read without complaint

- **WHEN** an entry supplies only `title` and `status`, its `id` being the item's node id
- **THEN** the reader supplies the remaining recognized fields' empty values in memory, reports no
  validation problem, and writes nothing to the store

#### Scenario: An entry missing a required field is reported, not defaulted

- **WHEN** an entry has no readable `status`
- **THEN** a validation problem naming the entry and the missing field is reported, and no default status
  is assumed for it

#### Scenario: A stored `pending` status is out of enum

- **WHEN** an entry's `status` reads `pending`
- **THEN** a `malformed-entry` on `status` is raised, the value is not coerced to `ready` or to `backlog`,
  and the entry is repairable through `/ptp:backlog-edit`

### Requirement: The ready set and its deterministic order are defined once over the produced document

The `ptp-backlog` skill SHALL define the ready set and its order, and any backlog runner SHALL reference
that definition rather than restating it.

An entry SHALL be **ready** when its `status` is `ready`. The ready set SHALL be the `ready` entries
ordered by the canonical order — `createdAt` ascending, entries with an unusable stamp last, node id
ascending as the final tie-break. There SHALL be no dependency predicate, no satisfaction table over
another entry's status, and **no topological pass**. The definition SHALL NOT be described as a relaxed
dependency filter, and SHALL NOT be described as a dependency conjunct evaluated and vacuously satisfied
over an empty edge set.

**An entry whose status is `backlog` SHALL NOT be ready**, whatever its age, its position in the canonical
order, or the emptiness of the ready set. The predicate SHALL remain a single equality on `status` and
SHALL NOT gain a second disjunct, a fallback to `backlog` when no `ready` entry exists, or any
promotion performed by a reader.

The order SHALL be unchanged by the split: the canonical order is computed identically, and only
membership narrows.

No `priority` field SHALL exist, and ordering SHALL read only materialized fields.

Determinism SHALL be claimed over the **produced document** — the document a single read produced — and
SHALL NOT be claimed over the store over time.

#### Scenario: Only ready entries are ready, in creation order

- **WHEN** the backlog holds five entries created in the order A, B, C, D, E whose statuses are `ready`,
  `backlog`, `ready`, `done`, and `in-review`
- **THEN** the ready set is exactly A, C, in that order

#### Scenario: An unattended backlog entry is never promoted by a reader

- **WHEN** the backlog holds only `backlog` entries and no `ready` entry
- **THEN** the ready set is empty, and no entry is promoted, selected, or offered as ready on the ground
  that nothing else is

#### Scenario: Ordering is a pure function of the produced document

- **WHEN** the ready set and its order are computed twice over one document produced by a single read
- **THEN** both computations produce the same entries in the same order, and no guarantee is made about
  two separate reads of the store

## ADDED Requirements

### Requirement: Repairing an unset or out-of-enum status names the values a repair may set

A `status` that is **unset** on the board or **out of enum** SHALL have no *from* row in the transition
table, and an instruction that replaces it with a valid enum value SHALL be a **repair, not a
transition**. The repair SHALL be permitted, the refusal list SHALL NOT reach it, and the report SHALL
name it as a repair, quoting the invalid value found or naming the `Status` as unset.

**The repair MAY set exactly `backlog`, `ready`, `blocked`, or `cancelled`.** It SHALL NOT set
`in-progress` or `in-review`, both being runner-owned outcomes of the transition table, and SHALL NOT set
`done`, which `/ptp:backlog-edit` never writes at any time; requesting any of the three SHALL be refused
naming this rule, so a corrupted `status` is never a back door into a status the table denies.

Every other bound on the repair SHALL be unchanged and SHALL apply identically to an unset `Status`:
with a **null** `runBaseline` the repair is the whole edit; with a **non-null** `runBaseline` the repair
is a settlement and the full recovery machinery applies, including guard 2 in full when the destination
is `cancelled`. Where the destination is `ready` or `blocked` it MUST equal the status the settled
disposition prescribes, and a destination that disagrees SHALL be refused naming both; `cancelled` SHALL
be the single exception, the disposition governing the ids while the cancellation governs the status.
Where the entry falls on the availability table's ungated first row, no disposition prescribes anything
and any permitted destination MAY be repaired to. The settlement SHALL clear `runBaseline` in the same
write and the report SHALL name the value it cleared.

#### Scenario: A repair may not reach a runner-owned or writer-denied status

- **WHEN** a repair of an out-of-enum `status` requests `in-progress`, requests `in-review`, or requests
  `done`
- **THEN** the command refuses naming this rule, and no status is written

#### Scenario: A repair to a permitted status succeeds and is reported as a repair

- **WHEN** an entry whose `Status` is unset and whose `runBaseline` is null is repaired to `backlog`
- **THEN** the write succeeds, and the report names it as a repair rather than as a transition, stating
  that the `Status` was unset

#### Scenario: A repair over a live baseline is a settlement

- **WHEN** an entry whose `status` is out of enum holds a non-null `runBaseline` and is repaired to
  `ready`
- **THEN** reconciliation runs, a disposition from the availability table is required, the destination
  must equal the one the settled disposition prescribes, and `runBaseline` is cleared in the same write
