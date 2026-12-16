# Spec delta — 0041_05_github-projects-write-path

**Capability target.** This delta is written against the existing **`backlog`** capability
(`openspec/specs/backlog/spec.md`), which already owns the `/ptp:backlog-add` and `/ptp:backlog-edit`
contracts this slice modifies. `0041_04` carries a backend-specific capability
(`specs/backlog-github-projects/spec.md`) and is the likelier home for backend-scoped material, so this
file moves there **unchanged** at apply time if that is where the backend capability landed — task 1.5
decides it and records which was used. Nothing in the requirements below depends on which file holds them.

Every requirement below is **ADDED**. No existing requirement is rewritten: the JSON backend's
single-write requirements remain true for the JSON backend, and the requirement *The one-write requirements
are backend-scoped and Projects substitutes the ordered sequence* states the backend
scoping that keeps them consistent with this slice rather than reproducing and editing them.

**The first requirement is the backend's capability declaration**, and every requirement after it is scoped
by it: this backend declares **`atomic: false`** — so the ordered sequence, the journal, and the re-read
rules below **are** the substitute contract `0041_02` requires of a non-atomic backend — and
**`dependencyTracking: false`** — so no requirement below defines any write, journal row, check, or
detection invocation for `dependsOn`, `dependencyEvidence`, or `dependencyRejected`.

## ADDED Requirements

### Requirement: The Projects backend declares `atomic: false` and `dependencyTracking: false`

The GitHub Projects backend SHALL declare, against the store contract's **backend-capability flags**:

- **`atomic: false`** — the backend offers **no** whole-document write at any layer under any client, so
  the store contract's `write-document` obligation to persist a complete document as **one durable
  operation, never partially**, cannot be satisfied. The declaration SHALL be explicit; the backend SHALL
  NOT be presented as atomic, effectively atomic, or as writing once.
- **`dependencyTracking: false`** — the backend stores **no** `dependsOn`, **no** `dependencyEvidence`, and
  **no** `dependencyRejected`, and dependency detection SHALL NOT be invoked against it. Not partially and
  not in a degraded form: detection SHALL never run on this backend.

Because it declares `atomic: false`, the backend SHALL supply the **substitute contract** the store
contract requires of such a backend **in place of** atomicity, and the ordered write sequence, the
status-commit invariant, the pre-dispatch snapshot and pre-write field check, the write journal with its
full partial-failure report, and the prohibition on compensating writes — all required below — **are** that
substitute in its entirety. No second or parallel write contract SHALL be stated.

Both flags are defined by the **store contract**, not here; this requirement SHALL be read as a
**declaration against them**, never as their definition. Where the store contract does not offer both
flags, the Projects write path SHALL NOT be implemented, since the declaration would have nowhere to be
recorded and the write path would contradict an unconditional never-partially obligation.

**The `atomic: false` declaration SHALL be recorded where the store contract's omission rule reads it.**
That contract requires a backend to state its declarations in its own skill and rules that an **omitted**
declaration means `true`. Therefore the declaration SHALL appear on the **registered** backend — the skill
the backend registry resolves this backend's `backlog.system` values to, and/or that registry row — and
SHALL NOT be recorded **only** in the write-path skill this change adds. Were it recorded only there, the
registered backend would be silent on `atomic`, the omission rule would hold this backend to the
never-partially guarantee it cannot satisfy, and the merged contract would carry exactly the contradiction
the flag exists to remove. The substitute contract itself SHALL remain owned by the write-path skill.

**The partial-failure obligation SHALL be satisfied including where a row's fate is unknowable.** The store
contract states that obligation as reporting exactly which fields and items landed and which did not. Every
settled row SHALL be reported that way. A row the writer genuinely cannot settle — an ambiguous write whose
verification read cannot be completed, or an ambiguous creation whose scan is indeterminate — SHALL be
reported as **unknown** rather than as landed or not landed, and that SHALL be read as satisfying the
obligation rather than as an exemption from it: the obligation forbids a report asserting an outcome it does
not have or implying an atomicity that did not happen, and choosing `landed` or `failed` for an unknowable
row would assert precisely such an outcome.

Because `dependencyTracking` is `false`, this contract SHALL define **no** write for `dependsOn`,
`dependencyEvidence`, or `dependencyRejected`, **no** journal row for one, **no** pre-write check category
for one, and **no** invocation of detection.

The handling a dependency-editing **request** receives on this backend SHALL be defined **here**. The store
contract defines the *interface* half — that the edge, evidence, and rejection write points do not exist — and
**delegates** the wiring of the writer commands to the slice that ships a non-tracking backend, which is this
one; the outcome SHALL NOT be attributed to the store contract, which would leave it owned by neither.

#### Scenario: The backend declares its capabilities rather than implying them

- **WHEN** the Projects backend is registered against the store contract
- **THEN** it declares `atomic: false` and `dependencyTracking: false`, both recorded on the registered
  backend so that the store contract's omitted-means-`true` rule reads them rather than defaulting either
- **AND** the ordered write sequence, the status-commit invariant, the journal, and the re-read rules are
  named as the substitute contract its `atomic: false` declaration obliges it to supply

#### Scenario: No dependency field is ever written on this backend

- **WHEN** an operation persists an entry on the Projects backend
- **THEN** no write, no journal row, and no pre-write check exists for `dependsOn`,
  `dependencyEvidence`, or `dependencyRejected`, and dependency detection is not run
- **AND** the omission is by capability declaration rather than by deferral, so no degraded or partial
  dependency write is substituted

#### Scenario: An edge-editing request is refused rather than silently dropped

- **WHEN** `/ptp:backlog-edit` is asked to add, remove, or reject a dependency edge on the Projects backend
- **THEN** the request reaches the backend-selected persistence step and is refused there, naming that the
  resolved backend does not track dependencies and that no field exists for the edit to write
- **AND** nothing is dispatched, so the verdict is `refused`, and no seventh verdict or additional journal
  outcome is introduced for the case
- **AND** a request that combines the edge edit with an otherwise-legal field edit is refused **whole**, so no
  part of it is applied

### Requirement: The Projects write path dispatches a deterministic ordered write sequence

A backlog operation on the GitHub Projects backend SHALL be dispatched as an **ordered sequence** of
**individually dispatched writes**, in exactly four stages, because that backend offers **no atomic
whole-document write** — a project item's **field values** can be updated only one field per call, and aliased
GraphQL mutations execute serially with no transaction and no rollback. The sequence SHALL NOT be characterized
as consisting **only** of single-field writes: the existence stage is an **item creation** carrying the item's
title and body and is **not a field write at all**, and a write to a title/body-carried field sets the item's
title or body rather than one custom field. That distinction SHALL be preserved wherever the contract relies on
it — in particular the claim that an ambiguous outcome is resolvable **exactly** by re-reading one field is
scoped to **field-value** writes, which is precisely why the existence stage needs its own recovery:

1. **W1 — existence:** create the item and retain its board node id (creation operations only).
2. **W2 — identity:** write the entry's `id` field (creation operations only).
3. **W3 — payload:** every **remaining** mapped field — every mapped field except `status` and, **on a
   creation operation only**, except the `id` already written at W2 and any field the mapping carries
   inside the created item's title/body, which W1 therefore already wrote — the **subject** entry first in
   the schema's canonical field order, then **every other affected entry in ascending numeric backlog id**,
   each in canonical field order. Those two exclusions SHALL be **creation-scoped**: on an operation that
   creates nothing, no field is excluded on either ground, so a field the mapping carries in title/body
   SHALL receive a W3 row whenever the operation changes it, dispatched through the item's title/body write.
   The contract SHALL NOT be written so that an edit to such a field has no planned write. Because the
   backend declares `dependencyTracking: false`, the mapped set this stage ranges over SHALL contain **no**
   dependency field; it SHALL likewise contain **no timestamp**, `createdAt` and `updatedAt` being carried by
   board-owned stamps with no writable carrier. On this backend the payload stage therefore covers title/body
   where changed, `notes`, `changeEpics`, `attributionWarnings`, and `runBaseline`, and nothing else.
   The **cross-entry clause SHALL be understood as vacuous on this backend and SHALL be retained anyway**:
   the only writer that ever produced a second affected entry was detection's reverse edge, which never
   runs here, so every payload row belongs to the subject entry or to the item the operation created. It is
   retained because it is what keeps the dispatch order **total** should a multi-entry operation ever exist,
   and it SHALL NOT be read as permitting a dependency write.
4. **W4 — commit:** the **single** `status` write, planned only by an operation that writes `status`. An
   operation that writes none — a field-only edit — SHALL have **no** W4 row, and the
   status-commit invariant SHALL be **vacuous** for it rather than treated as violated.

The order SHALL be **total**: no two planned writes may tie on dispatch position. The four stages SHALL
also be **disjoint** and SHALL together cover every mapped field the operation writes **exactly once**, so
that no field is ever
planned as two writes. That partition SHALL be read **per operation kind**: on a creation operation the
stages are as listed, while on an operation that creates nothing the existence and identity stages are empty
and every mapped field the operation changes falls to the payload stage, with only `status` held back for the
commit. Both forms SHALL be total and disjoint over the fields that operation writes. Further, `status`
SHALL be an independently writable field rather than one carried
inside the created item's title/body, or the commit stage could not exist separately. The **creation call
SHALL NOT itself populate the mapped `status`** — neither through a field default nor through a board
automation that sets it when an item is added — because the commit stage is the point at which the entry's
state becomes observable, and a status applied at creation would publish an entry before its payload writes
land, placing it in the ready set for a runner to take while its own payload is still missing. Where the board can
apply such a status, the write path SHALL NOT be implemented against it until that is resolved. The sequence, its
stage names, and its ordering SHALL be stated in exactly **one** place across the shipped plugin surface
(`skills/`, `commands/`, `README.md`) — the specification's own statement of the rule being outside that
scope — and the
commands that consume it SHALL cite that place rather than restate any part of it. The field mapping
this sequence writes through is `0041_04`'s and SHALL NOT be restated; the transport is `0041_03`'s and
SHALL NOT be restated.

#### Scenario: An add dispatches in stage order

- **WHEN** `/ptp:backlog-add` creates an entry on the Projects backend
- **THEN** the item is created first, the new entry's `id` is written next, then the subject entry's
  remaining non-`status` payload fields in canonical order, and **finally** the subject entry's `status`
- **AND** the dispatch order is reproducible from the operation's inputs alone
- **AND** no dependency field appears among the planned writes, and detection was not run

#### Scenario: The cross-entry ordering rule is stated but unreachable

- **WHEN** the ordered-sequence contract is read on this backend
- **THEN** its rule that any further affected entry follows the subject in ascending numeric backlog id
  stands as the total-order guarantee, ordered numerically and never lexicographically
- **AND** no operation on this backend produces a second affected entry, detection never running, so the
  rule is documented as vacuous rather than as a live write path

### Requirement: The primary write is first and the `status` write is last

The **primary write SHALL be first** — item creation for `/ptp:backlog-add`, and for
`/ptp:backlog-edit` the user's own requested field edits, which SHALL lead stage W3. On this backend there
is no detection-produced reverse-edge write for them to lead **ahead of**, detection never running, so the
rule reduces to *the subject's own fields open the payload stage*; that reduction SHALL be stated rather
than left implying a reverse-edge write this backend never issues. The **single** component that SHALL move
to the end of the sequence is `status`.

The justification SHALL be stated **once**, and SHALL be stated in its **precise** form rather than the
overbroad one: `status` is the only field that **publishes a transition** in the backlog state machine —
the field the ready set, every status guard's *from* row, writer eligibility's status checks,
and the runner's take all key on to decide **what state an entry is in** — so it is
written last so that **an entry never advertises a state its supporting fields do not yet back**. That list
SHALL NOT cite detection's target-status refusal as a reader here, since detection does not run on this
backend.

The contract SHALL NOT claim that `status` is the only field any decision procedure reads, because that is
false: `runBaseline` is read by the stale-`in-progress` flag, the recovery gate, and reconciliation's diff.
It SHALL instead state the distinction that makes the ordering follow — such fields are **inputs** a
decision procedure consults once the entry's state is known, whereas `status` **selects** the procedure —
so every decision-bearing payload field SHALL land before the commit write, and those whose stale read
could invert a decision SHALL be covered by the pre-write field check.

W1 before W2 before W3 SHALL be stated as a **structural necessity**, not a policy choice: no field can
be written onto an item that does not exist, and an item carrying no `id` field is unaddressable by
every ptp command, so identity is written first after existence. Fields the mapping places in the
created item's title/body are written **by the creation call itself** and SHALL NOT be planned as
separate writes.

#### Scenario: A settling edit clears `runBaseline` before it commits the status

- **WHEN** `/ptp:backlog-edit` cancels a stale `in-progress` entry under guard 2, which mandates a
  `runBaseline` clear in the same write
- **THEN** the `runBaseline` clear is dispatched as a W3 payload write and the `cancelled` status write
  is dispatched last
- **AND** a failure before W4 leaves the entry `in-progress`, so guard 2 re-applies cleanly, rather
  than leaving a `cancelled` entry holding a baseline no later writer could ever clear

#### Scenario: The status-last justification is not duplicated

- **WHEN** the shipped plugin surface (`skills/`, `commands/`, `README.md`) is searched for the
  justification
- **THEN** it resolves in exactly one file there, and every other mention on that surface is a citation
- **AND** the specification's own statement of the rule is not counted as a duplicate

### Requirement: No `status` write is dispatched until every payload row has reached its intended value

The Projects write path SHALL satisfy the **status-commit invariant**: **no `status` write is
dispatched until every payload row of the operation has reached its intended value.** A payload row SHALL
count as having reached its intended value when its outcome is `landed`, `landed (verified by re-read)`, or
`skipped-identical` — a skipped row's value is already correct on the board, which is what the commit
requires, and demanding that every payload row have *landed* would forbid the commit on any operation that
left one field unchanged. The invariant SHALL forbid committing over a payload row that is `failed`,
`not-dispatched`, or `unresolved`. Two consequences SHALL be stated:

1. A partial failure **never advances an entry's status** — the guarantee being about **this operation's own
   writes**: no `status` write of this operation landed, so **this operation committed no transition**, and
   every **pre-existing** touched entry is left at the status the snapshot observed, with some subset of its
   payload fields updated. The contract SHALL NOT state this as a promise that the entry is **certainly**
   still at that status, because the pre-write check is a detector and not a lock: a concurrent hand edit
   within the residual window, or a human removing the item, can change or remove it without this operation
   having done so. An item the operation itself created
   SHALL NOT be described as keeping a prior status, since it never had one: its `status` is **absent**
   until the commit write, and the guarantee for it SHALL be stated as **no status transition was
   committed**.
2. A **committed-partial** state is **unreachable by construction**, because nothing is dispatched
   after W4.

Consequence 2 SHALL be written as a **derivation** from there being **at most one** `status` write per
operation, never as a bare assertion. To keep that premise true, an operation that would write `status`
on **more than one** entry SHALL be **refused before W1** and reported as an **upstream contract
violation**, not as an ordinary refusal.

The unit of this invariant, of the write journal, and of that backstop refusal SHALL be defined once as a
single **operation**, and SHALL be defined as one **write group** rather than as one command invocation:
one pre-dispatch snapshot, one journal, one ordered sequence, and at most one `status` write. One command
invocation MAY execute **one or more** operations, sequentially: `/ptp:backlog-add` and
`/ptp:backlog-edit` each execute **exactly one**, which is what makes their persistence step a single
substitution, while a caller that must settle the status of
**N** entries SHALL issue **N sequential operations**, each with its own snapshot, journal, and commit
write, and SHALL NOT assemble one operation carrying N commit writes. The backstop refusal therefore
constrains the **shape of an operation** and SHALL NOT be read as limiting the number of entries an
invocation may ultimately settle.

#### Scenario: Settling several entries is several operations, not one

- **WHEN** a caller must move more than one entry's `status` in the course of its work
- **THEN** it issues one operation per entry, each with its own snapshot, journal, and single commit write
- **AND** an operation constructed with two commit writes is refused by the backstop rather than dispatched

The contract SHALL state what is lost: an intermediate state is now **observable**, so the guarantee is
downgraded from **invisible** to **inert and reported**. The contract SHALL NOT describe the sequence as
atomic, effectively atomic, or all-or-nothing.

#### Scenario: A payload failure leaves the status untouched

- **WHEN** a W3 write fails partway through an operation that would have set `status: done`
- **THEN** no `status` write is dispatched, so this operation commits no transition
- **AND** the report names the `in-progress` status the snapshot observed and states that **this operation
  committed no transition**, rather than promising the entry is certainly still at that status

#### Scenario: A multi-entry status write is refused as an upstream contract violation

- **WHEN** an operation is constructed that would write `status` on two entries
- **THEN** it is refused before any write is dispatched, and the refusal names it an upstream contract
  violation rather than an ordinary refusal

### Requirement: A pre-dispatch snapshot binds every decision of the operation

Because there is no document to read-modify-write, `ptp-backlog`'s never-a-blind-write rule SHALL be
satisfied by a **pre-dispatch snapshot**: immediately before the first write — after every **static**
refusal check, meaning one decidable without reading the board — the writer SHALL re-read, through
`0041_04`'s read path, **every pre-existing item the operation will write to**, and, when the operation
allocates an id, **every item's `id`**, since allocation is `max(numeric part) + 1` over current contents.

When the operation **creates an item**, the snapshot SHALL additionally record the **pre-existing match set**
for the intended creation payload — which board items, if any, already match the payload the creation call
will carry. That record is what makes the ambiguous-creation recovery sound: without it, a scan finding one
matching item cannot distinguish a **newly created** item from one that already looked that way, and the
operation could write its freshly allocated `id` onto a card it did not create.

An item the operation itself creates SHALL NOT be part of that read set — it does not exist yet — and SHALL
be represented by its **composed intended values** until the creation stage creates it.

Every **board-state-derived** check SHALL be evaluated **on** the snapshot and therefore SHALL follow it,
and SHALL remain free to refuse: writer eligibility, the transition-table check, and the recovery gate all
refuse on what the snapshot shows. The contract SHALL state this static-versus-state-derived split
explicitly, so that "after every refusal check" and "every decision binds to the snapshot" are not read as
an impossible ordering.

**Every** decision of the operation SHALL be evaluated against that snapshot and against no earlier
one: writer eligibility, the transition-table check, the recovery gate, reconciliation's diff, the
availability table, and id allocation. Each SHALL be cited to its owning contract and SHALL NOT be restated.
Detection's write-target filter and its whole-candidate-set cycle check SHALL NOT appear in that list on
this backend, since detection is never invoked here and a snapshot-bound decision that cannot occur SHALL
NOT be specified as though it could.

The write-target read set is a **floor**, and on this backend nothing raises it. The reader that would have
raised it is **dependency detection** — which entries get written would be decided **by** detection, making
a write-target-only read set circular, and its whole-candidate-set cycle check would be a whole-board
decision that must not be evaluated against a partial board. Because the backend declares
`dependencyTracking: false`, neither applies: the write-target set is determined by the request alone — the
subject entry, plus the item a creation operation creates — and there is no whole-board decision to make.
What that removes SHALL be understood as the **in-full** read of every item and the circularity, **not**
board-wideness itself: on a creation operation the snapshot enumerates the board **twice**, once for **id
allocation** (requiring every item's `id`) and once for the **creation-payload match set** (requiring every
item's payload carriers, the match predicate being the composed payload). Neither SHALL be read as requiring
every item **in full**, and that SHALL be the reduction claimed — not a smaller count of board-wide reads. On
an operation that creates nothing and allocates no id, the snapshot SHALL read only the items it will write to
and SHALL NOT be board-wide. The match-set census SHALL be **complete** over the project, since the
ambiguous-creation `failed` outcome asserts nothing was created and SHALL NOT rest on a partial census.
Should a whole-board decision ever be introduced, the
general rule SHALL apply: it is evaluated **on** the snapshot, so the snapshot SHALL cover what it reads,
and the writer SHALL NOT substitute an earlier read for it.

Because the snapshot is a **read**, the writer SHALL be permitted bounded retries with backoff on **any**
failure of any of its reads. If those retries are exhausted, the writer SHALL halt **before dispatching
anything**: no write SHALL be dispatched, every row it was able to plan SHALL be `not-dispatched`, the verdict
SHALL be `refused`, and the report SHALL name **which read could not be completed** rather than reporting a
difference or a decision that was never made. Where the failure prevented the journal from being planned at
all, the report SHALL say so and the journal SHALL be empty; the verdict SHALL be `refused` in either case,
since nothing was dispatched. The writer SHALL NOT proceed on a snapshot it knows to be incomplete.

#### Scenario: An unreadable snapshot refuses instead of writing

- **WHEN** the pre-dispatch snapshot cannot read an item the operation would write to, and bounded retries do
  not succeed
- **THEN** nothing is dispatched, the verdict is `refused`, and the report names the read that could not be
  completed
- **AND** the operation does not proceed on the partial snapshot

#### Scenario: Allocation reads the board immediately before writing

- **WHEN** `/ptp:backlog-add` allocates an id on the Projects backend
- **THEN** it re-reads every item's `id` in the pre-dispatch snapshot and allocates from that snapshot
- **AND** it does not carry an id computed from an earlier read in the same session

### Requirement: A pre-write field check guards merge-written fields and `status`

Immediately before dispatching a write to any of the following **on a pre-existing item**, the writer SHALL
re-read **that one
field of that one item** and require it to equal the pre-dispatch snapshot's value:

- the **merge-written collection fields** `changeEpics`, `attributionWarnings`, and `runBaseline`, because
  each is stored as a **single
  serialized value**, so appending to one is a **field-scoped read-modify-write** and a blind overwrite
  would silently drop a concurrent hand edit; and
- **`status`**, because it is the commit point and the only field whose stale read can produce a wrong
  transition.

That first category SHALL be **three** fields and not six. `dependsOn`, `dependencyEvidence`, and
`dependencyRejected` are merge-written wherever they are stored, but this backend declares
`dependencyTracking: false` and so never writes them; they SHALL be recorded as **unmapped on this
backend** rather than as excluded from the check, because an excluded field is one the writer may write
without a check whereas these are fields it may not write at all.

`runBaseline`'s place in the first category SHALL carry a second and decisive reason: nothing appends to
it — the runner sets the whole snapshot and every settling edit clears it — so the lost-update ground
alone would not put it there; it is checked because the stale-`in-progress` flag, the recovery gate, and
reconciliation's diff all read it, so a stale read can invert a **disposition** exactly as a stale
`status` can invert a **transition**.

On any difference the write SHALL NOT be dispatched; the operation SHALL halt at that row and the
report SHALL name the field, the snapshot's value, and the value found.

Because the check is a **read**, and a read is idempotent and cannot half-apply, the writer SHALL be
permitted bounded retries with backoff on **any** failure of the verification read, ambiguous or not — the
never-retry-an-ambiguous-outcome rule binds writes, not reads. If those retries are exhausted, the writer
SHALL halt **before** dispatching the target write, that row SHALL be `not-dispatched` rather than
`failed`, and the report SHALL state that the field's **verification read** could not be completed rather
than reporting a difference that was never observed. Dispatching an unverified write to a checked field
SHALL NOT be permitted, since that is the blind write this requirement exists to prevent.

#### Scenario: A verification read that cannot be completed halts the operation

- **WHEN** the pre-write re-read of a checked field fails and bounded retries do not succeed
- **THEN** the target write is not dispatched, its row is `not-dispatched` rather than `failed`, and the
  report says the verification read could not be completed
- **AND** the writer does not fall back to dispatching the write unverified

The check SHALL NOT be extended to the outright-set scalars `title`, `description`, and `notes`, and the
reason SHALL be recorded: they are set rather than merged by a
writer already authorized to set them, and no decision procedure reads them, so a concurrent edit
cannot invert a decision.

`createdAt` and `updatedAt` SHALL NOT appear in that excluded set, because this backend **writes neither**:
the mapping carries both from board-owned item stamps for which no writable carrier exists. They SHALL be
recorded in the **never-written** set alongside the three dependency collections rather than as excluded
fields, an excluded field being one the writer may write without a check. The core obligation to bump
`updatedAt` only on entries an operation actually changed SHALL be understood as discharged **by the store
itself**, which stamps the item a write touched, so no write of the field is owed and none SHALL be added.

The check SHALL NOT apply to **any** field of an item the operation itself created, including that item's
protected collection fields and its `status`, and the reason SHALL be recorded: the snapshot could not read
that item, so there is **no snapshot value to compare against**. That absence SHALL be the reason given. The
contract SHALL NOT claim that no other actor knows the item exists — the creation makes it visible on the
board — and SHALL instead name a human editing the newly created item as a residual bounded by the same
attestation as every other concurrent edit. The contract SHALL NOT substitute a comparison against the intended
value — which would halt every creation at its first protected write — nor against a post-creation baseline,
which would require restating which fields the mapping already populates through the creation call. The
residual exposure SHALL be named as identical in kind to `id`'s and bounded by the same attestation.

That non-application SHALL NOT be read as a **second exemption** from the core never-a-blind-write obligation,
which the store contract owes in full from a non-atomic backend. It SHALL instead be recorded as that
obligation **discharged vacuously**: the obligation is a lost-update rule, and on an item the operation itself
created there is no prior value any actor could have written and therefore **no update to lose**, so the hazard
the rule addresses is absent rather than tolerated. The check SHALL be omitted only where it would have no
value to compare, and the non-atomic exemption SHALL remain confined to `write-document`'s atomicity.

The check SHALL NOT be extended to `id` either, and that reason SHALL likewise be recorded: `id` is
written only at the identity stage, onto an item the same operation created at the existence stage — an item
the snapshot could not read — so no prior value can disagree with the write. That reason SHALL be stated as
the absence of a snapshot value rather than as a claim that the item is unknown to anyone else. The checked
set, the excluded set, and the **never-written-on-this-backend** set together SHALL account for **every**
recognized entry field — three checked collections, `status`, three excluded outright-set scalars, `id`, and
five never-written fields (the three dependency collections, unmapped by the capability declaration, plus
the two board-owned timestamps) — so that the two checked categories are exhaustive over what
this backend writes rather than an open list, and no field is left uncategorized.

The contract SHALL state that the check is **not a lock**: a one-round-trip window remains between the
check and the write, no locking is added, and invoking a backlog writer is the user's attestation that
no human is concurrently editing the board.

#### Scenario: A concurrent collection edit halts the operation instead of being overwritten

- **WHEN** a human edits an entry's `changeEpics` cell between the snapshot and that field's
  write
- **THEN** the pre-write check finds a difference, the write is not dispatched, and the report names
  `changeEpics` with both values
- **AND** the human's edit is still present on the board

#### Scenario: A concurrent status change prevents the commit

- **WHEN** a human moves the item's `Status` between the snapshot and the W4 write
- **THEN** no `status` write is dispatched and the operation halts with the field, the snapshot value,
  and the found value named

### Requirement: Every planned write is journaled and every partial failure is reported in full

Before dispatching anything, the operation SHALL build an in-memory **write journal** holding one row
per planned write in sequence order, each row carrying the dispatch position, the target entry (its
backlog id, or the item's board node id when no `id` has yet been written), the field (or the creation
step), the intended value, and an outcome.

The outcomes SHALL be exactly these six, exhaustive and mutually exclusive: `landed`,
`landed (verified by re-read)`, `skipped-identical`, `failed`, `not-dispatched`, and `unresolved`.
`skipped-identical` SHALL NOT be reported as `landed`, and SHALL NOT be conflated with the inherited
refusal of a **status write that changes nothing**, which is unchanged. A row halted by a pre-write field
check — whether on a difference or on a verification read that could not be completed — SHALL be
`not-dispatched` and SHALL NOT be `failed`, since `failed` requires that a write was
actually sent. `unresolved` SHALL be reachable in exactly two cases — the creation row after an
indeterminate ambiguity scan, and a **field** row whose post-dispatch verification read could not be
completed within its retry budget — and SHALL NOT be reported as `failed`, which would assert the write did
not land. Every planned row therefore carries exactly one of the six.

For a row protected by the pre-write field check, that check SHALL be performed before the **decision**
whether to dispatch — not merely before a dispatch — so that such a row can never be marked
`skipped-identical` from the snapshot alone while a concurrent edit goes undetected. On that re-read: a
value differing from the snapshot SHALL halt the operation; a value equal to the snapshot and equal to the
intended value SHALL be `skipped-identical`; otherwise the write SHALL be dispatched. For a row **not** so
protected, "current value" SHALL mean the snapshot's value.

A row targeting the item the operation itself **created** has **no** current value under either source —
the snapshot could not read that item and the pre-write check does not apply to it — so such a row SHALL be
**dispatched unconditionally** and SHALL NOT be reported `skipped-identical`. No substitute current value
SHALL be invented for it.

The operation SHALL be **fail-stop**: on the first row that is `failed` **or `unresolved`** it SHALL halt,
mark every remaining row `not-dispatched`, and report the journal in full. An `unresolved` row SHALL halt for
a stronger reason than a `failed` one, since continuing past a row whose outcome is unknown would build later
writes on an unverified premise.

The terminal verdicts SHALL be exactly `complete`, `refused`, `uncommitted-partial`,
`uncommitted-partial (orphan item)`, `unresolved-create`, and `unresolved-commit`, and they SHALL be
**exhaustive** over the
terminal conditions. The two `unresolved-*` verdicts SHALL be separated out first, since each records that
**one specific row's own outcome is unknown** rather than a property of the journal's success shape:
`unresolved-create` for the creation row, reachable only for a creation operation, and `unresolved-commit`
for the **commit** row — the commit write's response ambiguous and its verification read not completable —
reachable only for an operation that plans a commit. They cannot collide, because fail-stop halts at the
first `unresolved` row. `unresolved-commit` SHALL NOT be reported as `uncommitted-partial`, whose guarantee
is that no `status` write **landed**: under `unresolved-commit` one may have, so that verdict SHALL assert
nothing about the entry's status. The remaining four SHALL be partitioned on **three** questions asked in this order —
did **every planned row** succeed; was **anything** dispatched; does an item the operation **created** still
**exist** on the board? The third question SHALL be asked about the **item** and not about the creation
**row**, because the creation write having landed is not sufficient for the orphan form.
`complete` SHALL cover the case where every planned row succeeded, **including an operation
that plans no `status` write at all**, which SHALL reach `complete` with no commit row and SHALL NOT be
reported `uncommitted-partial` merely because no `status` write was dispatched. `refused` SHALL cover only
the case where **nothing was dispatched at all** — an inherited refusal, the backstop refusal, a
pre-dispatch snapshot that could not be completed, or a pre-write-check halt at the first planned row. Where dispatch began and at least one planned row did
not succeed, the **orphan** verdict SHALL be selected **first** whenever an item this operation created is
still on the board, and the
bare `uncommitted-partial` SHALL cover only the remaining case in which **no such item remains** — because
the operation created none, or because the one it created has since been removed — so the two forms are
**disjoint rather than nested**, and neither is reachable by a condition
that satisfies the other. That failure case SHALL include the case where the **first**
dispatched write failed and therefore nothing landed, which SHALL NOT be reported as `refused`, because a
refusal asserts the store was never touched. The orphan form SHALL require that the created item **still
exists**, not merely that the creation landed: where a later write fails **not-found** because the item was
removed mid-sequence, there is no orphan to name or repair, so that case SHALL take the bare form and the
report SHALL say the item disappeared rather than naming an orphan that is gone. Because the commit write is last and the operation is
fail-stop, no `status` write can have **landed** under this verdict; the contract SHALL NOT claim that no
`status` write can have been **dispatched**, because the commit write itself can be the failing row — and on
an operation whose only planned write is the commit, it is also the first row dispatched. A failed write took
no effect, so the entry keeps its prior status either way, and the journal SHALL report that row `failed`
rather than as never sent. `committed-partial` SHALL be absent,
and its absence SHALL be justified as a
consequence of the status-commit invariant.

A non-`complete` verdict SHALL report, in addition to the inherited report obligation and never in
place of it: the verdict by name; the **journal in full**, so which items and which fields landed and
which did not is answered exactly rather than summarized; every touched entry's status as this operation
knows it — for a **pre-existing** entry the status the **snapshot observed**, for an item this operation
created that its `status` is **absent** rather than prior, and for an entry whose write failed **not-found**
that the item **disappeared from the board** — and in every case that **this operation committed no status
transition**, which SHALL be the reported guarantee rather than the stronger claim that no one else changed
the entry;
for a pre-write-check halt, the field and both values; the number of calls
dispatched; the repair path; for an `unresolved-create`, the creation payload, that a matching item may or
may not exist, and the direction to inspect the board rather than re-run; and, for an orphan item, its
backlog id if written, otherwise its board
node id, together with the consequence that its absent `status` reads as a `malformed-entry` and
therefore withholds the ready set for the whole backlog until repaired.

Under `unresolved-commit` **both** obligations above — the current-status report **and** the
committed-no-transition guarantee — SHALL be **suspended for the subject entry**, since a commit write whose
outcome is unknown may in fact have committed and either assertion would be a fabrication; they remain in
force for every other non-`complete` verdict and for every other entry the operation touched. They SHALL be
replaced: the report SHALL name the entry and the **intended** status, SHALL state that the transition
**may or may not** have committed, and SHALL NOT assert a prior status it does not know. It SHALL direct the
user to inspect the entry's status and, if it did not move, to re-issue the settling edit. It SHALL also
state that every payload row had already reached its intended value, so the entry is **not** partially
written — only its transition is in doubt.

#### Scenario: An unresolvable commit reports the transition as unknown

- **WHEN** the commit write's response is ambiguous and its verification read cannot be completed
- **THEN** the verdict is `unresolved-commit`, and the report names the entry and the intended status and
  states that the transition may or may not have committed
- **AND** the report does not claim the entry is in its prior status, and does not report the operation as
  `uncommitted-partial` or `complete`

The report SHALL state the **re-run asymmetry**: re-running `/ptp:backlog-edit` after an
`uncommitted-partial` converges, because the landed values become `skipped-identical`; re-running
`/ptp:backlog-add` does **not**, because it allocates a fresh id and creates a second item, so its report
SHALL NOT direct a re-run.

The add's repair path SHALL be split by the **identity** write's outcome, in **three** cases, because what can
act on the orphan differs in each:

- **Identity write `landed`** — the entry has an `id` and its absent `status` is a `malformed-entry` on
  `status`, which withholds the ready set but does **not** make the id space untrustworthy, so a writer may
  proceed. The repair SHALL be ordered, in the **same order as the write sequence it completes**: first
  restore every payload field the journal shows as not-landed — which `/ptp:backlog-edit` may do
  against that backlog id, a field edit never reaching the status-legality step — and **then** set the
  item's `Status` on the board to the status the interrupted operation intended. The report SHALL state that
  **order**, not merely the two steps: setting `Status` first would publish an entry whose supporting fields do
  not yet back it, placing it in the **ready set** for a runner to take before its `notes`, `changeEpics`, and
  `attributionWarnings` are there, which is
  the class of state the ordered sequence exists to prevent. The ordering SHALL NOT be justified by absent
  dependency edges, there being none on a `dependencyTracking: false` backend; the incomplete payload is the
  ground that remains, and it is sufficient because ordering the repair correctly costs nothing.
  The repair SHALL NOT be stated as `/ptp:backlog-edit`
  repairing the absent `status`: the
  inherited out-of-enum-`status` repair, and the command's status-legality step that honours it, are scoped to
  a **stored status that is out of enum**, and an **absent** status is a different `malformed-entry` condition
  that step refuses as a row absent from the table. Extending that repair is **not** part of this change,
  since it would require a second changed step and a rewrite of inherited text. `/ptp:backlog-edit` MAY be
  named for any remaining fields the interrupted operation did not write.
- **Identity write `failed`** — the item has **no `id`**, an **id-space** defect that refuses **every**
  backlog write and that no ptp command can address, since targets are resolved by backlog id. The repair
  SHALL be the manual one: set the item's `id` field, or remove the item from the board. The report SHALL NOT
  offer `/ptp:backlog-edit` for this case, and the board node id it reports SHALL be presented as a locator
  for a human rather than as a command target.
- **Identity write `unresolved`** — whether the item carries an `id` is **unknown**, so the contract SHALL NOT
  treat this as the failed case. The report SHALL state that the `id` may or may not have been written, SHALL
  name both the board node id and the intended backlog id, and SHALL direct the user to **inspect the item**
  and then apply whichever of the two repairs above matches what is found. It SHALL NOT assert either state and
  SHALL NOT present either repair as unconditionally correct.

#### Scenario: An orphan with no id is not sent to a command that cannot write it

- **WHEN** item creation lands and the `id` write is dispatched and **rejected**
- **THEN** the report names the item by board node id and directs the user to set that item's `id` or remove
  it from the board
- **AND** it does not direct the user to `/ptp:backlog-edit`, which resolves targets by backlog id and is
  refused outright while an id-space defect stands

#### Scenario: An unverifiable id write asks the user to look rather than guessing

- **WHEN** item creation lands and the `id` write's outcome is `unresolved`
- **THEN** the report states that the `id` may or may not have been written, names both the board node id and
  the intended backlog id, and directs the user to inspect the item before choosing a repair
- **AND** it neither asserts the item has no `id` nor presents either repair as unconditionally correct

#### Scenario: A mid-sequence failure reports exactly what landed

- **WHEN** the fourth of seven planned writes fails in an operation that **creates no item**
- **THEN** rows one to three are reported `landed` or `skipped-identical`, row four `failed`, rows five
  to seven `not-dispatched`, and the verdict is the bare `uncommitted-partial` — the orphan form being
  reserved for an operation whose created item is still on the board
- **AND** the report names each item and field individually rather than saying the operation was
  partially applied

#### Scenario: An edit that changes no status completes without a commit write

- **WHEN** `/ptp:backlog-edit` changes only an entry's `notes`, planning no `status`
  write
- **THEN** every planned row succeeding yields the verdict `complete`, with no commit row
- **AND** the operation is not reported `uncommitted-partial` on the grounds that no `status` write was
  dispatched

#### Scenario: The first dispatched write failing is not reported as a refusal

- **WHEN** the very first write of an operation is dispatched and fails, so nothing landed
- **THEN** the verdict is `uncommitted-partial` with an empty landed set, never `refused`
- **AND** `refused` is reserved for operations where nothing was dispatched at all

#### Scenario: A failed add names the orphan and forbids a re-run

- **WHEN** item creation and the `id` write land but a later payload write fails, the item still existing
- **THEN** the verdict is `uncommitted-partial (orphan item)`, the orphan is named by its backlog id — the
  `id` write having landed — and the repair path is to restore the not-landed payload values first and only
  then set that item's `Status` on the board, in that stated order
- **AND** the report does not suggest re-running `/ptp:backlog-add`

#### Scenario: An identical value is not reported as a write

- **WHEN** a planned field write's intended value already equals the confirmed current value
- **THEN** nothing is dispatched and the row is reported `skipped-identical`, never `landed`

#### Scenario: A check-protected row is re-read before it can be skipped

- **WHEN** a merge-written collection field's intended value equals the snapshot value, and a human has
  changed that field on the board since the snapshot
- **THEN** the pre-write check re-reads the field before deciding, finds it differs from the snapshot, and
  halts the operation
- **AND** the row is not silently reported `skipped-identical`, and no commit write follows

### Requirement: Ambiguous write outcomes are resolved by re-read, never by retry

The writer SHALL retry **only** responses that are unambiguously **pre-application** — a
secondary-rate-limit or 429 response that performed no mutation, a connection refused, a DNS failure —
with a bounded attempt count and backoff; the retry **mechanics** are `0041_03`'s and SHALL NOT be
restated.

The writer SHALL NOT retry an **ambiguous** outcome — a timeout, a 5xx, or a connection closed
mid-request. For a **field** write it SHALL instead **re-read the single field** and compare it to the
intended value: present → `landed (verified by re-read)`; absent → `failed`, and the operation halts. This
resolution is exact because every **field** write sets one field of one item — **so long as that field can
be read.**

That verification read SHALL be retryable within a bounded budget, since a read is idempotent and cannot
half-apply. If the budget is exhausted, the write's fate is unknown and the writer SHALL record that row
`unresolved` rather than `landed` or `failed`, either of which would assert more than is known, and SHALL
halt. For an unresolved **payload** row the verdict SHALL then be `uncommitted-partial` (or its orphan form)
rather than `unresolved-create`, which remains reserved for a creation whose *item's existence* is in doubt.
Where the unresolved row is the **commit** write, the verdict SHALL be `unresolved-commit`: the report SHALL
state that the transition **may or may not** have committed and SHALL
direct the user to inspect the entry's status rather than naming a status it does not know; a
`committed-partial` state remains unreachable, because nothing is dispatched after the commit and every
payload row had already reached its intended value.

#### Scenario: An unverifiable field write is recorded as unresolved, not guessed

- **WHEN** a field write's response is ambiguous and the verification re-read cannot be completed within
  its retry budget
- **THEN** that row is recorded `unresolved`, the operation halts, and the verdict is `uncommitted-partial`
  for a payload row or `unresolved-commit` for the commit row
- **AND** the row is reported neither as `landed` nor as `failed`, and if it was the commit write the report
  says the transition may or may not have committed

The **creation** step SHALL be treated as the stated exception, because it is not a field write: when its
response is ambiguous there is no field to re-read and no board node id to read it from, and a retry could
create a **second item**. The writer SHALL resolve an ambiguous creation by a **read-only scan**
for an item matching the creation payload, **read against the snapshot's pre-existing match set and never in
isolation**: exactly **one new** match — one match not in that set, **however many pre-existing matches the
scan also finds** — → the creation is
`landed (verified by re-read)` with the node id **recovered from the scan**; **no new** match — every match
**already present** in that set, including no match at all — from a scan that
completed → `failed` with nothing created; more than one **new** match, or a scan that **did not complete** →
the verdict `unresolved-create`. These cases SHALL be partitioned on the count of **new** matches — none,
exactly one, more than one — crossed with whether the scan completed, so that pre-existing matches are
subtracted before counting and a scan finding one pre-existing match alongside one new one is the **first**
case rather than an unclassified one. A snapshot that **cannot establish** the match set SHALL NOT be resolved
this way: the snapshot precedes the creation, so such an operation SHALL halt before dispatching anything,
with the creation row `not-dispatched` and the verdict `refused` — reporting `unresolved-create` there would
assert that an item may exist when no creation was ever attempted.

The novelty comparison SHALL NOT be omitted: a payload is only as distinctive as the values it carries, and a
pre-existing card matching it would otherwise be taken as proof that the creation landed, after which the
identity write would place a freshly allocated `id` on a card the operation never created — which would also
void the recorded reason for leaving `id` unchecked. A human creating an identically composed item inside the
same window SHALL be acknowledged as a residual hazard under the attestation rule rather than claimed closed.

The scan's bound SHALL bound its **effort, never its conclusion**: only a scan that **enumerated every
item in the project** SHALL yield `failed`, because `failed` asserts that nothing was created and a scan
that stopped early cannot support that assertion — a false `failed` reports an untouched board and thereby
invites the very re-run this requirement forbids. That assertion SHALL be understood as resting on the
attestation rule: a human who edits the just-created item's payload inside the same window makes a completed
scan find no new match although the creation landed, which SHALL be named as a residual of the same class as
a human creating an identically composed item — bounded by the attestation, surfaced at the next invocation by
the id-space refusal, and not closed by downgrading every no-match scan to `unresolved-create`. A scan that could **not** be completed, for any reason,
SHALL be treated exactly as a failed scan and SHALL yield `unresolved-create`. The **match predicate SHALL
be the creation payload itself** — the composed values the creation call was dispatched with, compared
through the read path; the entry's `id` SHALL NOT be part of the predicate, since it is not written until
the identity stage, which is also why two identically composed payloads are the more-than-one-match case
rather than a resolvable one.

`unresolved-create` SHALL report the creation payload, SHALL state that an item matching it **may or may
not** exist, SHALL direct the user to inspect the board, and SHALL NOT direct a re-run of the add. Because
fail-stop halts at the unresolved creation row, the **identity** write was never dispatched, so an item that
does exist carries **no `id`** and is therefore the same id-space defect as a hand-added item.
`/ptp:backlog-edit` SHALL NOT be offered against such an item, since it has no backlog id to target and its
defect refuses every backlog write, and the report SHALL state that leaving any such item in place is not an
option, because every backlog write is refused while one stands.

The repair SHALL be determined by the **observed new candidates** and by whether the enumeration was
**complete**, and SHALL NOT be determined by which branch produced the verdict — a scan that did not complete
yields this verdict however many new matches it had already observed, so it may have seen none, one, or
several, with further candidates possibly unobserved:

- Where **exactly one** new candidate was found by a **complete** enumeration, the repair SHALL be the manual
  one: **remove the item, or set its `id` field by hand** to the intended backlog id, after which the
  identity-write-`landed` orphan repair above applies.
- In **every other case** — two or more observed new candidates, or an enumeration that could not be
  completed — which candidate this operation created is **unknown** and the candidate list may be incomplete,
  so the report SHALL name **every observed** new candidate by board node id and title, SHALL state when the
  enumeration did not complete so that further candidates may exist, and SHALL NOT direct setting the
  intended `id` on "the item": doing so would either assign this operation's id to a card a human created or,
  applied to several, create **duplicate ids** — a worse id-space defect than the one being repaired. It SHALL
  instead direct a manual enumeration and reconciliation in which **at most one** card receives the intended
  backlog id and
  **every remaining id-less candidate is removed or independently repaired** before backlog writes resume. The contract SHALL
NOT report this condition as `failed` or as `uncommitted-partial (orphan item)`, since the first asserts
nothing was created and the second names a node id the operation does not have.

#### Scenario: An ambiguous creation is scanned for rather than retried

- **WHEN** the creation call times out with no response
- **THEN** the writer performs a bounded read-only scan for an item matching the creation payload, and does
  not re-dispatch the creation
- **AND** on exactly **one new** match — one match not present in the snapshot's match set, whatever
  pre-existing matches accompany it — it recovers that item's
  node id and continues, on no new match it records
  `failed`, and on an indeterminate scan it reports `unresolved-create` naming the payload and stating that
  the item may or may not exist

The number of calls dispatched SHALL be reported. No call-count ceiling SHALL be imposed, because a cap
would make a legitimate large operation impossible with no safe alternative.

#### Scenario: A timed-out write is verified rather than repeated

- **WHEN** a field write times out with no response
- **THEN** the writer re-reads that field, and on finding the intended value records
  `landed (verified by re-read)` and continues
- **AND** it does not re-dispatch the write

### Requirement: The Projects write path never issues a compensating write

The writer SHALL NOT attempt any compensating, rollback, or cleanup write after a failure — including
deleting an orphan item. Three grounds SHALL be recorded, each independently sufficient: the channel
just failed, so a destructive write into it is not a recovery strategy; a `failed` row may reflect a
lost response rather than a lost write, so a rollback can delete work that in fact succeeded or, on a
mis-resolved item, another user's card; and the backlog contract ships **no delete operation** at all,
which the error path is the worst place to introduce.

#### Scenario: An orphan item is reported, not deleted

- **WHEN** item creation lands and the next write fails
- **THEN** the orphan is reported and left on the board, and no delete is attempted

### Requirement: Document-scoped serialization invariants are resolved per field value

The contract SHALL state, for each JSON-document invariant, whether it survives on this backend:

- **Canonical ordering survives per field value** — numeric ordering of ids inside a serialized
  collection and the malformed-value tie-break by canonical-serialization code point continue to apply to
  every collection this backend writes, because they make a field value a deterministic
  function of the logical state. The `dependencyEvidence` key-order rule has **no referent here**, that field
  not being stored on a `dependencyTracking: false` backend, and SHALL be recorded as inapplicable for that
  reason rather than as surviving. The **document-level** rules — indentation, trailing newline, line
  endings, encoding, and the `epics` sort — are **inapplicable**, and SHALL be stated as inapplicable
  rather than silently inherited.
- **Unknown-key preservation is satisfied vacuously and is thereby stronger**: the failure it guarded
  — a whole-document rewrite dropping a key it believed it copied — cannot occur when the writer only
  ever sets fields it maps, so a board field ptp does not map is never written and never lost.
- **An empty value SHALL be written as a field-value clear**, not as an empty string, so the board
  shows an empty cell rather than a literal empty-string value the read path would have to
  disambiguate.

#### Scenario: Emptying a collection clears the field

- **WHEN** an operation writes an empty collection value
- **THEN** the field is cleared rather than set to an empty string, and the read path parses it back as
  the schema's empty value for that field

### Requirement: A hand-added item with no `id` refuses every write with a usable report

A board item carrying no `id` field SHALL refuse every backlog write until it is repaired, and that
refusal SHALL NOT be weakened, relaxed, or bypassed. Adding an item to a GitHub Project is a single
interaction, so such items will exist; each is a `malformed-entry` on `id`, an **id-space** defect, and
id allocation and ordering are undefined over an unparseable id.

The refusal SHALL be **usable**: it SHALL name the offending item by its **board node id and title**,
and SHALL state the two repairs — set the item's `id` field, or remove the item from the board.

#### Scenario: A hand-added card blocks writes and is named

- **WHEN** a human adds a card with no `id` field and a user then runs `/ptp:backlog-add`
- **THEN** the write is refused, no item is created, and the refusal names the offending card and both
  repairs

### Requirement: The one-write requirements are backend-scoped and Projects substitutes the ordered sequence

This change SHALL NOT itself scope, relax, reword, or hedge the existing **exactly one write**
requirements, and this requirement SHALL NOT be read as issuing that scoping. Once the store contract has
backend-scoped them, those requirements — that `/ptp:backlog-add` and `/ptp:backlog-edit` persist their
mutations in exactly one write — continue to bind the JSON-file backend **unchanged and verbatim**.

**The backend scoping itself is `0041_02`'s to author, and this requirement is its counterpart, not its
substitute.** `0041_02` owns the per-backend statement of the write-atomicity contract, so the delta that
turns those unconditional inherited requirements into explicitly JSON-scoped ones belongs to `0041_02`;
authoring it here would rewrite inherited text, which this change's additive-only constraint forbids. This
requirement therefore states the **write path's** side of that scoping and SHALL NOT be read as itself
making an unconditional inherited requirement conditional. If the inherited requirements have **not** been
backend-scoped by the store-contract change, the merged specification is contradictory — asserting both
"exactly one write" unconditionally and a multi-write Projects sequence — and the write path SHALL NOT be
implemented against it until that is resolved in the owning change.

On the Projects backend, where an atomic whole-document write does not exist at any layer, those
requirements SHALL be satisfied by the ordered write sequence together with the status-commit
invariant, which is the strongest available substitute, and the contract SHALL say so explicitly rather
than implying the single-write guarantee was preserved.

**The mechanism by which that substitution is legitimate SHALL be the `atomic: false` declaration**, not an
exception argued here. The backend declares `atomic: false` (see the capability-declaration requirement
above), and the store contract permits such a backend to supply a substitute contract in place of
atomicity — an ordered write sequence with `status` last, an explicit partial-failure report,
re-read-before-write, and no compensating writes. The requirements of this change **are** that substitute,
and the contract SHALL reference the declaration rather than presenting the gap as an unresolved conflict
between this change and the store contract.

#### Scenario: The substitution is grounded in a declared capability

- **WHEN** the Projects write path is read against the store contract's never-partially obligation
- **THEN** the obligation is discharged by the backend's `atomic: false` declaration together with the
  substitute contract this change supplies, named as such
- **AND** the contract does not describe the atomicity gap as an open cross-slice conflict, nor claim an
  exception the store contract does not grant

#### Scenario: The JSON backend still writes once

- **WHEN** the backlog system is the JSON file
- **THEN** `/ptp:backlog-add` and `/ptp:backlog-edit` each persist their whole invocation in exactly
  one whole-file write, exactly as before this slice

#### Scenario: The Projects backend states the substitution rather than claiming one write

- **WHEN** the backlog system is a GitHub Project
- **THEN** the persistence step runs the ordered sequence, and the contract states that the single-write
  guarantee is replaced by the status-commit invariant rather than preserved

### Requirement: `/ptp:backlog-add` and `/ptp:backlog-edit` select their persistence step by backend

Both commands SHALL retain, byte-for-byte, their argument grammar, their `model:` override parse and
its outer-session STOP, their `ptp-branch-guard` preamble, their single `ptp-run-at-model` main run and
its default target, their autonomy rules, their inherited report obligation, and — for
`/ptp:backlog-add` — its entry-composition policy and — for `/ptp:backlog-edit` — its fixed step order,
its re-detection rules, and its edge-edit rules.

Exactly one step of each SHALL change: the **persistence** step. When the resolved backlog system is a
GitHub Project, persistence SHALL run the ordered write sequence with the pre-dispatch snapshot, the
pre-write field checks, and the journal. The new entry's `pending` status SHALL be the sequence's commit
write rather than part of composition's persistence, and every `runBaseline` clear SHALL be a payload
write preceding the commit.

The two commands perform the store contract's **`add-entry`** and **`edit-entry`** write points, and on this
backend those two SHALL resolve into **exactly three dispatch shapes**, stated rather than left to
inference: `/ptp:backlog-add`'s new entry (creation, identity, payload, commit);
`/ptp:backlog-edit`'s outright-set field edit such as `notes` (payload only, no commit); and
`/ptp:backlog-edit`'s guarded `status` transition with any mandated `runBaseline` clear (payload clear, then
commit). That enumeration SHALL be read as **three shapes across two write points** and SHALL NOT be read
as asserting that this backend has three write points: the store contract's six-write-point enumeration is
closed and SHALL be owed by this backend **in full**, its non-atomic exemption covering `write-document`'s
atomicity and nothing else, so the runner's and resume path's write points exist here too and are dispatched
through the same ordered sequence — wiring them belongs to the runner-wiring change and is why they carry no
shape here. `/ptp:backlog-edit`'s **edge-add, edge-remove, and rejection** write point SHALL have **no**
counterpart on this backend, because the backend declares `dependencyTracking: false`, and this change SHALL
define neither a dispatch path for it nor a degraded variant of one.

What such a **request** meets SHALL be defined by this change, the store contract having delegated
writer-command wiring to the slice shipping the non-tracking backend. The request SHALL reach the
backend-selected persistence step and SHALL be **refused there, non-silently**, naming that the resolved
backend does not track dependencies and that no edge, evidence, or rejection field exists on it to write. That
refusal SHALL dispatch nothing, so its verdict SHALL be **`refused`** — no seventh verdict and no additional
outcome SHALL be introduced for it. The refusal SHALL be **per request rather than per field**, so a request
combining an edge edit with an otherwise-legal field edit SHALL be refused **whole**, which is what the
inherited *if any step refuses, nothing is written* rule already requires. The refusal SHALL live in the
write-path skill and fire at the persistence step, so that **no second step** of either command changes, and
the commands' own edge-edit rules SHALL remain byte-identical and continue to govern a tracking backend. Neither command's own text SHALL be edited to remove or reword its edge-edit rules, which remain
byte-identical and continue to govern a tracking backend.

Neither command SHALL restate the sequence, the snapshot and field-check rules, or the journal; each
SHALL cite the owning skill, in the same single-source-of-truth pattern by which they already cite the
backlog contract. All four status guards, the transition table, the
additive-only prohibitions, and the recovery machinery SHALL apply **unchanged**. The **detection
contract** SHALL NOT be listed among them for this backend: it is not applied unchanged, it is **not applied
at all**, detection never running where `dependencyTracking` is `false`.

A **class** of inherited requirements — larger than the two exactly-one-write requirements above, and
normative both as SHALL text and as scenario outcomes — requires some write to happen **"in the same
write"** as another. Its members that are **live on this backend** are: the transition table's
`runBaseline`-on-take clause, the any-to-`cancelled` guard's
mandatory `runBaseline` clear, and the rule that every settling edit clears `runBaseline` in the same write
(including the out-of-enum `status` repair).

Two further members — detection's co-location of an accepted edge with its `dependencyEvidence` entry, and
the edge-edit settlement clauses — quantify over writes this backend **never issues**, so this change SHALL
record them as **moot here** and SHALL give them **no dispatch mapping**; none SHALL be inferred. That is a
narrowing of what this change maps and SHALL NOT be read as narrowing the inherited clauses, which stay
verbatim and continue to bind every backend that does track dependencies.

**The write path's side of that class SHALL be stated, and it is only the dispatch mapping:** each such
co-located write is planned in the **same operation**, and any write that must accompany a status
transition SHALL be a **payload** write that has **landed** before that operation's commit write is
dispatched. Such a requirement SHALL NOT be satisfied by deferring a write to a later invocation.

**The backend scoping of those inherited requirements is NOT this change's to author**, for the identical
reason given above for the exactly-one-write requirements: the store contract owns the per-backend
statement of write atomicity, and authoring the scoping here would rewrite inherited text, which the
additive-only constraint forbids. This change SHALL NOT rewrite, reword, or hedge any inherited
"in the same write" clause, and SHALL NOT be read as itself making an unconditional inherited requirement
conditional. If that class has **not** been backend-scoped by the store-contract change, the merged
specification is contradictory and the write path SHALL NOT be implemented against it until the owning
change resolves it — the same condition and the same remedy as for the exactly-one-write requirements.

#### Scenario: A mandatory same-write clear becomes a payload write of the same operation

- **WHEN** an inherited contract requires a `runBaseline` clear in the same write as a status transition
- **THEN** the clear is dispatched as a payload write of the same operation and has landed before the
  commit write is dispatched, and no inherited wording is changed by this change to achieve that
- **AND** the clear is never deferred to a later invocation

#### Scenario: The guards are unchanged under the Projects backend

- **WHEN** `/ptp:backlog-edit` performs a guarded transition on the Projects backend
- **THEN** the guard's acknowledgement requirement, its refusal grounds, and its prescribed write set
  are exactly those of the transition table, with only the dispatch mechanism differing
- **AND** the command file restates no guard

#### Scenario: Only the persistence step differs between backends

- **WHEN** the two command files are compared before and after this slice
- **THEN** the only behavioural change is in the persistence step, and every other section is
  unmodified
