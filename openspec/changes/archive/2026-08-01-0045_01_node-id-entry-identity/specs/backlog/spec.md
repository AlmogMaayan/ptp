# backlog — delta for 0045_01_node-id-entry-identity

Replaces ptp's minted `BK-NNNN` identifier with the board item's own GraphQL node id, and deletes every
rule that existed only to manufacture, validate, order by, or repair the minted one.

**Why REMOVED + ADDED rather than MODIFIED for the identity requirements.** OpenSpec matches a MODIFIED
block by its **header**, and for the identity, allocation, and orphan requirements the header is itself
the thing that is wrong — *"Backlog ids are backlog-native, store-derived…"* and *"An orphan item and an
**id-less card**…"* cannot be repaired by editing a body. The same reasoning `0042_03` recorded when it
moved the store from a file to a board applies unchanged. Requirements whose header survives are
MODIFIED in place.

## REMOVED Requirements

### Requirement: Backlog ids are backlog-native, store-derived, and outside the selector grammar

**Reason**: Its whole subject is an identifier ptp mints — the `BK-` prefix, the zero-padded minimum
width four, the case-sensitivity, `max + 1` allocation over the store's current contents, the
every-status-counted rule, the empty-backlog `BK-0001` case, and the numeric-not-lexicographic ordering
rule. None of it survives an identifier the store supplies.

**Migration**: Replaced by *The entry identifier is the board item's own node id* below, which keeps the
two obligations that outlive the format — that the identifier is derived from the store with no
persisted counter, manifest, or other state, and that backlog identifiers stay outside the
`ptp-change-selector` `epic:` / `story:` grammar and reserve no ptp change-epic numbers. The ordering
rule is not carried forward here: it is replaced by *Entries are ordered by the board's creation stamp
with a total tie-break* below, because an opaque identifier admits no numeric order.

### Requirement: An orphan item and an id-less card are refused usably and repaired in order

**Reason**: Every branch of the requirement is keyed on the **identity write's** outcome — identity
landed, identity failed, identity unresolved — and on the existence of a card carrying **no
`Backlog ID`**. With the identity stage deleted there is no identity row to key on, and with membership
deleted there is no id-less card: an item with no `Status` is an ordinary entry carrying a structural
defect.

**Migration**: Replaced by *A creation whose commit did not land leaves one repairable orphan shape*
below. The obligations that survive are carried forward verbatim in substance: the absent `status` is
not softened, no default is invented, **no compensating delete is offered**, the repair is stated in the
sequence's own order, and where the enumeration did not complete the report names every **observed**
candidate and says so rather than claiming a complete list.

## ADDED Requirements

### Requirement: The entry identifier is the board item's own node id

The entry `id` SHALL be the **board item's GraphQL node id**, an **opaque string** carrying no ptp-defined
format. It SHALL be supplied by the transport on every item, so it SHALL be required on read and SHALL be
satisfied **by construction**: a read SHALL NOT be able to produce an entry without one.

No identifier SHALL be allocated, minted, derived, or written by any ptp command. There SHALL be no
`max + 1` rule, no zero-padding, no allocation precondition, and no persisted counter, manifest, or
sentinel item. The identifier SHALL have **no writable carrier**, and no write stage, journal row, or
pre-write check SHALL apply to it.

Two identifiers SHALL NOT be able to collide and an identifier SHALL NOT be able to be malformed from
ptp's perspective, so a `duplicate-id` problem and a `malformed-entry` on `id` SHALL be **unreachable by
construction** rather than merely unlikely.

Backlog identifiers SHALL NOT be added to the `ptp-change-selector` `epic:` / `story:` selector grammar,
`ptp-change-selector` SHALL NOT be modified to read the backlog, and backlog identifiers SHALL reserve no
ptp change-epic numbers.

#### Scenario: An entry is identified without any ptp-minted value

- **WHEN** the read path produces an entry from a board item
- **THEN** the entry's `id` is that item's node id verbatim, no value was allocated, and no field on the
  board was written to establish it

#### Scenario: No command allocates an identifier

- **WHEN** `/ptp:backlog-add` creates an entry
- **THEN** it allocates nothing, writes no identifier, and the created entry's `id` is the node id the
  creation returned

### Requirement: Entries are ordered by the board's creation stamp with a total tie-break

The canonical `epics` order, the ready-set order, and the problem sort key's entry component SHALL all
use one key: the entry's **`createdAt`, ascending**.

An entry whose `createdAt` is **unusable** — absent, or raising a `malformed-entry` — SHALL order
**after** every entry with a usable one. The entry's **node id**, ascending by Unicode code point of its
canonical JSON serialization, SHALL be the **final tie-break in every case**, which is what makes the key
**total**: two entries MAY share a `createdAt`, and SHALL NOT share a node id.

The order SHALL be board-`createdAt` order and SHALL NOT be board order, column order, or any view's
position. The key SHALL NOT be node-id lexicographic order, node ids being opaque and not established as
monotonic, which would make the head of the ready set an accident of identifier encoding.

Determinism SHALL be claimed over the **produced document** and SHALL NOT be claimed over the store over
time.

#### Scenario: Entries order by creation stamp

- **WHEN** the board holds three items created at `2026-01-03`, `2026-01-01`, and `2026-01-02`
- **THEN** `epics` lists them in the order `2026-01-01`, `2026-01-02`, `2026-01-03`

#### Scenario: An entry with no usable stamp orders last

- **WHEN** one entry's `createdAt` is absent and two others carry usable stamps
- **THEN** the two stamped entries order first between themselves by stamp, and the unstamped entry
  orders after both

#### Scenario: Two entries sharing a stamp are separated by node id

- **WHEN** two entries carry the identical `createdAt`
- **THEN** they are ordered between themselves by node id ascending, and the order is total

### Requirement: A creation whose commit did not land leaves one repairable orphan shape

Where a creating operation's existence stage landed and its commit did not, the item SHALL exist on the
board carrying its full composed payload and — **on a board satisfying the write contract's premise that
creating an item does not populate the mapped `status` field** — **no `Status`**. That state SHALL be an
ordinary entry carrying a `malformed-entry` on `status` — structural, so entries still render and the
**ready set is withheld** — and SHALL NOT be described as an unmanaged item, as blocking nothing, or as a
defect of the identifier.

That premise SHALL be stated as **load-bearing** rather than assumed silently, the bound that formerly made
it safe — an item not being an entry until its identifier was written — having evaporated with the identity
stage. Where a board's **own automation stamps `Status` on add**, the premise does not hold and the item
will carry a `Status` this operation did not commit.

That case SHALL be **reported and SHALL NOT be worked around**. The report SHALL be grounded on what the
operation actually knows — the commit row's own outcome, and the `Status` **observed** by the verification
read the journal already performs — and SHALL NOT require distinguishing a board-stamped `Status` from a
committed one, which is not decidable from a value alone. Concretely: where the commit row did not land and
the item nevertheless carries a `Status`, the report SHALL name the observed value, SHALL NOT claim the
commit landed, SHALL NOT assert the value is the intended `pending`, and SHALL direct the user to inspect
the item before any repair. **No new detection step, no automation probe, and no compensating write SHALL
be introduced** — the obligation is on the report's honesty, not on a new branch of behavior.

The terminal report SHALL name the item by **board node id and title**, SHALL state that its `Status` is
unset and what an unset `Status` costs, and SHALL direct exactly one repair: **set the item's `Status` on
the board to the intended `pending`**, or repair it through `/ptp:backlog-edit` against that node id. The
payload-restore step SHALL be stated as **vacuous** wherever the creation call itself carried every
payload field, rather than directing an edit that would change nothing.

The absent `status` SHALL NOT be softened, no default SHALL be invented, and **no compensating delete
SHALL be offered**.

Where the item enumeration did not complete, the report SHALL name every **observed** candidate by board
node id and title and SHALL state that further candidates may exist; where it did complete, the report
SHALL NOT claim otherwise.

#### Scenario: A board that stamps Status on add is reported, not worked around

- **WHEN** a creation's commit row did not land and the item is nevertheless observed carrying a `Status`
- **THEN** the report names the observed value, does not claim the commit landed, does not assert the value
  is the intended `pending`, directs the user to inspect the item before any repair, and introduces no
  detection step, no automation probe, and no compensating write

#### Scenario: A failed commit leaves one named, repairable orphan

- **WHEN** a creation's existence stage lands on a board that does not stamp `Status` on add, and its
  `status` commit fails
- **THEN** the verdict is `uncommitted-partial (orphan item)`, the report names the item by node id and
  title, states that its `Status` is unset and that the ready set is therefore withheld, directs setting
  `Status` to `pending`, and offers no delete

#### Scenario: A hand-added card is an entry, not an unmanaged item

- **WHEN** a human adds a card to the board and sets no `Status`
- **THEN** it is an entry, a `malformed-entry` on `status` is reported naming it by node id, every entry
  still renders, the ready set is withheld, and `/ptp:backlog-edit` against that node id can repair it

## MODIFIED Requirements

### Requirement: The problem vocabulary is fixed, classified, and repairs nothing

Backlog validation SHALL be a pure function that returns an ordered list of problems and SHALL NOT
repair, coerce, or write anything.

The problem codes SHALL be a fixed vocabulary of **four** codes, reused verbatim by every command rather
than renamed or extended per command, and SHALL be reported under exactly these codes with exactly these
classes: `unparseable-file` (fatal), `unsupported-version` (fatal), `malformed-file` (fatal),
`malformed-entry` (structural). No command, skill, or store SHALL add a code to this vocabulary. The
codes `unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` SHALL NOT exist. The code
`duplicate-id` SHALL NOT exist, two board items being unable to share a node id, and `malformed-entry`
SHALL NOT be raisable on an entry's `id`, a node id being unable to be malformed from ptp's perspective.

The conditions that raise each code SHALL be those the store contract states, and the two file-derived
spellings SHALL be retained as opaque identifiers rather than renamed; report prose MAY name the store in
whatever terms suit it.

A **fatal** problem SHALL mean nothing further can be computed: no entries are rendered and no ready set
is computed. A **structural** problem SHALL leave individual entries renderable while making an
individual entry's own data untrustworthy — so the ready set is withheld. The split SHALL be retained
even though the structural class has a single member, because the two classes still permit different
things.

A writer SHALL refuse to write past any **fatal** problem, and past **no structural problem at all**. The
two structural refusal conditions the previous vocabulary carried — a `malformed-entry` on an entry's
`id`, and `duplicate-id` — SHALL NOT be replaced by any other structural condition, both having become
unreachable and the ordering key being total by construction over any document a read can produce. In
particular a `malformed-entry` on `createdAt` SHALL NOT make a store writer-ineligible, that field being
board-maintained with no setter, so refusing over it would make the store unrepairable through ptp. Every
structural defect SHALL therefore be writer-eligible, and no artifact SHALL refer to *the
writer-eligible structural defect* in the singular.

Problems SHALL be emitted in the code order above and, within one code, by a total key: the entry's
position in the canonical `epics` order, then the offending field name ascending lexicographically, then
the offending value ascending by Unicode code point of its canonical JSON serialization. No separate
final node-id component SHALL be carried, the canonical order already being total over entries.
Board-level problems, which name no entry, SHALL be emitted ahead of every entry-scoped problem of the
same code, ordered between themselves by the offending carrier or field name and then by the offending
value.

#### Scenario: Validation never modifies the store

- **WHEN** validation runs over a backlog containing any combination of problems
- **THEN** nothing in the store is changed and no problem is auto-corrected

#### Scenario: A structural problem still renders the entries

- **WHEN** the backlog carries a `malformed-entry` on one entry's `status`
- **THEN** every entry is still rendered individually, the ready set is withheld, and the problem is named

#### Scenario: A structural problem no longer blocks writers

- **WHEN** the backlog carries a `malformed-entry` on one entry's `status` and `/ptp:backlog-edit` runs
- **THEN** the writer proceeds, repairs the defect, and names the outstanding problem in its report

### Requirement: The ready set and its deterministic order are defined once over the produced document

The `ptp-backlog` skill SHALL define the ready set and its order, and any backlog runner SHALL reference
that definition rather than restating it.

An entry SHALL be **ready** when its `status` is `pending`. The ready set SHALL be the `pending` entries
ordered by the canonical order — `createdAt` ascending, entries with an unusable stamp last, node id
ascending as the final tie-break. There SHALL be no dependency predicate, no satisfaction table over
another entry's status, and **no topological pass**. The definition SHALL NOT be described as a relaxed
dependency filter, and SHALL NOT be described as a dependency conjunct evaluated and vacuously satisfied
over an empty edge set.

No `priority` field SHALL exist, and ordering SHALL read only materialized fields.

Determinism SHALL be claimed over the **produced document** — the document a single read produced — and
SHALL NOT be claimed over the store over time. A store that is not a snapshot cannot guarantee that two
reads see the same state, so the guarantee SHALL be that the ready set and its order are pure functions
of the document a read produced.

#### Scenario: Every pending entry is ready, in creation order

- **WHEN** the backlog holds four entries created in the order A, B, C, D whose statuses are `pending`,
  `blocked`, `pending`, and `done`
- **THEN** the ready set is exactly A, C, in that order

#### Scenario: Ordering is a pure function of the produced document

- **WHEN** the ready set and its order are computed twice over one document produced by a single read
- **THEN** both computations produce the same entries in the same order, and no guarantee is made about
  two separate reads of the store

### Requirement: Backlog writes are dispatched in a deterministic ordered sequence with `status` last

Every backlog write SHALL be dispatched as **one operation** — one pre-dispatch snapshot, one write
journal, one ordered sequence, and **at most one** `status` write — through exactly **three** stages, in
this fixed order:

| Stage | Contents | Applies to |
|---|---|---|
| **W1 — existence** | create the item with its composed title and body; capture and retain the item's board node id | creation only |
| **W2 — payload** | every **remaining** mapped field — every mapped field except `status` and, **on a creation operation only**, except any field the mapping carries inside the created item's title/body — the subject entry first, in the schema's **canonical field order**, then every other affected entry in canonical order | creation + edit |
| **W3 — commit** | the **single** `status` write | whichever operation writes `status` |

The previous sequence's **identity stage**, which wrote the entry's `id`, SHALL NOT exist: the identifier
is the item's node id, has no writable carrier, and is never written. The stages SHALL be **renamed
rather than renumbered around a gap**, and the artifacts SHALL state in place that the payload stage was
previously numbered W3, so a reader does not mistake the new W2 for the deleted identity stage.

The order SHALL be fixed rather than heuristic, and it SHALL be stated in exactly one place in the
shipped plugin surface.

`status` is written last for one reason, which SHALL be the only justification given: **`status` is the
only field that publishes a transition in the backlog state machine** — it is the field the ready set,
every guard's *from* row, and the runner's take all key on to decide what state an entry is in — so it is
written last so that **an entry never advertises a state its supporting fields do not yet back**. The
justification SHALL NOT be overstated: `runBaseline` is decision-bearing too, and that is the **reason**
for the order rather than a counterexample, those fields being **inputs** a decision procedure consults
once it knows the entry's state while `status` **selects** the procedure.

The remaining creation-scoped exclusion SHALL be stated as creation-scoped. On an **edit** no W1 runs, so
a title/body-carried field the edit changes **is** a W2 row, dispatched through the item's title/body
write; reading the exclusion as unconditional would leave such an edit with no planned row at all and
silently drop the user's request.

No mapped field SHALL be planned twice. W1's title/body fields, W2's remainder, and W3's `status` SHALL
be disjoint and SHALL together cover every mapped field **that has a writable carrier** exactly once, per
operation kind. `id`, `createdAt`, and `updatedAt` SHALL be **mapped but never written**, having no
writable carrier, and SHALL never be planned as a journal row.

`status` SHALL be an independently writable board field and SHALL NOT be carried in an item's title or
body; otherwise W3 could not exist as a separate stage.

**A mapped field SHALL be the unit of planning and a carrier SHALL be the unit of dispatch.** Several
mapped fields MAY share one writable carrier — the field mapping places `description`, `changeEpics`,
`attributionWarnings`, `runBaseline`, and `notes` on the item **body** — and where they do, every planned
row sharing a carrier SHALL be dispatched as **one** write of that carrier, at the canonical position of
its **earliest** constituent field, and those rows SHALL share that one write's outcome. Each planned row
SHALL additionally record **which carrier write dispatched it**, so rows sharing an outcome visibly share
a cause.

Three consequences SHALL be stated. Fields sharing a carrier **land together or not at all**, so a
partial failure that lands one and not another of them is **unreachable through that carrier**, and no
report SHALL present such a split as a live outcome while the mapping keeps them together. A pre-write
check SHALL be run **per planned field row**, and the halt it triggers SHALL stop the whole **carrier**
write, a carrier being unwritable in part.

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

#### Scenario: A creation is two dispatches

- **WHEN** `/ptp:backlog-add` creates an entry and the create call carries the item's title and body
- **THEN** the operation dispatches the create and then the `status` commit — two dispatches — no
  identifier is written, and the payload stage plans no further carrier write

#### Scenario: The deleted identity stage is not silently reused

- **WHEN** the shipped write contract is inspected
- **THEN** it names three stages, states that the previous identity stage is deleted rather than
  renumbered, and nowhere describes writing an entry's `id`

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
merge-written collections (`changeEpics`, `attributionWarnings`, `runBaseline` — three); the checked commit
field (`status` — one); **written, excluded from the check, with the reason recorded** (the outright-set
scalars `title`, `description`, `notes`, which no decision procedure reads — three); and **never written**
(`id`, `createdAt`, and `updatedAt`, which have **no writable carrier** — three) — summing to the entry
model's **ten** fields, so that no uncategorized field remains on which to hang a third check.

`id` SHALL be in the **never-written** bucket and SHALL NOT be in the written-but-excluded one. Its former
justification for exclusion — that it had no snapshot value because it was written onto an item the same
operation had just created — SHALL NOT be carried forward: it is now excluded for the stronger reason that
it is **never written at all**, having no writable carrier.

The fourth bucket SHALL NOT be read as an exclusion, an excluded field being one a writer may write blind
while these are fields it may not write at all; the wording SHALL cover all **three** of its members. The
inherited obligation to bump the modification stamp only on entries the operation actually changed SHALL be
recorded as discharged **by the board**, which stamps exactly the item a write touched.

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
- **THEN** every recognized entry field appears in exactly one of the four buckets, the buckets sum to ten,
  `id` appears in the never-written bucket alongside `createdAt` and `updatedAt`, and that bucket is not
  presented as an exclusion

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
2. **A committed-partial state is unreachable by construction**, nothing being dispatched after the
   commit stage, **W3**.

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
  exist yet and is represented by its composed intended values until W1 creates it; and
- when the operation **creates** an item, the **pre-existing match set** for its intended creation
  payload — which board items already match the payload W1 will be dispatched with. This census SHALL be
  **complete over the project** and SHALL read each item's payload carriers.

No snapshot SHALL read the store in order to allocate an identifier, no identifier being allocated.

Every decision of the operation SHALL bind to **this snapshot and to no earlier one**: writer eligibility,
the transition-table check, the recovery gate, reconciliation's diff, and the availability table.

**A writer that consumes something the read path withholds under degraded scope SHALL refuse.** Where the
transport can enumerate board items but cannot return archived ones, the read path raises no problem code
and still proceeds, but it withholds exactly one thing — the **ready set** — because an incomplete set of
`pending` entries can put the wrong entry at the **head** of the canonical order. A writer SHALL refuse
**exactly when it consumes it**, naming archived unreachability as the cause: `/ptp:backlog-run`, which
consumes the ready set, SHALL refuse at the top of the iteration. A withheld ready set SHALL **NOT** be
classified as an empty one, which would report the backlog exhausted when it is merely unreadable in part.
`/ptp:backlog-add`, `/ptp:backlog-edit`, and `/ptp:backlog-continue` SHALL proceed, consuming it not.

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

#### Scenario: Degraded scope refuses only the ready-set consumer

- **WHEN** the transport cannot return archived items
- **THEN** `/ptp:backlog-run` refuses at the top of its iteration naming archived unreachability, while
  `/ptp:backlog-add`, `/ptp:backlog-edit`, and `/ptp:backlog-continue` all proceed

#### Scenario: A withheld ready set is not an exhausted backlog

- **WHEN** `/ptp:backlog-run` recomputes and the read path withholds the ready set under degraded scope
- **THEN** the run refuses at that iteration naming the cause, and does not report the empty-ready-set
  terminal state

#### Scenario: An unreadable target halts before any write

- **WHEN** the target item cannot be read within the snapshot's retry budget
- **THEN** the operation halts before dispatching anything, the verdict is `refused`, and the report names
  the read that could not be completed

### Requirement: The backlog entry model is a versioned document read tolerantly from the store

The backlog document SHALL be, in memory, an object with exactly two recognized top-level keys:
`version` (an integer, `1` in this version) and `epics` (an array of entry objects, possibly empty).

Each entry object SHALL support exactly these ten recognized fields, in this canonical order: `id`,
`title`, `description`, `status`, `changeEpics`, `attributionWarnings`, `runBaseline`, `createdAt`,
`updatedAt`, `notes`.

- `id` SHALL be the **board item's node id**, an opaque string carrying no ptp-defined format.
- `title` SHALL be a non-empty string; `description` and `notes` SHALL be strings.
- `status` SHALL be one of `pending`, `in-progress`, `done`, `blocked`, `cancelled`.
- `changeEpics` SHALL be an array of objects `{ id, attribution }`, where `id` is a 4-digit ptp
  change-epic prefix as a string and `attribution` is exactly one of `terminal-report`,
  `folder-diff-unconfirmed`, or `user-confirmed-reconciliation`. Ids SHALL be unique within the array.
- `attributionWarnings` SHALL be an array of 4-digit change-epic prefixes as strings.
- `runBaseline` SHALL be either `null` or an array of 4-digit change-epic prefixes as strings.
- `createdAt` and `updatedAt` SHALL each be either `null` or an ISO-8601 UTC instant string.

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
rule, compose the entry in memory, and then **persist it as one operation of the ordered write sequence**
— item creation carrying the composed title and body, then `status: pending` as the single commit write,
with the pre-dispatch snapshot, the pre-write field check, and the write journal all applying. **No
identifier SHALL be allocated and none SHALL be written**: the created entry's `id` is the node id the
creation returned, so a creation SHALL be **two dispatches**. The entry's `status: pending` SHALL be the
operation's **commit**, not part of composition's write; composition itself is unchanged.

The command SHALL NOT claim that persistence is a single durable write, and SHALL NOT claim that no
intermediate state exists. An intermediate state — an item created and carrying its full payload, with its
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
- **THEN** the item is created with its title and body, `status: pending` is written last as the single
  commit, and no identifier write is dispatched at any point

#### Scenario: A partial creation is reported, not claimed away

- **WHEN** the item landed and the `status` commit then failed — the reachable partial shape under a
  mapping whose creation call already carries every body-borne payload field
- **THEN** the verdict is `uncommitted-partial (orphan item)`, the report names the orphan by **node id**
  and title, states that its `status` is absent, and directs the repair — which under that mapping is
  **setting `Status` alone**, every payload field having landed with the item — and the command does not
  claim the store is unchanged

#### Scenario: A refusal still writes nothing

- **WHEN** the writer-eligibility rule obliges a STOP
- **THEN** nothing is dispatched and the guarantee is scoped to the backlog store

### Requirement: /ptp:backlog-edit edits exactly one backlog entry in exactly one write

`/ptp:backlog-edit` SHALL edit exactly one backlog entry per invocation and SHALL persist every mutation
of that invocation as **exactly one operation** of the ordered write sequence — one pre-dispatch snapshot,
one journal, one sequence, one commit. "One write" in this requirement's name and in every artifact citing
it SHALL be read as **one write group**, the store offering no whole-document write.

`/ptp:backlog-edit` SHALL take the **first whitespace-delimited token** of its argument text — after the
`model:` token is stripped — as its **target**, matched against the read set by **exact board-node-id
equality**, and SHALL **directly target** exactly one entry per invocation. The remainder SHALL be the
free-text edit instruction. A missing first token, an empty instruction, or a first token matching no entry
SHALL be refused; the unmatched-target refusal SHALL **list every entry's node id and title** so the caller
can retarget without a second command.

The positional-count rule SHALL NOT be carried forward: no rule SHALL count target identifiers appearing
inside the free-text instruction, and no artifact SHALL state that an identifier named mid-instruction is a
mutation operand rather than a second target. That rule existed only because the previous identifier had a
recognizable shape that could appear mid-sentence; an opaque node id has none, so the first-token rule
replaces it outright and is strictly simpler.

The accepted cost SHALL be stated rather than hidden: an invocation whose first token is ordinary prose
matches no entry and is refused, printing every valid target. For a write command a refusal that never
guesses and never writes SHALL be preferred to a shaped grammar that might.

The grammar's premise SHALL be recorded rather than assumed: a whitespace-delimited first token resolves a
node id only because node ids **carry no whitespace**, which is a property of the transport's identifiers
and SHALL NOT be restated as a ptp-imposed format on an identifier this change makes opaque. A node id that
violated it would make the first token a strict prefix, which matches no entry under exact equality and
therefore **refuses**; no quoting or escaping form SHALL be introduced for that fail-safe case.

Entry identifiers SHALL NOT be routed through `ptp-change-selector`, whose `epic:` / `story:` grammar
addresses change folders only.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model`, an invalid or duplicated candidate STOPping
before the guard and before any spawn; require both a positional node id and a **non-empty edit
instruction** in the text remaining after that token is stripped, and otherwise STOP in the outer session —
before the branch guard and before any main run — reporting what is missing and never inventing a mutation;
run the `ptp-branch-guard` preamble; then start exactly one `ptp-run-at-model` main run at the resolved
target, defaulting to `opus.high`, whose prompt states that the main run's own branch-guard check is a no-op
and that it must not launch `ptp-branch-prep`. The main run SHALL start no further main run.

The command SHALL run its steps in this fixed order: (1) read and validate through the writer-eligibility
rule, STOPping exactly where that rule obliges a writer to STOP — **any fatal problem, and no structural
problem at all** — and proceeding over every structural defect, naming every outstanding structural problem
in the report; (2) resolve the target entry; (3) classify the instruction into a mutation set; (4) check any
requested status change against the transition table **first** — refusing a no-op write, a row absent from
the table, and every runner-only row there, naming the row and its performer, so that an illegal request is
never instead answered with an availability table it cannot satisfy — and then apply the recovery gate
whenever the target's status is `in-progress` and the instruction would change **its status**, reconciling
first when the entry is stale and evaluating the gate on the entry's existing holdings alone when
`runBaseline` is null; an edit touching only fields of an `in-progress` entry is not recovery-gated;
(5) apply the user's own edits; (6) **persist every mutation of the invocation as one operation of the
ordered write sequence**, including every `runBaseline` clear, with the pre-dispatch snapshot, the pre-write
field check, and the write journal all applying; (7) report.

A requested `status` repair SHALL reach a `Status` that is **unset or out of enum**, both being a
`malformed-entry` on `status` with no *from* row in the transition table and both being repairable through
this command.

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

#### Scenario: The first token is the target, matched exactly

- **WHEN** `/ptp:backlog-edit <node-id> "set status to blocked"` is invoked and that node id names an entry
- **THEN** the first token resolves the target by exact node-id equality, the remainder is the instruction,
  and no identifier appearing inside the instruction is treated as a second target

#### Scenario: An unmatched first token refuses and prints every target

- **WHEN** the first token matches no entry — including the case where it is ordinary prose such as `fix`
- **THEN** the command refuses, lists every entry's node id and title, writes nothing, and does not guess a
  target

#### Scenario: Every mutation of one invocation lands in one operation

- **WHEN** one invocation changes a field, applies a disposition, and clears `runBaseline`
- **THEN** all of those changes are planned in one journal and dispatched in the sequence's fixed order,
  with the `runBaseline` clear preceding the status commit

#### Scenario: A structural defect no longer stops the repair command

- **WHEN** the read carries a `malformed-entry` on some entry's `status` and no fatal problem
- **THEN** the command proceeds, repairs an unset or out-of-enum `Status` where instructed, and names every
  outstanding structural problem in its report

#### Scenario: A refusal at any step writes nothing

- **WHEN** the transition-table check refuses the requested status change
- **THEN** nothing is dispatched, and the guarantee is stated as scoped to the backlog store

#### Scenario: A failure mid-sequence is not described as a refusal

- **WHEN** a payload write fails after an earlier one landed
- **THEN** the verdict is `uncommitted-partial`, the journal names both rows, and the command does not
  claim that nothing was written

### Requirement: A single canonical skill owns the backlog board contract

The system SHALL provide a single canonical skill (`ptp-backlog`) that owns the epic backlog's store
identity, entry model, read protocol, **identity rule**, validation vocabulary, and ready-set
definition — the same single-source-of-truth pattern as `ptp-branch-guard` (branch safety),
`ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role resolution), and `ptp-parallel-fanout`
(fan-out safety). Commands SHALL reference this skill rather than restating any part of the contract. No
artifact SHALL describe that skill as owning an **id-allocation** rule, none existing.

The backlog SHALL be stored on **one GitHub Projects v2 board per repository**, resolved through the
configuration and capability preflight that the GitHub Projects transport contract owns. There SHALL be
no local backlog file, no second store, and no fallback store of any kind. No ptp command SHALL read,
create, modify, or delete `openspec/backlog.json`.

A backlog file left on disk by an earlier ptp SHALL be treated as legacy data: it SHALL NOT be read,
parsed, validated, migrated, moved, or deleted, and ptp SHALL NOT add, modify, or remove any ignore or
attribute rule covering it.

No part of the backlog contract SHALL rely on version control, or on any other external mechanism, as a
recovery mechanism for a lost or overwritten backlog write — the board is not assumed to be backed up by
anything.

#### Scenario: A command needs the entry model or the validation rules

- **WHEN** a ptp command needs the backlog's store identity, field set, read protocol, identity rule,
  validation problem codes, or ready-set definition
- **THEN** it references the `ptp-backlog` skill for them, rather than restating any of them

#### Scenario: A legacy backlog file is left untouched

- **WHEN** a repository contains an `openspec/backlog.json` written by an earlier ptp and any backlog
  command runs
- **THEN** the file is neither read nor parsed nor migrated nor deleted, and no backlog operation depends
  on it in any way

### Requirement: A write journal records one row per planned field with exactly one of six outcomes

Before dispatching anything, an operation SHALL build an in-memory **write journal** of one row per planned
**field**, in dispatch order, carrying its ordinal, the **carrier write** that dispatches it, the entry's
**board node id**, the mapped field (or a creation marker for W1), the intended value (elided past a stated
length), and the outcome.

The `entry` column SHALL carry the board node id and nothing else. It SHALL NOT carry a ptp-minted
identifier and SHALL NOT carry an **intended** identifier marked unbound — no identifier being allocated,
there is no intended value to name. On a creating operation the node id SHALL be the one **captured at W1**,
or the one **recovered from the board scan** where W1's response was ambiguous; where the scan never settles
it, the report SHALL state exactly that rather than printing an identity the operation does not have.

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

#### Scenario: The journal names an entry by its node id alone

- **WHEN** a creating operation's journal is rendered
- **THEN** every row's entry column carries the board node id captured at W1 or recovered from the scan, no
  row carries an intended identifier marked unbound, and where the scan never settled the id the report says
  so rather than printing one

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
| `uncommitted-partial (orphan item)` | the same failure condition **and** W1 landed **and** the item is still on the board, so an item exists whose `Status` is unset, its status **absent** rather than prior |
| `unresolved-create` | W1's response was ambiguous and the board scan could not settle whether an item was created. Reachable **only** at W1 |
| `unresolved-commit` | the commit row is `unresolved`, so the transition **may or may not** have committed. Reachable **only** at **W3**, and only for an operation that plans one. On a **creation** the orphan label SHALL still be withheld — asserting an orphan would assert the commit failed — but the report SHALL additionally state that the item's `status` may be **absent**, that an absent `status` withholds the ready set for the whole backlog, and that the user should inspect the item and apply the orphan repair only if `Status` is unset, asserting neither outcome |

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
does **not**, creating a **second item** carrying its own distinct node id — so a creation's
partial-failure report SHALL NOT direct a re-run of the add. The asymmetry SHALL NOT be attributed to
identifier allocation, none occurring.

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
card as proof the creation landed, and the operation would adopt a card it never created as its own
entry — reporting its node id as the created entry's `id` and dispatching the `status` commit onto it.
Only a scan that **enumerated every item in the project** MAY yield the `failed` row,
because `failed` asserts nothing was created; a scan that cannot be completed for any reason SHALL be
`unresolved-create` and SHALL NOT be `failed`. The match predicate SHALL be the **creation payload
itself** — the composed title and body the creation was dispatched with — nothing narrower being available,
the item's node id coming into existence only with the item and being exactly what the scan is trying to
establish.

Cost SHALL be **reported, not capped**: the report states the number of calls dispatched, and no ceiling
refusal SHALL be added, a cap making a legitimate large operation impossible with no safe alternative.

#### Scenario: A timed-out field write is verified, not retried

- **WHEN** a payload write times out
- **THEN** that one field is re-read and the row is recorded landed or failed accordingly, and the write
  is not re-sent

#### Scenario: A pre-existing lookalike card is not mistaken for the creation

- **WHEN** an ambiguous creation's scan finds one card matching the payload that was already in the
  snapshot's match set, and no other
- **THEN** the row is `failed`, the operation halts, and no `status` commit is dispatched onto that card

#### Scenario: An incomplete scan is never reported as nothing-created

- **WHEN** the board scan cannot enumerate every item
- **THEN** the verdict is `unresolved-create`, and the report does not assert that nothing was created
