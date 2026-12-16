# backlog — delta for `0079_01_backlog-planned-status`

Adds the `planned` status — the planning twin of `in-review` — to the enum, the transition table, the
repair rule, and `/ptp:backlog-edit`'s refusals. Scope is the `ptp-backlog` contract only; the
`phase:` performers that write and settle `planned` land in `0079_02` and `0079_03`.

## MODIFIED Requirements

### Requirement: The backlog entry model is a versioned document read tolerantly from the store

The backlog document SHALL be, in memory, an object with exactly two recognized top-level keys:
`version` (an integer, `1` in this version) and `epics` (an array of entry objects, possibly empty).

Each entry object SHALL support exactly these ten recognized fields, in this canonical order: `id`,
`title`, `description`, `status`, `changeEpics`, `attributionWarnings`, `runBaseline`, `createdAt`,
`updatedAt`, `notes`.

- `id` SHALL be the **board item's node id**, an opaque string carrying no ptp-defined format.
- `title` SHALL be a non-empty string; `description` and `notes` SHALL be strings.
- `status` SHALL be one of **eight** values, in this canonical order: `backlog`, `ready`,
  `in-progress`, `planned`, `in-review`, `done`, `blocked`, `cancelled`. The first six SHALL be the
  **pipeline** values and the last two SHALL be **auxiliary** values that are not pipeline stages.
  `pending` SHALL NOT be a value of this enum.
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

**`in-review` SHALL mean converged but not yet archived**, and SHALL be written by exactly two rows and
left by exactly two. Those rows SHALL NOT be restated here: they are supplied by the requirements *The
transition table brackets convergence with an `in-review` stage* and *The transition table brackets
planning with a `planned` stage*. `blocked` and `in-review` are the two
statuses `/ptp:backlog-continue` settles, and they are missing different things — **`blocked` is missing
the human verification** and **`in-review` is missing the archive** — a distinction authored by the
`ptp-backlog` skill's `in-review` definition, which this capability cites rather than re-authors. The
value entered the schema, the default option table, and the configuration surface ahead of its behavior,
so neither had to be re-opened when the rows arrived; that ordering is recorded as history and SHALL NOT
be read as a live claim that the value has no performer.

**`planned` SHALL mean plan-converged but not yet applied** — plan and dual review converged, no code
applied — and SHALL be written by exactly one row and left by three, supplied by *The transition table
brackets planning with a `planned` stage* and *`planned` has exactly three outgoing transitions*. It is
the planning twin of `in-review` (missing the apply, where `in-review` misses the archive), and enters
the schema, option table, and transition table ahead of its `phase:plan` / `phase:apply` performers in
`0079_02_backlog-run-phase-token` and `0079_03_backlog-continue-phase-apply`; that ordering is history.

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

#### Scenario: A stored `planned` status is in enum

- **WHEN** an entry's `status` reads `planned` and it is otherwise well-formed
- **THEN** no `malformed-entry` is raised on `status` and the entry renders like any pipeline-status entry

#### Scenario: The entry model states no no-performer clause for `in-review`

- **WHEN** the entry model's `status` prose is read
- **THEN** `in-review` is defined as converged but not yet archived, written by two rows and left by two
  which it cross-references rather than restates, and no sentence of it asserts the value has no performer

### Requirement: Repairing an unset or out-of-enum status names the values a repair may set

A `status` that is **unset** on the board or **out of enum** SHALL have no *from* row in the transition
table, and an instruction that replaces it with a valid enum value SHALL be a **repair, not a
transition**. The repair SHALL be permitted, the refusal list SHALL NOT reach it, and the report SHALL
name it as a repair, quoting the invalid value found or naming the `Status` as unset.

**The repair MAY set exactly `backlog`, `ready`, `blocked`, or `cancelled`.** It SHALL NOT set
`in-progress`, `planned`, or `in-review`, all three being runner-owned outcomes of the transition table,
and SHALL NOT set `done`, which `/ptp:backlog-edit` never writes at any time; requesting any of the four
SHALL be refused naming this rule, so a corrupted `status` is never a back door into a status the table
denies. `planned` is excluded like `in-review`: `in-progress` → `planned` is a runner-only row, so
repairing to `planned` would forge a `/ptp:full-plan` convergence.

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

- **WHEN** a repair of an out-of-enum `status` requests `in-progress`, requests `planned`, requests
  `in-review`, or requests `done`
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
unset-or-out-of-enum-status repair — and the `backlog` → `ready` and `ready` → `backlog` rows SHALL
leave such an entry's `runBaseline` untouched. This is the treatment the pre-split rows into the
runnable state already gave the same hand-edited shape, so the split SHALL introduce no new exposure,
and this SHALL be stated rather than left to inference.

It SHALL refuse every runner-only row — `ready` → `in-progress`, `in-progress` → `in-review`,
`in-progress` → `planned`, and `in-progress` → `blocked` other than as a recovery disposition — naming
the row and its performer.

It SHALL refuse every transition absent from the table. **`backlog` → `in-progress` SHALL be named first
among those refusals**, because a backlog runner takes only `ready` entries and that separation is the
whole purpose of the split. The refusal list SHALL also include `backlog` → `done`, `ready` → `done`,
`done` → `ready`, `done` → `backlog`, `done` → `in-progress`, `cancelled` → `done`, `cancelled` →
`blocked`, `cancelled` → `backlog`, and `blocked` → `backlog`.

**`in-review` SHALL be written by exactly two rows and left by exactly two.** `in-progress` →
`in-review` is a runner-only row performed by `/ptp:backlog-run` and `planned` → `in-review` by
`/ptp:backlog-continue` under `phase:apply`; `in-review` → `done` is a guarded row
performed by `/ptp:backlog-continue`; and `in-review` → `cancelled` is the existing unconditional
any → `cancelled` row, ungated from this source. `/ptp:backlog-edit` SHALL perform only the
cancellation, and SHALL refuse every other transition into or out of `in-review`. This supersedes the
inherited clause under which no row wrote `in-review` and no performer was named for it.

The table contains the two guarded rows `blocked` → `done` and `in-review` → `done`, performed only by
`/ptp:backlog-continue` and only as the direct, same-invocation result of that command's own bare-flow
`/ptp:review-full` → `/ptp:archive` sequence converging for every change-epic prefix recorded in the
entry's `changeEpics`. Those rows grant `/ptp:backlog-edit` **no new capability**: `/ptp:backlog-edit`
SHALL continue to refuse `blocked` → `done` and `in-review` → `done` unconditionally in every case,
naming each as a row owned by `/ptp:backlog-continue` rather than as a transition absent from the
table.

The table SHALL hold **fourteen** rows: the single row from `in-progress` straight to `done` is replaced
by `in-progress` → `in-review` and `in-review` → `done`, and the `#` column stays sequential across
that insertion, so every row after it moves by one. No row SHALL be renumbered or reordered by hand,
and the table SHALL NOT be renumbered into pipeline order. Because a row number in prose is unreliable
across that insertion, **every citation of a row SHALL name its from → to pair rather than its
number**, in this capability, in the backlog skills, and in the backlog commands alike.

`done` → `cancelled` SHALL be permitted and unconditional: the table's "any → `cancelled`" row names
`blocked` and stale `in-progress` as its only gated sources.

A requested status write that would leave the status unchanged SHALL be refused as a no-op rather than
reported as success.

#### Scenario: A runner-only transition is refused

- **WHEN** an edit requests `ready` → `in-progress` or `in-progress` → `in-review`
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

#### Scenario: A transition into in-review is refused

- **WHEN** an edit requests `in-progress` → `in-review`
- **THEN** the command refuses as for a runner-only row, naming `/ptp:backlog-run` as its performer

#### Scenario: Rows are cited by their from → to pair

- **WHEN** any artifact cites a row of the transition table after this change
- **THEN** it names the row's from → to pair — `ready` → `in-progress`, the recovery row, or
  `blocked` → `done` — rather than a number the insertion of the two `in-review` rows has moved

#### Scenario: Transition legality is checked before the recovery gate

- **WHEN** an edit asks to mark a **stale** `in-progress` entry `done`
- **THEN** the refusal names the illegal transition and the never-`done` rule, and does **not** instead
  print the availability table, because no disposition could satisfy the request

#### Scenario: A transition absent from the table is refused

- **WHEN** an edit requests `done` → `ready`
- **THEN** the command refuses, because no such row exists

#### Scenario: `/ptp:backlog-edit` still refuses `blocked → done` after the guarded rows land

- **WHEN** a user instructs `/ptp:backlog-edit <id>` to set a `blocked` entry's status to `done`, even
  after `/ptp:backlog-continue` exists
- **THEN** the command refuses, naming the transition as the `blocked` → `done` row, owned exclusively
  by `/ptp:backlog-continue`

### Requirement: The transition table brackets convergence with an `in-review` stage

The status transition table SHALL carry two rows covering the `in-review` stage that
`0046_01_status-enum-and-default-columns` introduced without a performer:

| From → To | Trigger | Performer |
|---|---|---|
| `in-progress` → `in-review` | the epic's `/ptp:full` converged — every slice in `ptp-full-apply`'s `processed` bucket — written **before** any archive or deploy, of which the runner performs neither | `/ptp:backlog-run` |
| `in-review` → `done` | every change-epic prefix recorded in `changeEpics` settled by this same `/ptp:backlog-continue` invocation's own review-full → archive sequence | `/ptp:backlog-continue` |

These two rows SHALL **replace** the table's single `in-progress` → `done` row. That row SHALL NOT
survive in the table, and no writer SHALL perform it. Consequently `/ptp:backlog-run` SHALL write
`done` **nowhere**, and the runner-only rows the table assigns to it SHALL be exactly
`ready` → `in-progress`, `in-progress` → `in-review`, `in-progress` → `planned`, and
`in-progress` → `blocked`.

The table SHALL state, once, why the split exists: `in-review` is the resting state of a **converged
but not yet archived** epic, `/ptp:backlog-run` performing no archive and no deploy, so the epic's
change folders are still under `openspec/changes/` and its code still uncommitted when the runner
finishes with it. The split SHALL be justified as preserving the invariant that **`/ptp:backlog-run`
never writes `done` for work it did not archive**, and as collapsing `done` to the single meaning
**archived**.

Rows SHALL be cited by their **from → to pair**, never by number, this change being applied over a
table whose numbering `0046_01` has already changed.

No surviving sentence of the owning contract SHALL define `done` as the runner's convergence outcome or
name `done` as a value the runner writes or clears on. Where the contract previously defined `done` as
*every slice landed in `processed`*, that definition SHALL attach to **`in-review`**, `done` requiring
in addition the archive that only `/ptp:backlog-continue` performs. The rule that **recovery never
yields `done`** SHALL be unchanged in force and SHALL extend to `in-review`: a recovered entry can prove
neither the convergence nor the archive, so it has a path to neither value.

The guard governing `blocked` → `done` SHALL be **widened** to govern `in-review` → `done` as well
rather than duplicated. Its predicate SHALL become: the entry's `status` is `blocked` **or**
`in-review` and its `changeEpics` is non-empty, **and** the write happens in the same
`/ptp:backlog-continue` invocation whose bare flow has just settled every prefix in `changeEpics` —
each run through `/ptp:review-full` to its convergence gate and then `/ptp:archive` successfully, or
found already absent from `openspec/changes/`. **One** write shape SHALL serve both sources, unchanged:
set `status: done`, clear `runBaseline` as a payload write, retain `changeEpics` exactly as-is, send no
`updatedAt`, in one write group whose commit is `done`. The guard SHALL state what distinguishes the
two sources — from `blocked` the proof supplies the convergence the run never had; from `in-review` it
supplies the archive the runner is forbidden to perform — and SHALL keep its rule that the row is
**never available as a standalone disposition**, `/ptp:backlog-edit` having no review-full/archive
machinery and therefore being unable to satisfy it from **either** source.

If any prefix fails to settle, **no** transition SHALL occur and the entry SHALL remain in its
**existing** status — `blocked` or `in-review` — with `changeEpics` unchanged.

#### Scenario: A converged epic lands on `in-review`, not `done`

- **WHEN** `/ptp:backlog-run`'s `/ptp:full` converges for an epic it took
- **THEN** the runner commits `status: in-review`, and no writer has written `done` for that epic

#### Scenario: The settling command reaches `done` from `in-review`

- **WHEN** `/ptp:backlog-continue`'s bare flow drives `/ptp:review-full` to convergence and
  `/ptp:archive` successfully for every prefix in an `in-review` entry's `changeEpics`
- **THEN** the same invocation writes `status: done` in one write group, clearing `runBaseline` as a
  payload write and retaining `changeEpics`

#### Scenario: A prefix that fails to settle leaves the source status intact

- **WHEN** one of an `in-review` entry's prefixes fails its re-verification
- **THEN** no transition occurs, the entry remains `in-review`, and its `changeEpics` is unchanged

### Requirement: `in-review` is defined as converged-but-not-archived and the no-performer clause is retired

No live sentence of this capability SHALL assert that `in-review` has no performer, is awaiting a
performer, or is defined ahead of behavior that has not shipped. The clause inherited from
`0046_01_status-enum-and-default-columns` — **"`in-review` SHALL be part of the enum and SHALL have no
performer in this version"** — is retired by the MODIFIED entry-model requirement below, which states in
its place that `in-review` is written by exactly two rows and left by exactly two, cross-referenced to
the requirements that supply those rows rather than restating them.

The capability SHALL define `in-review` as **converged but not yet archived**, and SHALL state the
`blocked` / `in-review` distinction in exactly these terms: **`blocked` is missing the human
verification** — its `/ptp:full` did not converge — **and `in-review` is missing the archive**, its
`/ptp:full` having converged while `/ptp:backlog-run` performs neither archive nor commit.

The capability SHALL further state, once, the consequence that distinction has for the automated code
review: an `in-review` epic's code review has **already converged**, every slice having landed in
`ptp-full-apply`'s `processed` bucket for the epic to reach that status, so what `/ptp:backlog-continue`
performs for it is the **archive**, and the review gate is satisfied by **re-proving** the recorded
convergence rather than by re-running the review as a matter of course. It SHALL NOT state that the
review is never re-run: an ineligible marker SHALL leave the unconditional `/ptp:review-full` behavior
exactly as it was.

That distinction SHALL be **authored** in **one** location — the `ptp-backlog` skill's `in-review`
definition, the owner of the status enum and the transition table. Every other artifact of this
repository MAY repeat it, and where it does it SHALL do so **in the owner's terms and with the owner
named**, so that the repetition is an attributed summary rather than a second definition. No other
artifact SHALL introduce a variant framing of the distinction, qualify it, or add an obligation, bound,
or exception the owner does not state. Repeating the sentence with attribution is therefore permitted
and is what the corrected surfaces do; what is forbidden is a **second author**.

Statements that narrate the **history** of the value — that `0046_01` added it to the schema, the default
option table, and the configuration surface with no performer on any row, and that `0046_03` supplied its
two transitions — SHALL be preserved as history and SHALL NOT be read as live claims. This requirement
binds forward-looking prose only.

No transition-table row, guard, refusal, write shape, status value, default option name, or
configuration key SHALL be added, removed, or altered by this requirement. It is a correction of prose.

#### Scenario: The retired clause is absent from the capability

- **WHEN** the `backlog` capability's prose is searched for a clause asserting that `in-review` has no
  performer
- **THEN** no such clause is found in any forward-looking statement, and the entry model instead names
  `in-review` as written by two rows and left by two, cross-referenced to the requirements supplying them

#### Scenario: A reader learns what distinguishes blocked from in-review

- **WHEN** a reader meets the `in-review` value at its definition
- **THEN** they are told it means converged but not yet archived, that `blocked` is missing the human
  verification while `in-review` is missing the archive, and that the epic's automated code review has
  already converged

#### Scenario: The distinction has exactly one author

- **WHEN** every artifact stating the `blocked` / `in-review` distinction is enumerated
- **THEN** exactly one of them authors it — the `ptp-backlog` skill's `in-review` definition — and every
  other states it in the owner's terms with that skill named as authoritative, none of them offering a
  variant framing or an obligation the owner does not state

#### Scenario: The correction claims no behavior change

- **WHEN** the transition table, its guards, the status enum, the default option table, and the
  `backlog.statusOptions` surface are compared before and after this change
- **THEN** they are identical, and no board, entry, or command behaves differently

#### Scenario: Historical narrative is not treated as a live claim

- **WHEN** a sentence recording that `0046_01` introduced `in-review` with no performer on any row is
  read after this change
- **THEN** it is preserved as provenance, is immediately qualified by the change that supplied the
  performers, and is not counted as a violation of this requirement

## ADDED Requirements

### Requirement: The transition table brackets planning with a `planned` stage

The status transition table SHALL carry three appended rows covering the `planned` stage, replacing no
existing row and renumbering none:

| From → To | Trigger | Performer |
|---|---|---|
| `in-progress` → `planned` | `/ptp:backlog-run` under `phase:plan` reached `/ptp:full-plan`'s plan-and-dual-review convergence, written **in place of** `in-progress` → `in-review` for that invocation | `/ptp:backlog-run` |
| `planned` → `in-review` | every prefix in `changeEpics` reached apply-convergence under this `/ptp:backlog-continue phase:apply` invocation's `/ptp:full-apply` | `/ptp:backlog-continue` |
| `planned` → `blocked` | that `phase:apply` sequence did not converge and halted, leaving applied-but-unreviewed code | `/ptp:backlog-continue` |

`in-progress` → `in-review` SHALL remain for the default (`phase:full`) run; `in-progress` → `planned`
is the row a `phase:plan` run writes instead. Rows SHALL be cited by their **from → to pair**, never by
number.

`planned` SHALL be the resting state of a **plan-converged but not yet applied** epic. Its `phase:`
performers are unimplemented: the `in-progress` → `planned` entering performer (`phase:plan`) lands in
`0079_02_backlog-run-phase-token` and the `in-review`/`blocked` settling (`phase:apply`) in
`0079_03_backlog-continue-phase-apply`, so no shipped pipeline path enters or settles `planned` until
then, though `planned` → `cancelled` ships in this slice. This SHALL be the change's RED build state, not
a live no-performer claim.

The rule that **recovery never yields `done`** SHALL be unchanged: a `planned` → `blocked` entry reaches
`done` only via the guarded `blocked` → `done` row, never directly.

#### Scenario: A phase:plan run lands an epic on `planned`, not `in-review`

- **WHEN** `/ptp:backlog-run phase:plan` drives an epic's `/ptp:full-plan` to plan-convergence
- **THEN** the runner commits `status: planned` via `in-progress` → `planned` in place of
  `in-progress` → `in-review`, and no code has been applied

#### Scenario: A phase:apply run settles `planned` to `in-review` or `blocked`

- **WHEN** `/ptp:backlog-continue phase:apply` drives `/ptp:full-apply` over a `planned` entry's prefixes
- **THEN** it writes `planned` → `in-review` on apply-convergence for every prefix, or `planned` →
  `blocked` when the apply sequence halts

### Requirement: `planned` has exactly three outgoing transitions and `/ptp:backlog-edit` refuses all but cancellation

`planned` SHALL have exactly **three** outgoing edges: `planned` → `in-review` and `planned` → `blocked`,
both performed by `/ptp:backlog-continue phase:apply`, and `planned` → `cancelled` through the existing
unconditional any → `cancelled` row. The cancellation SHALL be **ungated** (that row's gated sources are
exhaustively `blocked` and a **stale** `in-progress`; a `planned` entry is neither, its `runBaseline`
null) and `changeEpics` SHALL survive it. `planned` SHALL have exactly **one** incoming edge,
`in-progress` → `planned`, the runner-only row.

**Unlike `in-review`, `planned` SHALL have a `planned` → `blocked` edge**, because its exit
`/ptp:full-apply` can halt mid-apply and leave applied-but-unreviewed code — the residue `blocked`
already records, so the edge gives `blocked` no second meaning (`in-review` forbids it: its `/ptp:full`
already converged, nothing can halt). `planned` → `done`, `planned` → `ready`, `planned` → `backlog`,
and `planned` → `in-progress` SHALL be **absent from the table and refused**; `planned` reaches `done`
only indirectly, never by a direct edge.

`/ptp:backlog-edit` SHALL perform exactly **one** `planned` transition, `planned` → `cancelled`, and
refuse every other: `planned` → `in-review` and `planned` → `blocked` naming `/ptp:backlog-continue`
(no `/ptp:full-apply` machinery); `in-progress` → `planned` as a runner-only row naming
`/ptp:backlog-run`; and the four absent rows above. It restates no table part, citing the owning skill.

#### Scenario: Cancelling a `planned` entry is ungated

- **WHEN** a user instructs `/ptp:backlog-edit` to cancel a `planned` entry
- **THEN** the transition is permitted with no acknowledgement and no reconciliation, and the entry's
  `changeEpics` is retained

#### Scenario: `planned` retains a `blocked` edge that `in-review` lacks

- **WHEN** the outgoing edges of `planned` and of `in-review` are compared
- **THEN** `planned` has `planned` → `blocked` while `in-review` has none, because `phase:apply` can halt
  with applied-but-unreviewed code while a converged `in-review` epic cannot

#### Scenario: The edit command refuses a `planned` settling row

- **WHEN** a user instructs `/ptp:backlog-edit <id>` to set a `planned` entry's status to `in-review`
- **THEN** the command refuses, naming the row and `/ptp:backlog-continue` as its only performer
