# Spec delta — 0042_04_github-projects-write-path-and-wiring — `backlog`

**Capability target.** The existing **`backlog`** capability (`openspec/specs/backlog/spec.md`), which
owns the backlog store contract and the `/ptp:backlog-add` / `/ptp:backlog-edit` contracts this slice
completes.

**Every requirement below is unconditional.** The backlog store is a GitHub Project and nothing else:
there is no second backend, no store abstraction, no capability flag, and no `atomic` declaration. The
ordered write sequence below is **the** write contract, never a substitute for, fallback from, or
exception to an atomic one.

**Sibling ordering.** `0042_01` and `0042_03` also emit onto this capability, and `0042_03` leaves the
writer requirements in a refusing state. Every MODIFIED requirement below is written **self-contained** —
it states the final intended behavior in full — and this change's tasks 1.1, 1.4, 1.7, and 1.8 are
STOP-gated preconditions that reconcile these carry-forwards against the siblings' landed text before
implementation.

## ADDED Requirements

### Requirement: Backlog writes are dispatched in a deterministic ordered sequence with `status` last

Every backlog write SHALL be dispatched as **one operation** — one pre-dispatch snapshot, one write
journal, one ordered sequence, and **at most one** `status` write — through exactly four stages, in this
fixed order:

| Stage | Contents | Applies to |
|---|---|---|
| **W1 — existence** | create the item; capture and retain the item's board node id | creation only |
| **W2 — identity** | write the entry's `id` field | creation only |
| **W3 — payload** | every **remaining** mapped field — every mapped field except `status` and, **on a creation operation only**, except the `id` written at W2 and any field the mapping carries inside the created item's title/body — the subject entry first, in the schema's **canonical field order**, then every other affected entry in ascending numeric backlog id | creation + edit |
| **W4 — commit** | the **single** `status` write | whichever operation writes `status` |

The order SHALL be fixed rather than heuristic, and it SHALL be stated in exactly one place in the shipped
plugin surface.

`status` is written last for one reason, which SHALL be the only justification given: **`status` is the
only field that publishes a transition in the backlog state machine** — it is the field the ready set,
every guard's *from* row, writer eligibility's status checks, and the runner's take all key on to decide
what state an entry is in — so it is written last so that **an entry never advertises a state its
supporting fields do not yet back**. The justification SHALL NOT be overstated: `runBaseline` is
decision-bearing too, and that is the **reason** for the order rather than a counterexample, those fields
being **inputs** a decision procedure consults once it knows the entry's state while `status` **selects**
the procedure.

The two creation-scoped exclusions SHALL be stated as creation-scoped. On an **edit** no W1 and no W2
runs, so a title/body-carried field the edit changes **is** a W3 row, dispatched through the item's
title/body write; reading the exclusion as unconditional would leave such an edit with no planned row at
all and silently drop the user's request.

No mapped field SHALL be planned twice. W1's title/body fields, W2's `id`, W3's remainder, and W4's
`status` SHALL be disjoint and SHALL together cover every mapped field exactly once, per operation kind.

`status` SHALL be an independently writable board field and SHALL NOT be carried in an item's title or
body; otherwise W4 could not exist as a separate stage.

**A mapped field SHALL be the unit of planning and a carrier SHALL be the unit of dispatch.** Several
mapped fields MAY share one writable carrier — the field mapping places `description`, `changeEpics`,
`attributionWarnings`, `runBaseline`, and `notes` on the item **body** — and where they do, every planned
row sharing a carrier SHALL be dispatched as **one** write of that carrier, at the canonical position of
its **earliest** constituent field, and those rows SHALL share that one write's outcome. Each planned row
SHALL additionally record **which carrier write dispatched it**, so rows sharing an outcome visibly share a
cause.

Three consequences SHALL be stated. Fields sharing a carrier **land together or not at all**, so a partial
failure that lands one and not another of them is **unreachable through that carrier**, and no report SHALL
present such a split as a live outcome while the mapping keeps them together. A pre-write check SHALL be run
**per planned field row**, and the halt it triggers SHALL stop the whole **carrier** write, a carrier being
unwritable in part.

**Outcome-sharing SHALL be scoped to the rows the carrier write exists to change.** A carrier SHALL be
dispatched when **any** of its planned rows needs dispatching, and a carrier **all** of whose planned rows
already match SHALL NOT be dispatched at all. A row whose own value **already matched** SHALL be
`skipped-identical` **whatever becomes of the carrier write** — not as an exception to outcome-sharing but
because a failed carrier write leaves the carrier **unchanged**, so that row's value is still its intended
one and it has still reached its intended value. Every **other** planned row of that carrier SHALL take the
carrier write's outcome verbatim, together. The journal SHALL therefore never carry two different verdicts
about whether one physical write happened.

The `runBaseline`-clear ordering rule SHALL be unaffected by this: the clear and the reconciliation appends
share the body carrier, so the clear lands no earlier than the appends **a fortiori**, and what the rule
governs is that the **body** write precedes the **`status`** write, which are genuinely distinct carriers
and genuinely two dispatches.

**A carrier write SHALL be composed from a fresh read of that carrier, never from the snapshot.** That
read SHALL NOT be counted as a third pre-write **check**: nothing is **compared** against it and it grants
no decision, so **no difference can halt on it** — it is the input half of a carrier write's own
read-modify-write, which a store offering no whole-document write forces on any writer touching a
multi-field carrier.

**A compose read that cannot be completed SHALL still halt the operation, and saying so is required:**
*not a check* means *nothing is compared*, never *no failure of it matters*. Without the carrier's current
contents the write cannot be composed at all, and composing from the snapshot instead is precisely the
lost update this rule exists to prevent. So the compose read SHALL be governed by the same transport rule
as the pre-write check's verification read: it **MAY be retried within a bounded budget**, ambiguous or
not, a read being idempotent; and on exhausting that budget the operation SHALL **halt before dispatching
that carrier**, every non-`skipped-identical` row of it SHALL be `not-dispatched`, and the report SHALL
name the carrier whose **compose read** could not be completed — never a difference it did not observe.
The verdict SHALL be `refused` where nothing had been dispatched and `uncommitted-partial` (or its orphan
form) otherwise, exactly as for an incompletable verification read. Where the carrier has a checked planned
row the two reads are the same read, so this rule and the check's own incompletable-read rule describe one
failure and SHALL NOT be applied twice. Because a
carrier write rewrites the **whole** carrier while an operation plans rows only for the fields it changes,
composing from the snapshot would write every **unplanned** constituent of that carrier back at its
snapshot value — `description`, `notes`, unrecognized keys, and any prose the carrier holds — silently
clobbering a concurrent hand edit to it, the pre-write check protecting **planned** rows only. A carrier
write SHALL therefore be composed from a read of that carrier taken immediately before the write — **the
same read the pre-write check of its planned rows uses wherever that carrier has a checked planned row, so
no additional round trip is required there, and one additional read where it has none** (a `description`-
or `notes`-only body edit plans no checked row) — and SHALL apply **only** this operation's planned changes
to it. The two-checked-categories rule SHALL NOT be read as a bound on how many reads an operation
performs; it bounds only which fields are **compared**. Every constituent for which the operation planned no
row SHALL be carried through from that fresh read **verbatim**.

Those carried-through constituents SHALL NOT thereby become checked fields: the operation holds no intended
value for them, so a concurrent edit to one is **preserved**, not detected. This SHALL be recorded as what
makes the inherited unknown-key preservation obligation true **actively** inside a shared carrier, rather
than vacuously as it is for a board field the writer never writes. The residual SHALL remain the
one-round-trip window: the check is a detector, not a lock.

**A carrier SHALL NOT be assumed writable.** A verified one-field-value update and a create accepting a
title and body do **not** establish a path to update an **existing** item's title or body, and the
membership rule admits entries of every content type — draft issue, issue, and pull request — whose title
and body do not all belong to the project item. Where **no** update path exists for a content type, an
entry of that type SHALL be **not writer-eligible**: every writer SHALL refuse it, naming the content type
and the missing mutation, and the runner SHALL NOT take it. No fallback, no partial write, and no
alternative carrier SHALL be invented for it. Where the path exists but mutates the **underlying issue or
pull request** rather than the board item, that consequence SHALL be surfaced in the pre-run blast-radius
announcement, a statement that writes land on a shared board being an understatement of an edit to a real
pull request's body.

#### Scenario: An unplanned field sharing a carrier is preserved, not clobbered

- **WHEN** an operation plans rows only for `changeEpics` and `attributionWarnings`, a human edits the same
  item's `description` after the snapshot, and the body carrier write is dispatched
- **THEN** the body is composed from a read taken immediately before the write, the human's `description`
  is carried through verbatim rather than reverted to the snapshot's value, and no row is journalled for it

#### Scenario: An entry whose body cannot be written is refused, not partially written

- **WHEN** a writer targets an entry whose content type has no path to update its title or body
- **THEN** the write is refused, naming the content type and the missing mutation, the runner does not take
  the entry, and no partial write and no substitute carrier is used

#### Scenario: A creation writes existence, identity, payload, then status

- **WHEN** `/ptp:backlog-add` persists a new entry
- **THEN** the item is created, its `id` is written, its remaining mapped fields are written in canonical
  field order, and `status: pending` is written **last**, as the only `status` write of the operation

#### Scenario: An edit to a title/body-carried field still has a planned row

- **WHEN** an edit changes a field the mapping carries inside the item's title or body
- **THEN** that change is a payload row dispatched through the item's title/body write, and is not
  excluded on the grounds that a creation call would already have written it

#### Scenario: Fields sharing a carrier are dispatched once and share an outcome

- **WHEN** an operation plans rows for `changeEpics`, `attributionWarnings`, and `runBaseline`, all of
  which the mapping carries in the item body
- **THEN** one body write is dispatched at the canonical position of `changeEpics`, all three rows record
  that carrier write and share its outcome, and no report describes one of them as having landed while
  another did not

#### Scenario: The status-last justification appears once

- **WHEN** the shipped skills, commands, and README are inspected
- **THEN** the "`status` is the only field that publishes a transition" justification appears in exactly
  one place and is cited everywhere else

### Requirement: The status-commit invariant replaces atomicity

No `status` write SHALL be dispatched until every payload row of the operation has **reached its intended
value**, which SHALL mean its outcome is `landed`, `landed (verified by re-read)`, **or
`skipped-identical`**. The invariant SHALL forbid committing over a payload row whose outcome is `failed`,
`not-dispatched`, or `unresolved`.

Requiring every payload row to have *landed* SHALL NOT be adopted: a skipped row's value is already correct
on the board, which is what the commit needs, and the stronger reading would forbid the commit on any
operation that left one field unchanged.

Two consequences follow and SHALL be stated:

1. **A partial failure never advances an entry's status — on every terminal verdict except
   `unresolved-commit`.** The exception SHALL be stated **here**, not only where that verdict is defined,
   because this consequence read alone would otherwise assert an absolute that is false: an **`unresolved`
   commit row** is the one case in which the `status` write MAY in fact have landed, and on it the entry's
   status SHALL be reported as **unknown**, both possibilities named and neither asserted. For every other
   verdict: no `status` write of the operation landed, so
   **this operation committed no transition**, and every pre-existing touched entry is left at the status
   the snapshot observed with some subset of its payload fields updated. This SHALL be phrased as what the
   operation did and SHALL NOT be phrased as a claim that no one else changed the entry, the pre-write
   check being a detector and not a lock. An item created by the operation SHALL be described as having an
   **absent** status rather than a prior one.
2. **A committed-partial state is unreachable by construction**, nothing being dispatched after W4.

Consequence 2 is a derivation that holds only while there is at most one `status` write per operation, so
it SHALL be pinned: an operation that would write `status` on **more than one** entry SHALL be **refused
before W1**, as an **upstream contract violation**, reported as such rather than as an ordinary refusal.
That backstop SHALL constrain the shape of **one operation** and SHALL NOT be read as limiting the number
of entries an invocation may settle across several sequential operations.

The guarantee SHALL be claimed at its true strength and no higher: an intermediate state — payload fields
updated on an entry whose status is unchanged — is now **observable**, so the guarantee is **inert and
reported**, not invisible.

#### Scenario: A payload failure commits no transition

- **WHEN** a payload write fails partway through an operation that would have written `status`
- **THEN** no `status` write is dispatched, the entry keeps the status the snapshot observed, and the
  report states that this operation committed no transition rather than that the entry is certainly
  unchanged

#### Scenario: An operation writing two entries' statuses is refused

- **WHEN** an operation is assembled that would write `status` on two entries
- **THEN** it is refused before anything is dispatched, and the refusal is reported as an upstream
  contract violation

#### Scenario: A skipped payload row does not block the commit

- **WHEN** one payload field already holds its intended value and is reported `skipped-identical`
- **THEN** the commit is still dispatched, because that row reached its intended value

### Requirement: Every writer takes a pre-dispatch snapshot and binds every decision to it

A writer SHALL re-read through the read path immediately before its first dispatch — after every **static** refusal check and before any write — and SHALL bind every decision of the operation to that snapshot.

*Static* SHALL mean decidable without reading the store: the
argument grammar, the `model:` parse, an empty request, an unrecognizable mutation. Every
**state-derived** check SHALL be evaluated **on** the snapshot and MAY still refuse.

The snapshot SHALL read:

- **every pre-existing item the operation will write to, in full** — a creation's own subject item does not
  exist yet and is represented by its composed intended values until W1 creates it;
- **every item's `id`** when the operation allocates one, allocation being a pure function of current
  contents; and
- when the operation **creates** an item, the **pre-existing match set** for its intended creation
  payload — which board items already match the payload W1 will be dispatched with. This census SHALL be
  **complete over the project** and SHALL read each item's payload carriers, not merely its `id`.

Every decision of the operation SHALL bind to **this snapshot and to no earlier one**: writer eligibility,
the transition-table check, the recovery gate, reconciliation's diff, the availability table, and id
allocation.

**A writer that consumes something the read path withholds under degraded scope SHALL refuse.** Where the
transport can enumerate board items but cannot return archived ones, the read path raises no problem code
and still proceeds, but it withholds **id allocation** (the id space being partial) and the **ready set**
(an incomplete set of `pending` entries can misorder the head of the ascending-id order). A writer SHALL
refuse **exactly when it consumes one of those two**, naming archived unreachability as the cause:
`/ptp:backlog-add`, which allocates an id, SHALL refuse rather than mint an id over a partial id space; and
`/ptp:backlog-run`, which consumes the ready set, SHALL refuse at the top of the iteration. A withheld
ready set SHALL **NOT** be classified as an empty one, which would report the backlog exhausted when it is
merely unreadable in part. `/ptp:backlog-edit` and `/ptp:backlog-continue` SHALL proceed, consuming
neither.

This state SHALL NOT be conflated with the preflight **verdict**, whose vocabulary cannot express it — but
it SHALL NOT be described as unobservable to the preflight, nor as one a writer meets only in its snapshot.
Archive reachability SHALL be established **only** from the capability preflight's **record**, **only**
where that record publishes it as a capability fact, and SHALL **never** be inferred from the result set;
where the record publishes no such fact, the read degrades. No artifact SHALL describe the degraded state
as a rare or conditional contingency while the record publishes no such fact, that being the condition
under which it is the **standing** state.

A snapshot read MAY be retried within a bounded budget, ambiguous or not, a read being idempotent and
unable to half-apply. On exhausting that budget the operation SHALL **halt before any write**: nothing
dispatched, every plannable row `not-dispatched`, verdict `refused`, and the report naming **which read
could not be completed** rather than a difference or a decision it never made.

#### Scenario: A state-derived refusal is computed from the snapshot

- **WHEN** an edit's requested transition is illegal
- **THEN** the refusal is computed from the snapshot the operation just took, not from an earlier read,
  and nothing is dispatched

#### Scenario: Degraded scope refuses the id-allocating writer only

- **WHEN** the transport cannot return archived items and `/ptp:backlog-add` runs
- **THEN** it refuses, naming archived unreachability, and allocates no id — while `/ptp:backlog-edit`
  against a supplied backlog id proceeds normally

#### Scenario: A withheld ready set is not an exhausted backlog

- **WHEN** `/ptp:backlog-run` recomputes and the read path withholds the ready set under degraded scope
- **THEN** the run refuses at that iteration naming the cause, and does not report the empty-ready-set
  terminal state

#### Scenario: An unreadable target halts before any write

- **WHEN** the target item cannot be read within the snapshot's retry budget
- **THEN** the operation halts before dispatching anything, the verdict is `refused`, and the report names
  the read that could not be completed

### Requirement: Two field categories carry a pre-write check, and no third check is added

Immediately before dispatching a write to a **pre-existing** item, a writer SHALL re-read **that one field
of that one item** and require it to equal the snapshot's value, for exactly two categories and no others:

| Category | Fields | Why |
|---|---|---|
| **merge-written collections** | `changeEpics`, `attributionWarnings`, `runBaseline` | each lives in one serialized field value, so appending is a field-scoped read-modify-write and a blind overwrite would silently drop a concurrent hand edit |
| **the commit field** | `status` | it is the commit point and the only field whose stale read can produce a wrong transition |

`runBaseline`'s membership SHALL additionally be justified on its own ground, recorded so the check is not
later removed: nothing appends to it, so the lost-update argument alone would not place it here; it is
checked because the stale-`in-progress` flag, the recovery gate, and reconciliation's diff all read it, so
a stale read can invert a **disposition** exactly as a stale `status` inverts a **transition**.

On any **difference** the write SHALL NOT be dispatched, the operation SHALL halt at that row, and the
report SHALL name the field, the snapshot's value, and the value found — verdict `refused` when nothing had
been dispatched, otherwise `uncommitted-partial`.

When the check's own re-read **cannot be completed** within its bounded retry budget, the operation SHALL
halt before the target write, that row SHALL be `not-dispatched`, and the report SHALL name the field and
state that its **verification read** could not be completed rather than reporting a difference it did not
observe. Fail-closed SHALL be the direction in both cases.

An item **this operation created** SHALL be outside the check entirely, the decisive reason being that the
snapshot could not read it so there is **no snapshot value to compare against**. It SHALL NOT be claimed
that no other actor can see the newly created card; the true statement is that no other actor has had
reason to touch it, and any that does falls under the attestation rule. This SHALL be recorded as the
*never a blind write* obligation discharged **vacuously** — on an item created moments ago there is no
prior value and therefore no update to lose — and SHALL NOT be recorded as an exemption.

Every recognized entry field SHALL be accounted for in exactly one of four buckets — checked
merge-written collections; the checked commit field; **written, excluded from the check, with the reason
recorded** (the outright-set scalars, which no decision procedure reads, and `id`, which has no snapshot
value); and **never written** (the board-owned timestamp stamps, which have no writable carrier) — so that
no uncategorized field remains on which to hang a third check. The fourth bucket SHALL NOT be read as an
exclusion, an excluded field being one a writer may write blind while these are fields it may not write at
all. The inherited obligation to bump the modification stamp only on entries the operation actually
changed SHALL be recorded as discharged **by the board**, which stamps exactly the item a write touched.

#### Scenario: A concurrent edit to a collection field halts the write

- **WHEN** `changeEpics` changed on the board between the snapshot and the dispatch
- **THEN** the write is not dispatched, the operation halts, and the report names the field, the
  snapshot's value, and the value found

#### Scenario: An outright-set scalar carries no check

- **WHEN** an edit sets `notes`
- **THEN** no verification read is performed for it, and its "current value" for skip purposes is the
  snapshot's

#### Scenario: Every field is in exactly one bucket

- **WHEN** the write contract is reviewed for a missing check
- **THEN** every recognized entry field appears in exactly one of the four buckets, and the never-written
  bucket is not presented as an exclusion

### Requirement: The pre-write check is a detector, and the board does not enforce the transition table

The pre-write check SHALL NOT be described as a lock, a serialization mechanism, or a means of excluding a
concurrent edit. A **one-round-trip window** SHALL be acknowledged between the check and the write, and the
inherited no-locking stance SHALL be extended by exactly one clause: **invoking a backlog writer is the
user's attestation that no human is concurrently editing the board**, the check being a best-effort
detector layered on that attestation and never a substitute for it.

The store SHALL NOT be described as enforcing the status transition table. A human dragging a card between
status columns performs a transition **no guard saw**, and ptp neither prevents it nor claims to; the
table constrains **ptp's writes**. Two consequences SHALL be stated: each guard's *from* row is evaluated
against the snapshot, and the pre-write check on `status` is what stops ptp committing a transition whose
*from* row the board has since invalidated.

The transition table, its rows, and its guards SHALL be cited and SHALL NOT be reproduced, amended, or
extended by this contract.

#### Scenario: A human moves a card mid-operation

- **WHEN** a human drags the target card to a different status column after the snapshot and before the
  commit
- **THEN** the pre-write check on `status` detects the difference, the commit is not dispatched, and the
  report names the snapshot's value and the value found — the transition the human performed is not
  refused, prevented, or undone

### Requirement: A write journal records one row per planned field with exactly one of six outcomes

Before dispatching anything, an operation SHALL build an in-memory **write journal** of one row per planned
**field**, in dispatch order, carrying its ordinal, the **carrier write** that dispatches it, the entry's
backlog id (or the item's **board node id** when no `id` has been written yet), the mapped field (or a
creation marker for W1), the intended value (elided past a stated length), and the outcome.

The journal SHALL be one row per planned **field** and SHALL NOT be defined as one row per planned
**write**: several fields may share one carrier and therefore one dispatch, so a per-write definition would
require the rows of one carrier write to claim the same dispatch position. The ordinal SHALL totally order
the rows — by dispatch, and within one dispatch by canonical field order — while the carrier column SHALL
group the rows that go out together, so two rows sharing an outcome are visibly one physical write. The
journal SHALL answer *which fields landed*; the **number of calls dispatched** SHALL be reported separately
and SHALL NOT be inferred from the row count.

Each row's outcome SHALL be exactly one of six, which SHALL be exhaustive and mutually exclusive:

| outcome | meaning |
|---|---|
| `landed` | dispatched and acknowledged |
| `landed (verified by re-read)` | the response was ambiguous and a re-read (or, for W1, the board scan) found the intended value present |
| `skipped-identical` | the intended value already equalled the confirmed current value, so nothing was dispatched |
| `failed` | dispatched and rejected; **or** an unambiguously **pre-application** failure whose bounded retries were exhausted — connection refused, DNS failure, a rate-limit response that performed no mutation — the write provably never having reached the store; or ambiguous with a re-read showing the value absent |
| `not-dispatched` | never sent: the row at which the operation halted on a pre-write-check difference or on a verification read that could not be completed; **every other non-`skipped-identical` row assigned to that same carrier, whatever its ordinal**, a carrier being unwritable in part so its earlier rows are not sent either; plus every non-`skipped-identical` row **of a LATER dispatch** than the one that halted or first returned `failed` or `unresolved` |
| `unresolved` | dispatched, the response was ambiguous, and verification could not settle whether it landed |

A pre-write-check difference or an incompletable verification read SHALL be `not-dispatched` and SHALL
**never** be `failed`, which requires a write to have been attempted. **The halt SHALL propagate BACKWARDS
across the halting row's carrier as well as forwards.** Because a carrier is written whole, a check that
halts before a carrier write means **none** of that carrier's rows was sent — including rows whose ordinal
precedes the halting one and whose own check passed. Every such row SHALL be `not-dispatched`; only rows
already decided `skipped-identical` keep that outcome, their value having been correct on the board without
any write. Without this rule an earlier sibling row of the halting carrier would carry no outcome at all,
and the six-outcome partition would not be exhaustive. An **exhausted pre-application retry
class** SHALL be `failed` and SHALL NOT be `unresolved`: the retryable classes are exactly those known to
have applied nothing, so on exhaustion the write is known **not** to have applied and reporting it unknown
would over-state the doubt. An indeterminate ambiguous dispatch SHALL
be `unresolved` and SHALL **never** be `failed`, which would assert it did not land.

For a **checked** row the check SHALL run before the **decision**, not merely before a dispatch: re-read
differs from the snapshot → **halt**, row `not-dispatched`; re-read equals the snapshot and equals the
intended value → `skipped-identical`; re-read equals the snapshot and differs from intended → **dispatch**.
For an **unchecked** row "current value" SHALL mean the snapshot's value. A row targeting the item this
operation created SHALL have no current value from either source and SHALL therefore be dispatched
unconditionally and SHALL **never** be `skipped-identical`.

`skipped-identical` SHALL be reported as itself and never as `landed`, and SHALL NOT be conflated with the
inherited no-op *operation* refusal, which is unchanged and applies to the operation rather than to a field
dispatch.

#### Scenario: A skip decided off the snapshot alone is forbidden

- **WHEN** a checked field's intended value equals the snapshot's value
- **THEN** the field is re-read before the row is decided, so a concurrent edit after the snapshot halts
  the operation rather than being masked as a skip

#### Scenario: A halted carrier leaves no sibling row undecided

- **WHEN** two changed fields share the item body, the earlier row's check passes, and the later row's check
  finds a difference
- **THEN** the body write is not dispatched, **both** rows are `not-dispatched` — the earlier one included,
  despite its lower ordinal — and no row is left without an outcome

#### Scenario: A halted check row is never reported failed

- **WHEN** the operation halts on a pre-write-check difference
- **THEN** that row's outcome is `not-dispatched`, and the report does not describe it as a failed write

### Requirement: Writers fail-stop on the first failure and never issue a compensating write

On the **first** row whose outcome is `failed` **or `unresolved`**, the operation SHALL **halt**, SHALL
mark every remaining non-`skipped-identical` row **of a later dispatch** `not-dispatched`, and SHALL
report the journal in full.

**Fail-stop SHALL propagate at DISPATCH granularity, never at row granularity.** The other changed rows of
a **failing carrier write were physically sent with it**, so they SHALL take that write's outcome —
`failed` or `unresolved`, together — and a later-ordinal sibling of that same dispatch SHALL **NOT** be
marked `not-dispatched`, which would assert it was never sent when it was. The forward rule SHALL
therefore reach only rows the operation had not yet dispatched. This SHALL be read together with the
backwards rule for a **halt**, where the carrier write was never sent and **all** its non-skipped rows are
`not-dispatched`: the two cover disjoint cases — nothing sent, versus sent and failed — so every planned
row of every carrier carries exactly one outcome and the two rules never disagree. It SHALL NOT continue in
the hope that the rest will succeed. `unresolved` SHALL halt for a stronger reason than `failed` does:
continuing past a row whose outcome is unknown would build later writes on an unverified premise.

A writer SHALL NOT issue a **compensating write** of any kind — no rollback, no undo, no delete-on-failure,
no best-effort repair. Three grounds SHALL be recorded, each sufficient alone: the last write just failed,
so issuing a destructive write into that same failing channel is not a recovery strategy; a `failed` row
may reflect a lost **response** rather than a lost write, so a rollback can delete work that in fact
succeeded, or someone else's card on a mis-resolved item; and the backlog ships **no delete operation at
all**, so a compensating delete would smuggle one in through the error path, where it is least reviewable.

An operation SHALL end in exactly one of six terminal verdicts:

| verdict | condition |
|---|---|
| `complete` | every planned row is `landed` / `landed (verified by re-read)` / `skipped-identical`, the commit row included **when the operation plans one** |
| `refused` | nothing was dispatched — an inherited refusal, the backstop refusal, a snapshot that could not be completed, or a pre-write-check halt at the first planned row |
| `uncommitted-partial` | dispatch began, at least one planned row did not succeed, and **no orphan remains**; no `status` write can have **landed**, so every touched entry keeps its prior status. The landed set MAY be empty |
| `uncommitted-partial (orphan item)` | the same failure condition **and** W1 landed **and** the item is still on the board, so an item exists that is not yet a complete entry, its status **absent** rather than prior |
| `unresolved-create` | W1's response was ambiguous and the board scan could not settle whether an item was created. Reachable **only** at W1 |
| `unresolved-commit` | the commit row is `unresolved`, so the transition **may or may not** have committed. Reachable **only** at W4, and only for an operation that plans one. On a **creation** the orphan label SHALL still be withheld — asserting an orphan would assert the commit failed — but the report SHALL additionally state that the item's `status` may be **absent**, that an absent `status` withholds the ready set for the whole backlog, and that the user should inspect the item and apply the identity-landed repair only if `Status` is unset, asserting neither outcome |

Four consequences SHALL be stated because each is a trap: an operation that plans **no** `status` write
reaches `complete` with no commit row and SHALL NOT be reported `uncommitted-partial` merely because none
was dispatched; a **first-write** failure is `uncommitted-partial` with an empty landed set and SHALL
**never** be `refused`, a refusal asserting the store was never touched; the correct claim is that no
`status` write can have **landed**, not that none can have been **dispatched**, the commit being able to be
the failing row itself; and an **unresolved commit** is the one reachable case in which a `status` write
may in fact have landed, which is why it carries its own verdict.

**A snapshot that completes and fails validation SHALL carry no verdict at all**, terminating outside the
domain the six verdicts partition. A snapshot read that **completes** and produces a document carrying a
**fatal** problem is a **store defect**: no journal is planned, nothing is dispatched, and the writer SHALL
terminate through the inherited problem vocabulary — reporting the defect exactly as the load-and-validate
gate does — rather than through any verdict of this contract. This SHALL be stated as an **exclusion from
the partition's domain**, not as a seventh verdict and not as `refused`. `/ptp:backlog-add` and
`/ptp:backlog-edit` SHALL each report it that way, and `/ptp:backlog-run` SHALL additionally classify it as
its `store-defect halt` loop-terminal state.

**The ground for that exclusion SHALL be where the failure and its repair lie, and SHALL NOT be stated as
whether an operation had been "formed".** A formation-based ground cannot support the split: an
**incompletable** read yields no usable document either, yet it keeps the verdict `refused`. The two SHALL
be separated instead on the criterion that distinguishes them — a completed read yielding a fatal document
is a defect in the **data**, whose repair is a data repair and whose contract is the problem vocabulary,
the journal reporting on **dispatches** and this defect being none; whereas a read that **cannot be
completed** is a **transport** outcome, a failure of the very channel the operation's writes would have
used, which is exactly what the journal exists to name. A snapshot that cannot be completed SHALL
therefore keep the verdict `refused`, with every plannable row `not-dispatched`.

**The claim that no `status` write can have landed SHALL be scoped to the five verdicts it holds for.**
`unresolved-commit` is the deliberate exception, which is why it was separated out. On that verdict the
entry's status SHALL be reported as **unknown**: the report SHALL name both possibilities, SHALL NOT assert
either, SHALL NOT prescribe a resulting residual shape, and SHALL direct the user to inspect the item
before any repair or retry. Every downstream contract that names a resulting status on a failed write
group — a runner's settle, a runner's take, a resume write — SHALL carry that exception explicitly rather
than state its resulting status absolutely, and any convergence or retry guarantee resting on the entry's
status SHALL be claimed only where the commit is **known** not to have landed.

`committed-partial` SHALL be absent, and its absence SHALL be recorded as a **derivation** from the
single-status-write backstop rather than as an omission.

#### Scenario: An unresolved commit asserts no status at all

- **WHEN** the commit write's response is ambiguous and its verification read cannot be completed
- **THEN** the verdict is `unresolved-commit`, the report states that the transition may or may not have
  committed, names both possible statuses, prescribes no residual shape, and directs inspection before any
  retry

A non-`complete` verdict SHALL report: the verdict by name; the **journal in full**, so which items and
which fields landed and which did not is answered exactly and never summarized as "partially applied"; the
**status of every touched entry**, phrased as what the operation knows; for a pre-write-check halt, the
field, the snapshot's value, and the value found; the **number of calls dispatched**; and the **repair
path**. The repair path SHALL honour the re-run asymmetry: a re-run of `/ptp:backlog-edit` **converges**,
the landed values becoming `skipped-identical` on the next pass, whereas a re-run of `/ptp:backlog-add`
does **not**, allocating a fresh id and creating a second item — so a creation's partial-failure report
SHALL NOT direct a re-run of the add.

#### Scenario: A first-write failure is not a refusal

- **WHEN** the very first dispatched write of an operation fails
- **THEN** the verdict is `uncommitted-partial` with an empty landed set, not `refused`

#### Scenario: A field-only edit that succeeds is complete

- **WHEN** an edit writes only outright-set scalars and every row lands
- **THEN** the verdict is `complete` with no commit row, and it is not reported `uncommitted-partial`
  because no `status` write was dispatched

#### Scenario: No rollback follows a failed write

- **WHEN** a payload write fails after two earlier writes landed
- **THEN** no write is issued to undo the two that landed, and the report names them as landed

### Requirement: An ambiguous outcome is resolved by re-read, never by retry

A writer SHALL retry only what is **unambiguously pre-application** — a rate-limit response that performed
no mutation, a connection refused, a DNS failure — with bounded attempts and backoff. It SHALL **never**
retry an **ambiguous** outcome: a timeout, a 5xx, or a connection closed mid-request. An ambiguous field
write SHALL instead be resolved by **re-reading that single field** and comparing to the intended value —
present → `landed (verified by re-read)`; absent → `failed`, and the operation halts.

**That exactness SHALL be stated at carrier granularity.** Re-reading one field stays exact whatever
carries it, but *a write sets one field of one item* holds only for a **single-field** carrier: a shared
carrier's write sets every field that carrier holds, so an ambiguous carrier write SHALL be resolved by
re-reading **each** of that write's planned fields before any of their rows is settled, rather than by
re-reading one and settling the rest from it. Reads MAY be retried
freely within a bounded budget, being idempotent; when a verification read cannot be completed within it,
the row SHALL be `unresolved` and the operation SHALL halt, the verdict being `uncommitted-partial` for a
payload row and `unresolved-commit` for the commit row.

An ambiguous **creation** SHALL be resolved by a **board scan** — a read, never a write — for an item
matching the creation payload, whose results SHALL be read **against the snapshot's pre-existing match set
and never in isolation**: exactly **one new** match (however many pre-existing matches are also found) →
`landed (verified by re-read)`, the node id recovered from the scan; **no new** match from a scan that
**completed** → `failed` and the operation halts; **more than one new** match, or a scan that **did not
complete** → `unresolved` and verdict `unresolved-create`. A match set that cannot be established SHALL be
a **snapshot failure** with verdict `refused`, never `unresolved-create`, since no create was attempted.

The comparison SHALL NOT be optional: read in isolation, a scan would treat a **pre-existing** lookalike
card as proof the creation landed and the operation would write its freshly allocated `id` onto a card it
never created. Only a scan that **enumerated every item in the project** MAY yield the `failed` row,
because `failed` asserts nothing was created; a scan that cannot be completed for any reason SHALL be
`unresolved-create` and SHALL NOT be `failed`. The match predicate SHALL be the **creation payload
itself** — the composed title and body the creation was dispatched with — nothing narrower being available
before the `id` is written.

Cost SHALL be **reported, not capped**: the report states the number of calls dispatched, and no ceiling
refusal SHALL be added, a cap making a legitimate large operation impossible with no safe alternative.

#### Scenario: A timed-out field write is verified, not retried

- **WHEN** a payload write times out
- **THEN** that one field is re-read and the row is recorded landed or failed accordingly, and the write
  is not re-sent

#### Scenario: A pre-existing lookalike card is not mistaken for the creation

- **WHEN** an ambiguous creation's scan finds one card matching the payload that was already in the
  snapshot's match set, and no other
- **THEN** the row is `failed`, the operation halts, and no `id` is written onto that card

#### Scenario: An incomplete scan is never reported as nothing-created

- **WHEN** the board scan cannot enumerate every item
- **THEN** the verdict is `unresolved-create`, and the report does not assert that nothing was created

### Requirement: An orphan item and an id-less card are refused usably and repaired in order

An item carrying **no `Backlog ID`**, or one empty after trimming, SHALL be treated as the membership rule
defines it — an **unmanaged item**: not an entry, excluded from `epics` and from id allocation, reported by
the view, **not a validation problem**, and **blocking no backlog write whatever**. It SHALL NOT be
described as an id-space defect and SHALL NOT be described as making the store writer-ineligible. The
**`malformed-entry` on `id`** case SHALL be kept distinct: an id that is **non-empty** and not a well-formed
`BK-NNNN` is an entry, is a defect, and does make writer eligibility refuse every backlog write until
repaired — that rule SHALL NOT be weakened, `max(id)+1` being undefined over such an id.

Because an id-less item blocks nothing, **no artifact SHALL claim that it will surface by refusing a later
write**, and the obligation SHALL fall on the report instead. An operation that may have left an item with
no `Backlog ID` SHALL name **every such item it observed or knows the handle of** in its own terminal report,
by **board node id and title**, SHALL state the two repairs — set the item's `Backlog ID`, or remove the item
from the board — and SHALL state that until then such an item is **unmanaged**: invisible to every backlog
reader except the view's unmanaged-item list, counted in no ready set, and forcing no later invocation to
confront it.

**The naming obligation SHALL be scoped to what the operation can identify, and SHALL NOT be stated
universally.** Where the operation cannot establish the item at all — the `unresolved-create` case, whose
enumeration may not have completed — there may be **no node id and no title to name**. Such a report SHALL
name every **observed** candidate, SHALL state plainly that the enumeration did not complete so further
unobserved candidates may exist, and SHALL NOT be read as obliging it to name an item it never saw. The board node id SHALL be
described as locating the card for a **human** and SHALL NOT be presented as an address any ptp command
accepts.

An item whose creation landed but whose `status` never did SHALL keep its **absent** `status`, which reads
as a structural problem and withholds the ready set. No default SHALL be invented and no compensating
delete SHALL be offered.

The repair a report directs SHALL be split by the identity row's outcome:

- **identity landed** → the entry has an `id`; the report SHALL direct, **in the sequence's own order**,
  first restoring every not-landed payload field via `/ptp:backlog-edit` against that backlog id, **then**
  setting the item's `Status` on the board to the intended `pending`. The **order** SHALL be stated, not
  merely the two steps, because setting `Status` first publishes an entry a runner may take before its
  `notes`, `changeEpics`, and `attributionWarnings` are there. `/ptp:backlog-edit` SHALL NOT be offered for
  the absent `status` itself. **Where the field mapping carries every payload field on the carrier the
  creation call itself wrote — as it does today, the item body carrying `description`, `changeEpics`,
  `attributionWarnings`, and `notes` — the restore step is vacuous, every such field having landed with the
  item**, and the report SHALL then direct **setting `Status` alone** rather than a `/ptp:backlog-edit`
  pass that would change nothing. The ordering rule is unchanged and simply has one step to order.
- **identity failed** → the item has no `Backlog ID`, so it is an **unmanaged item** rather than a defect;
  the repair is the manual board repair above, `/ptp:backlog-edit` SHALL NOT be offered, being unable to
  either address or write it, and the report SHALL state that the item **blocks nothing** so no later
  invocation will force the repair.
- **identity unresolved** → whether the item carries an `id` is unknown; the report SHALL name the board
  node id **and** the intended backlog id, SHALL state that the write may or may not have landed, SHALL
  direct the user to inspect the item and then apply whichever repair matches, and SHALL assert neither.

For `unresolved-create` the repair SHALL key on the **observed new candidates** and on whether the
enumeration **completed**, never on which branch produced the verdict. **No repair branch SHALL be offered
for "exactly one new candidate from a complete enumeration", that combination being unreachable from this
verdict**: a complete enumeration finding exactly one new match resolves to a verified landing and the
operation continues, so `unresolved-create` is reachable only by two-or-more-new-matches from a complete
enumeration or by an enumeration that did not complete. Offering an unreachable branch would invite
synthesizing the state that reaches it. In **every** case, then — two or more observed, or an enumeration
that did not complete — the
report SHALL name **every observed** candidate by board node id and title, SHALL state plainly when the
enumeration did not complete so further candidates may exist, and SHALL NOT direct setting the intended
`id` on "the item", which would either mislabel a human's card or create duplicate ids; the instruction
SHALL instead be to enumerate the board by hand and reconcile so that at most one card receives the
intended id and every remaining id-less candidate is removed or repaired. No such report SHALL direct
re-running the creation.

#### Scenario: A hand-added card is unmanaged and blocks nothing

- **WHEN** a human adds a card with no `Backlog ID` and a backlog write is attempted
- **THEN** the write proceeds, the card is treated as an unmanaged item rather than a defect, and no
  artifact claims the store is writer-ineligible on its account

#### Scenario: A malformed id still locks writers out

- **WHEN** an entry's `Backlog ID` is non-empty and not a well-formed `BK-NNNN`
- **THEN** it is a `malformed-entry` on `id`, writer eligibility refuses every backlog write until it is
  repaired, and that rule is not weakened

#### Scenario: A stranded id-less item is named by the report that produced it

- **WHEN** a creation's identity write failed, leaving an item with no `Backlog ID`
- **THEN** the report names it by board node id and title, states both repairs, and states that the item is
  unmanaged and will block nothing — rather than claiming a later write will surface it

#### Scenario: The orphan repair states its order

- **WHEN** a creation's identity write landed and a later payload write did not
- **THEN** the report directs restoring the payload first and setting `Status` last, and says so as an
  order rather than as two independent steps

#### Scenario: An unresolvable creation is never repaired by guesswork

- **WHEN** an ambiguous creation's enumeration did not complete
- **THEN** the report names every observed candidate, states that more may exist, and does not direct
  setting the intended `id` on any one of them

### Requirement: A settling edit's `runBaseline` clear is a payload write dispatched before the status commit

Every edit that settles a stale `in-progress` entry SHALL dispatch its `runBaseline` clear as a **payload
write**, in the schema's canonical field order — which places it **after `changeEpics` and
`attributionWarnings`**, the two reconciliation appends — and SHALL dispatch the settling
`status` write as the **commit**, last of all. The reverse order SHALL NOT be used.

The clear SHALL NOT be described as **last among the payload writes**: canonical key order places
`notes` after `runBaseline`, so the clear is not last in **row** order. Where the mapping places `notes`
on the **same carrier** as the clear and the reconciliation appends — as it does today, all four riding the
item body — canonical order SHALL be understood as ordering the **rows within one dispatch**, not four
dispatches in time; `notes` **co-lands** with the clear and SHALL NOT be described as dispatching after it.
The only ordering this rule governs is **the body write before the `status` write**, those being genuinely
distinct carriers. What the ordering guarantee asserts, and all it needs to assert, is that the clear lands
**no earlier than every reconciliation append of the same operation**, which co-landing satisfies a
fortiori.

Four grounds SHALL be recorded, the first as a derivation rather than a preference:

1. **The residual is information-lossless.** Payload rows are **planned** in canonical field order and the
   sequence is fail-stop, so the clear can only land **no earlier than** every reconciliation append of the
   same operation: everything the baseline was evidence for is already durable when it is discarded. This
   SHALL be phrased as *no earlier than* and SHALL NOT be phrased as *after*, which would assert a temporal
   separation the landed mapping does not produce — the appends and the clear sharing the body carrier and
   therefore **co-landing**, which satisfies the ground **a fortiori**. The canonical-order argument SHALL
   be retained as what carries the ground if the fields are ever placed on separate carriers. The reverse
   order carries no such guarantee, a failure being able to settle the entry before the recovered prefixes
   are written.
2. **The residual is a state the contract already specifies completely** — not reconciled, still gated (the
   gate's trigger being `in-progress` plus a status-changing instruction, never staleness), evaluated on
   existing holdings, with every refusal stating that no diff was possible.
3. **The reverse order's residual is strictly worse in three ways** — a `cancelled` entry becomes a
   permanent phantom no writer could ever clear, which is the state the cancellation guard's mandatory
   clear exists to prevent; a `pending` entry's baseline is silently destroyed by the next take, and a
   `blocked` entry's by `/ptp:backlog-continue`'s resume clear or by a reset-then-take — never by a take
   directly, the runner taking only `pending` entries, so the two routes SHALL NOT be stated as one; and,
   decisively, the reverse order leaves a **settled** entry that has left the gate, so the user
   is never asked again, whereas this order leaves an unsettled entry the gate still holds.
4. **The reverse order would be a per-operation exception whose boundary leaks** — `status`-last is derived
   across every status-writing operation, and an exception here would license writing `status` first at the
   runner's take, where the resulting entry holds no `changeEpics` and is genuinely stranded.

The **accepted residual** SHALL be an entry left `in-progress` with a **null** `runBaseline`. Its cost
SHALL be named rather than argued away: a prefix minted by a **later** crash on that same entry can then be
recovered only from the report, no diff being possible.

The residual SHALL be **detected by two layers**. In-operation: an operation whose `runBaseline` row's
outcome is `landed` or `landed (verified by re-read)`, **and whose snapshot value for that field was
non-null**, **while** its commit row's outcome is `failed` **or** `not-dispatched`, **has
produced the residual** and SHALL name it. An `unresolved` commit row SHALL **NOT** satisfy that test: it is
the one case in which the `status` write may have landed, so an operation SHALL NOT assert that the
transition was not committed or that the entry is still `in-progress`. Such an operation SHALL instead
report that the baseline **was** cleared, that the transition **may or may not** have committed, the cleared
value **verbatim** — that obligation surviving, the value being gone either way — and SHALL direct
inspection before any retry. A `skipped-identical` baseline row SHALL **NOT** satisfy that
test: it means the field was already null, so the operation cleared nothing, produced nothing, and has no
cleared value to print. Such an operation SHALL report the state as **pre-existing**, SHALL state that no
diff was possible, and SHALL NOT claim to have cleared a baseline or print a cleared value it does not
have — otherwise a deliberately re-issued instruction, whose clear re-dispatches as `skipped-identical` by
design, would report itself as having destroyed a baseline it never saw.
After the fact: the predicate is `status` is `in-progress` **and** `runBaseline` is null. Every consumer of
that state SHALL **distinguish the baseline-set shape from the null-baseline shape** rather than collapsing
them, only the first having a diff available, and SHALL keep the inherited conditional register — no
sentence SHALL assert that a crash occurred.

An operation that produces the residual SHALL report, for that entry: (1) that the baseline **was cleared**
and the transition was **not committed**, so the entry is still `in-progress` — never "the edit partially
applied"; (2) **the cleared value verbatim**, this report being its only remaining record; (3) that a
re-issued identical instruction **converges** — the reconciliation appends and the clear both re-dispatching
as `skipped-identical`, leaving only the commit — **and** that reconciliation will **not** re-run, there
being nothing to diff, so the disposition must be restated and will be evaluated on existing holdings
alone; and (4) that the entry **remains gated**, plus, where the settling edit was a cancellation, that the
cancellation guard re-applies in full on the next attempt, its acknowledgement included.

#### Scenario: A settling edit clears the baseline before it commits

- **WHEN** a disposition settles a stale `in-progress` entry
- **THEN** `runBaseline` is cleared as a payload write and the settling `status` write is dispatched last

#### Scenario: The residual is named by the operation that produced it

- **WHEN** the baseline clear lands and the commit does not
- **THEN** the report states that the baseline was cleared and no transition was committed, prints the
  cleared value verbatim, states that a re-issued instruction converges and that reconciliation will not
  re-run, and states that the entry remains gated

#### Scenario: A re-issued settling instruction converges

- **WHEN** the identical instruction is re-issued against an entry left in the residual state
- **THEN** the reconciliation appends and the baseline clear both report `skipped-identical`, only the
  commit is dispatched, and no diff is attempted

## MODIFIED Requirements

### Requirement: `/ptp:backlog-add` creates one backlog entry from a free-text request

`/ptp:backlog-add` SHALL accept a free-text epic request, create **exactly one** new entry, and persist it
through the ordered write sequence, reporting every entry it touched.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model`, an invalid or duplicated candidate STOPping
before the guard and before any spawn; require a **non-empty request** in the text remaining after that
token is stripped, and otherwise STOP in the outer session — before the branch guard and before any main
run — never inventing an epic to fill an empty request; run the `ptp-branch-guard` preamble; then start
exactly one `ptp-run-at-model` main run at the resolved target, defaulting to `opus.high`, whose prompt
states that the main run's own branch-guard check is a no-op and that it must not launch
`ptp-branch-prep`. The main run SHALL start no further main run.

Inside the main run the command SHALL read and validate through the store contract's writer-eligibility
rule, allocate the id only after validation has settled, compose the entry in memory, and then **persist
it as one operation of the ordered write sequence** — item creation, the `id` write, the remaining mapped
payload fields in canonical field order, and `status: pending` as the single commit write, with the
pre-dispatch snapshot, the pre-write field check, and the write journal all applying. The entry's
`status: pending` SHALL be the operation's **commit**, not part of composition's write; composition itself
is unchanged.

The command SHALL NOT claim that persistence is a single durable write, and SHALL NOT claim that no
intermediate state exists. An intermediate state — an item created and partially populated, with its
`status` absent — is **observable**, and the guarantee the command offers is that such a state is **inert
and reported**: no transition was committed, the journal names every row's outcome, and the orphan repair
is directed in the sequence's own order.

*If any step refuses, nothing is written* SHALL be retained **for refusals** and SHALL NOT be extended to
failures: a **failure** mid-sequence is governed by the journal and its verdicts, and the command SHALL NOT
describe such a failure as leaving the store unchanged. The refusal guarantee SHALL remain scoped to the
backlog store, the outer-session `ptp-branch-guard` preamble having possibly already cut a feature branch,
and the command SHALL NOT be described as having left the repository untouched.

The command SHALL be autonomous — it SHALL ask no clarifying questions and SHALL NOT pause for approval —
and SHALL NOT chain `/ptp:backlog-run`, `/ptp:plan`, `/ptp:full`, or any implementation step, and SHALL NOT
commit or archive.

#### Scenario: A new entry is created and committed last

- **WHEN** `/ptp:backlog-add` persists a composed entry
- **THEN** the item is created, its `id` and payload fields are written, and `status: pending` is written
  last as the single commit

#### Scenario: A partial creation is reported, not claimed away

- **WHEN** the item and its `id` landed and the `status` commit then failed — the reachable partial shape
  under a mapping whose creation call already carries every body-borne payload field
- **THEN** the verdict is `uncommitted-partial (orphan item)`, the report names the orphan by backlog id,
  states that its `status` is absent, and directs the repair — which under that mapping is **setting
  `Status` alone**, every payload field having landed with the item — and the command does not claim the
  store is unchanged

#### Scenario: A refusal still writes nothing

- **WHEN** the writer-eligibility rule obliges a STOP
- **THEN** nothing is dispatched, no id is allocated, and the guarantee is scoped to the backlog store

### Requirement: /ptp:backlog-edit edits exactly one backlog entry in exactly one write

`/ptp:backlog-edit` SHALL edit exactly one backlog entry per invocation and SHALL persist every mutation
of that invocation as **exactly one operation** of the ordered write sequence — one pre-dispatch snapshot,
one journal, one sequence, one commit. "One write" in this requirement's name and in every artifact citing
it SHALL be read as **one write group**, the store offering no whole-document write.

`/ptp:backlog-edit` SHALL accept a required first positional backlog id followed by a free-text edit
instruction, and SHALL **directly target** exactly one entry per invocation. A missing positional id, a
positional id absent from the backlog, or more than one positional id SHALL be refused. The refusal SHALL
count **positional target ids only**: ids named inside the free-text instruction are mutation operands and
SHALL NOT be counted as additional targets. Backlog ids SHALL NOT be routed through `ptp-change-selector`,
whose `epic:` / `story:` grammar addresses change folders only.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model`, an invalid or duplicated candidate STOPping
before the guard and before any spawn; require both a positional backlog id and a **non-empty edit
instruction** in the text remaining after that token is stripped, and otherwise STOP in the outer session —
before the branch guard and before any main run — reporting what is missing and never inventing a mutation;
run the `ptp-branch-guard` preamble; then start exactly one `ptp-run-at-model` main run at the resolved
target, defaulting to `opus.high`, whose prompt states that the main run's own branch-guard check is a no-op
and that it must not launch `ptp-branch-prep`. The main run SHALL start no further main run.

The command SHALL run its steps in this fixed order: (1) read and validate through the writer-eligibility
rule, STOPping exactly where that rule obliges a writer to STOP and proceeding where it obliges a writer to
proceed, naming every outstanding structural problem in the report; (2) resolve the target entry;
(3) classify the instruction into a mutation set; (4) check any requested status change against the
transition table **first** — refusing a no-op write, a row absent from the table, and every runner-only row
there, naming the row and its performer, so that an illegal request is never instead answered with an
availability table it cannot satisfy — and then apply the recovery gate whenever the target's status is
`in-progress` and the instruction would change **its status**, reconciling first when the entry is stale
and evaluating the gate on the entry's existing holdings alone when `runBaseline` is null; an edit touching
only fields of an `in-progress` entry is not recovery-gated; (5) apply the user's own edits; (6) **persist
every mutation of the invocation as one operation of the ordered write sequence**, including every
`runBaseline` clear, with the pre-dispatch snapshot, the pre-write field check, and the write journal all
applying; (7) report.

**Every `runBaseline` clear SHALL be a payload write and SHALL therefore precede the `status` commit.** The
command SHALL NOT describe persistence as one whole-file write or as a single durable write.

An instruction that resolves to no recognizable mutation SHALL be refused. **If any step refuses, nothing
SHALL be written** — that guarantee is retained for **refusals** and SHALL NOT be extended to failures: a
failure mid-sequence is governed by the journal and its verdicts, and the command SHALL NOT describe such a
failure as leaving the store unchanged. The refusal guarantee SHALL remain scoped to the backlog store, the
outer-session `ptp-branch-guard` preamble having possibly already cut a feature branch, and the command
SHALL NOT be described as having left the repository untouched. The command SHALL be autonomous — it SHALL
NOT ask clarifying questions; where an instruction is ambiguous in a way that could defeat a guard it SHALL
refuse and print what is available instead.

#### Scenario: Every mutation of one invocation lands in one operation

- **WHEN** one invocation changes a field, applies a disposition, and clears `runBaseline`
- **THEN** all of those changes are planned in one journal and dispatched in the sequence's fixed order,
  with the `runBaseline` clear preceding the status commit

#### Scenario: A refusal at any step writes nothing

- **WHEN** the transition-table check refuses the requested status change
- **THEN** nothing is dispatched, and the guarantee is stated as scoped to the backlog store

#### Scenario: A failure mid-sequence is not described as a refusal

- **WHEN** a payload write fails after an earlier one landed
- **THEN** the verdict is `uncommitted-partial`, the journal names both rows, and the command does not
  claim that nothing was written

### Requirement: A stale in-progress entry is reconciled before it can be settled

A **stale `in-progress` entry** SHALL be defined as one whose status is `in-progress` and whose
`runBaseline` is non-null. A lingering `runBaseline` SHALL mean an un-reconciled crashed run and nothing
else, once no backlog run is live.

Because a live backlog run sets `in-progress` and `runBaseline` in a single write **group**, with
`runBaseline` landing as a payload write before the `in-progress` commit, this observable state SHALL NOT
be read as proof that a crash occurred, and this version provides no multi-writer locking with which to
establish it. Invoking `/ptp:backlog-edit` against such an entry SHALL therefore be treated as the user's
attestation that no backlog run is live for it, and the command's report and every gate refusal SHALL word
the condition conditionally — un-reconciled from a crashed run only if no backlog run is currently live —
rather than asserting that a crash occurred.

Before any status change to such an entry, `/ptp:backlog-edit` SHALL reconcile it: compute the current
4-digit change-prefix set using the **identical definition the `runBaseline` snapshot used** — a definition
owned by the store contract, not restated here, because a diff between two differently defined sets is
meaningless — and take `recovered = current \ runBaseline`.

For each recovered prefix, in ascending order: a prefix already present in `attributionWarnings` SHALL be
**skipped**, because it was already judged not this epic's on authoritative evidence and sweeping it in
would be the silent union the warnings field exists to prevent; a prefix already present in `changeEpics`
SHALL keep its existing attribution, because reconciliation **never downgrades provenance**; any other
prefix SHALL be appended as `{ id, attribution: "folder-diff-unconfirmed" }`. Reconciliation SHALL remove
nothing and relabel nothing.

An `in-progress` entry with a **null** `runBaseline` SHALL NOT be reconciled, since there is nothing to
diff against; the gate SHALL still apply on the entry's existing `changeEpics` and `attributionWarnings`
holdings, and any refusal SHALL state that no diff was possible.

**That state SHALL NOT be described as reachable only by a hand edit.** It is reachable by a hand edit,
**or** by a settling write group whose `runBaseline` clear landed and whose `status` commit did not — the
residual the ordered write sequence accepts. No rule attached to the state changes: it is still not
reconciled, still gated on existing holdings, and every refusal still states that no diff was possible.
Every consumer of the state SHALL distinguish it from the baseline-set stale shape rather than collapsing
the two, only the latter having a diff available.

#### Scenario: The stale-entry wording never asserts that a crash occurred

- **WHEN** the command reports on, or refuses an edit to, a stale `in-progress` entry
- **THEN** the wording states the entry is un-reconciled from a crashed run only if no backlog run is
  currently live, rather than asserting a crash

#### Scenario: A null-baseline in-progress entry is gated without a diff

- **WHEN** a status-changing instruction targets an `in-progress` entry whose `runBaseline` is null
- **THEN** no reconciliation is attempted, the gate is evaluated on the entry's existing holdings, and any
  refusal states that no diff was possible

#### Scenario: The null-baseline state is not attributed solely to a hand edit

- **WHEN** an artifact describes how an `in-progress` entry can come to hold a null `runBaseline`
- **THEN** it names both a hand edit and a settling write group whose clear landed and whose commit did not

### Requirement: A stale in-progress entry is flagged without asserting a crash

`/ptp:backlog` SHALL flag every entry whose `status` is `in-progress` and whose `runBaseline` is
non-null.

The flag SHALL be worded conditionally and SHALL NOT assert that a crash occurred: a live backlog run
sets `in-progress` and `runBaseline` in a single write **group**, `runBaseline` dispatched as a payload
write **before** the `in-progress` commit and before its work begins, so a **store** read cannot
distinguish a running epic from a crashed one, and the command performs no process inspection. The flag
SHALL therefore state that the entry is un-reconciled from a crashed run **only if no backlog run is
currently live**.

**The view SHALL additionally surface the null-baseline shape**, and SHALL surface it **distinctly**
from the flagged baseline-set shape. An entry whose `status` is `in-progress` and whose `runBaseline` is
**null** is the residual the ordered write sequence accepts — a settling write group whose baseline clear
landed and whose status commit did not — **or** a hand edit. Such an entry SHALL NOT be described as
merely stale, since **no diff is available for it**, and it SHALL NOT be left unsurfaced merely because
it fails the non-null-baseline flag predicate: it is outside the ready set, is not reachable by the
runner, and would otherwise appear nowhere in this view. The same conditional register applies — **no
sentence SHALL assert that a crash occurred** — and the recommendation SHALL name `/ptp:backlog-edit`.

The command SHALL NOT offer any affordance that performs, or triggers, reconciliation — doing so
would either make a read-only command write or make it invoke a write command. It SHALL name
`/ptp:backlog-edit` in its recommendation only, in the same way `/ptp:status` recommends a next
command without running it.

#### Scenario: An in-progress entry with a run baseline is flagged conditionally

- **WHEN** an entry has status `in-progress` and a non-null `runBaseline`
- **THEN** the view flags it and states it is un-reconciled from a crashed run only if no backlog run
  is currently live, without asserting that a crash occurred

#### Scenario: A null-baseline in-progress entry is surfaced as its own shape

- **WHEN** an entry has status `in-progress` and a **null** `runBaseline`
- **THEN** the view surfaces it distinctly from the baseline-set shape, states that no diff is available
  for it, names both a hand edit and a settling write group whose clear landed and whose commit did not
  as how it can arise, asserts no crash, and names `/ptp:backlog-edit`

#### Scenario: The view offers no reconciliation action

- **WHEN** the view flags a stale `in-progress` entry
- **THEN** it names `/ptp:backlog-edit` as the next command and performs no reconciliation, no status
  change, and no write of any kind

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
attribution unchanged; status → `pending`. **rerun anyway** — every id retained and none relabelled; status
→ `pending`, with the duplication acknowledged in the report. **promote** (per warned prefix) — the prefix
removed from `attributionWarnings` and appended to `changeEpics` as `user-confirmed-reconciliation`, or, if
already present there, the warning still removed and the existing element left with its attribution
unchanged and never appended a second time. **dismiss** (per warned prefix) — the prefix removed from
`attributionWarnings` and not added to `changeEpics`.

`attributionWarnings` SHALL be dispositioned in the same edit in every gated row. When an id disposition
and warning dispositions are combined, the resulting status SHALL be: `blocked` for **claim** with any
warning disposition; `pending` for **rerun anyway** with any warning disposition; `pending` for **disown**
with `dismiss` only; `blocked` for a warnings-only entry when any `promote` is present, `pending` when all
are `dismiss`. **disown** combined with any **promote** SHALL be refused as self-contradictory.

**Every edit that settles a stale `in-progress` entry — any disposition, the ungated reset of the first
table row, and a cancellation — SHALL clear `runBaseline` in the same write *group*, dispatched as a
payload write **before** the settling `status` commit.** The enumeration SHALL remain complete, since it is
what lets a lingering baseline mean an un-reconciled run and nothing else. The clear SHALL NOT be deferred
to a later invocation, and the settling `status` write SHALL NOT be dispatched before it.

Where the clear lands and the commit does not, the entry is left `in-progress` with a null `runBaseline` —
the residual the ordered write sequence accepts — and the operation SHALL report it per the settling-edit
report obligation: that the baseline was cleared and no transition was committed, the cleared value
verbatim, that a re-issued identical instruction converges while reconciliation will not re-run, and that
the entry remains gated.

An instruction against a gated entry that does not unambiguously name a disposition the table offers for
that entry SHALL be refused, and the refusal SHALL print the offered dispositions.

#### Scenario: Settling a stale entry clears the baseline before it commits

- **WHEN** any settling edit — an ungated reset, a disposition, or a cancellation — is applied to a stale
  entry and every dispatch lands
- **THEN** `runBaseline` is null and the status is the settled one, the clear having been dispatched before
  the commit

#### Scenario: A partial settle leaves the accepted residual and reports it

- **WHEN** the baseline clear lands and the settling status commit does not
- **THEN** the entry is `in-progress` with a null `runBaseline`, and the report names the cleared value
  verbatim, states that no transition was committed, and states that the entry remains gated

#### Scenario: A terminal-report-only stale entry is still gated

- **WHEN** an ordinary reset is requested for a stale entry whose `changeEpics` ids are all
  `terminal-report`
- **THEN** the reset is refused and the offered dispositions are **claim** and **rerun anyway**

### Requirement: Cancelling a blocked or stale in-progress entry carries the same guard

Cancelling a `pending` entry, or a `done` entry, SHALL be unconditional.

Cancelling a `blocked` entry SHALL require the identical acknowledgement that a `blocked` → `pending` reset
requires. The retained `changeEpics` and `attributionWarnings` SHALL survive the cancellation unchanged,
and no `runBaseline` step is performed.

Cancelling a stale `in-progress` entry SHALL require the identical acknowledgement, SHALL additionally run
the full recovery machinery — reconcile against `runBaseline`, require a disposition from the availability
table — and **SHALL clear `runBaseline` in the same write *group*, dispatched as a payload write before the
`cancelled` commit**. The clear is mandatory because `cancelled` is terminal and `/ptp:backlog-run` never
takes a `cancelled` entry, so a baseline left set could never be cleared by any later writer.

**The clear SHALL NOT be dispatched after the commit.** Committing `cancelled` first and clearing
afterwards would, on a partial failure, leave a terminal entry holding a baseline no writer could ever
clear — the permanent phantom this guard exists to prevent. Dispatching the clear first instead leaves, on
a partial failure, an entry still `in-progress` with a null baseline, which remains gated and on which the
cancellation guard **re-applies in full** — its acknowledgement included — on the next attempt. The
operation SHALL report that residual per the settling-edit report obligation.

When the post-reconciliation state falls on the availability table's ungated first row — no `changeEpics`
ids and no `attributionWarnings` — **no disposition SHALL be required and none SHALL be offered**, because
there is nothing to claim, disown, re-run, promote, or dismiss. The cancellation SHALL proceed on the
acknowledgement alone and SHALL still clear `runBaseline` before the commit. An entry SHALL never be
uncancellable for want of a disposition the table does not offer it.

In a cancellation edit the disposition SHALL govern the `changeEpics` outcome while the cancellation
governs the status, and **`rerun anyway` SHALL NOT be offered**, because it asserts an intent to redo the
work that the cancellation abandons.

#### Scenario: Cancelling a stale entry clears the baseline first

- **WHEN** a stale `in-progress` entry is cancelled with a valid disposition and acknowledgement and every
  dispatch lands
- **THEN** the entry ends `cancelled` with `runBaseline` null, the clear having been dispatched before the
  `cancelled` commit

#### Scenario: A partial cancellation never strands a terminal entry with a baseline

- **WHEN** the baseline clear lands and the `cancelled` commit does not
- **THEN** the entry is still `in-progress` with a null baseline, remains gated, and the report states that
  the cancellation guard re-applies in full on the next attempt

#### Scenario: An empty stale entry can still be cancelled

- **WHEN** a stale `in-progress` entry whose reconciliation yields no `changeEpics` ids and no
  `attributionWarnings` is cancelled with the acknowledgement
- **THEN** the cancellation succeeds without a disposition, and `runBaseline` is cleared before the commit
