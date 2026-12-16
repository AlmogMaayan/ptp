# backlog — delta for 0051_01_backlog-run-board-column-order

Re-keys the backlog's canonical order from the board's **creation stamp** to the board's **item position**,
so the ready set is the `Ready` column read top-to-bottom and `/ptp:backlog-run` executes the arrangement a
human made by dragging cards.

**Why REMOVED + ADDED rather than MODIFIED for the ordering requirement.** OpenSpec matches a `MODIFIED`
block by its **header**, and *"Entries are ordered by the board's creation stamp with a total tie-break"* is
itself the thing that is wrong — no edit to its body can repair a header that names the retired key. The
same reasoning `0045_01` recorded when the identifier stopped being minted applies unchanged. The
ready-set requirement, whose header survives intact, is `MODIFIED` in place.

## REMOVED Requirements

### Requirement: Entries are ordered by the board's creation stamp with a total tie-break

**Reason**: Its whole subject is the creation stamp as the ordering key, including the explicit prohibition
*"The order SHALL be board-`createdAt` order and SHALL NOT be board order, column order, or any view's
position"* — the exact clause this change reverses. A date-keyed order cannot express what a user states by
arranging a column, and the churn ground the requirement rested on (a human's UI touch must not move what
ptp computes) is not merely outweighed here but inverted: the arrangement **is** the input.

**Migration**: Replaced by *Entries are ordered by the board's item position with a total tie-break* below,
which keeps the three obligations that outlive the key — one key shared by the canonical `epics` order, the
ready-set order and the problem sort key; the node id as the final tie-break that makes the key total; and
determinism claimed over the produced document rather than over the store over time. The unusable-stamp
ordering rule is not carried forward: no date takes part in the order at any depth, so there is no stamp to
be unusable for ordering purposes.

## ADDED Requirements

### Requirement: Entries are ordered by the board's item position with a total tie-break

The canonical `epics` order, the ready-set order, and the problem sort key's entry component SHALL all use
one key: the entry's **board item position, ascending**.

An entry the board returned **no position for** SHALL order **after** every entry that has one. The entry's
**node id**, ascending by Unicode code point of its canonical JSON serialization, SHALL be the **final
tie-break in every case**, which is what makes the key **total**: two entries MAY both be positionless, and
SHALL NOT share a node id.

**The order SHALL be the board's own item order and SHALL NOT be a creation stamp, an update stamp, or any
other time-derived value, at any tie-break depth.** It SHALL NOT be node-id lexicographic order, node ids
being opaque and not established as monotonic, which would make the head of the ready set an accident of
identifier encoding.

**A position SHALL be an ordinal derived from arrival order, never a field read off an item.** The board's
API exposes no per-item position field, so an entry's position SHALL be the index at which the read's one
explicitly ordered traversal returned it. That rank SHALL be held **outside** the entry objects, SHALL
materialize as the order of the produced `epics` array and nowhere else, and SHALL add **no** entry field
and touch **no** carrier.

**The order SHALL be the project's item order, and no board view's own sort SHALL be claimed.**
Where a view applies no sort of its own, the project's order is that column's visible top-to-bottom order,
and that SHALL be stated rather than left to inference; where a view applies one, ptp SHALL NOT be
described as detecting or honoring it.

**Grouping SHALL be distinguished from sorting, and the qualifier SHALL be written on sorting alone.** A
board view **groups** by the `Status` field — that grouping is what makes a `Ready` column exist at all —
and grouping partitions the items without reordering those within a partition. A qualifier written as *no
sort **or grouping*** would therefore exclude every board view that has a `Ready` column, and would empty
the obligation it appears to state. Grouping is compatible with the position order; only a view's own sort
displaces it.

**ptp SHALL write no position.** No path SHALL reorder an item, a field, or an option; the arrangement is
read and never authored.

Determinism SHALL be claimed over the **produced document** and SHALL NOT be claimed over the store over
time.

#### Scenario: Ready epics are taken in column order rather than creation order

- **WHEN** the `Ready` column holds three entries whose cards are arranged, top to bottom, C, A, B, and
  whose creation stamps are A the oldest, then B, then C the newest
- **THEN** the ready set is C, A, B — the column read top-first — and **not** A, B, C, no creation stamp
  taking part in the order

#### Scenario: Dragging a card to the top changes what runs next

- **WHEN** a human drags an entry from the bottom of the `Ready` column to its top and `/ptp:backlog-run`
  then recomputes the ready set
- **THEN** that entry is the head of the recomputed ready set, and the runner takes it next

#### Scenario: An entry with no position orders last

- **WHEN** one entry was produced without a position and two others carry one
- **THEN** the two positioned entries order first between themselves by position, and the positionless
  entry orders after both

#### Scenario: Two positionless entries are separated by node id

- **WHEN** two entries were both produced without a position
- **THEN** they are ordered between themselves by node id ascending, and the order is total

#### Scenario: A malformed creation stamp no longer moves an entry in the order

- **WHEN** an entry raises a `malformed-entry` on `createdAt`
- **THEN** its place in the canonical order is unchanged — determined by its position alone — while the
  problem is still reported, is still structural, and still leaves the store writer-eligible

## MODIFIED Requirements

### Requirement: The ready set and its deterministic order are defined once over the produced document

The `ptp-backlog` skill SHALL define the ready set and its order, and any backlog runner SHALL reference
that definition rather than restating it.

An entry SHALL be **ready** when its `status` is `ready`. The ready set SHALL be the `ready` entries
ordered by the canonical order — **board item position ascending, entries with no position last, node id
ascending as the final tie-break**. There SHALL be no dependency predicate, no satisfaction table over
another entry's status, and **no topological pass**. The definition SHALL NOT be described as a relaxed
dependency filter, and SHALL NOT be described as a dependency conjunct evaluated and vacuously satisfied
over an empty edge set.

**The head of the ready set SHALL be the first `ready` entry in the project's item order** — which, for a
board view that applies no **sort** of its own, is the **top card of the `Ready` column** — and a
runner consuming the set SHALL therefore take ready epics **top first**. The qualifier SHALL be carried
wherever this obligation is stated: the API exposes the project's order and no view's, so an unconditional
claim about what a **view** displays would promise a fidelity ptp cannot deliver. Re-ordering the run SHALL
be an act performed on the board by a human, and SHALL NOT require any ptp write.

**An entry whose status is `backlog` SHALL NOT be ready**, whatever its age, its position in the canonical
order, or the emptiness of the ready set. *(The age clause is carried forward verbatim: it is not an
ordering claim — nothing orders by age any more — but a non-promotion one, and dropping it would silently
retire an obligation this change has no reason to touch.)* The predicate SHALL remain a single equality on `status` and SHALL NOT gain
a second disjunct, a fallback to `backlog` when no `ready` entry exists, or any promotion performed by a
reader.

The order SHALL be unchanged by the `backlog`/`ready` split: the canonical order is computed identically,
and only membership narrows.

No `priority` field SHALL exist, and ordering SHALL read only what one read materialized — the entries'
`status` and the order in which the read's traversal returned them.

Determinism SHALL be claimed over the **produced document** — the document a single read produced — and
SHALL NOT be claimed over the store over time.

#### Scenario: Only ready entries are ready, in column order

- **WHEN** the backlog holds five entries arranged on the board, top to bottom, A, B, C, D, E whose
  statuses are `ready`, `backlog`, `ready`, `done`, and `in-review`
- **THEN** the ready set is exactly A, C, in that order

#### Scenario: An unattended backlog entry is never promoted by a reader

- **WHEN** the backlog holds only `backlog` entries and no `ready` entry
- **THEN** the ready set is empty, and no entry is promoted, selected, or offered as ready on the ground
  that nothing else is

#### Scenario: Ordering is a pure function of the produced document

- **WHEN** the ready set and its order are computed twice over one document produced by a single read
- **THEN** both computations produce the same entries in the same order, and no guarantee is made about
  two separate reads of the store
