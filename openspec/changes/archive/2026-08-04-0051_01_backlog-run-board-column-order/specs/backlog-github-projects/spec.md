# backlog-github-projects — delta for 0051_01_backlog-run-board-column-order

Moves the ordering fact the board read supplies from the item's **creation stamp** to the item's
**position**, pins that position to one explicitly ordered traversal, and leaves both stamps as values the
view displays and nothing computes with.

**The `/ptp:backlog` view requirement is restated with every clause other than its table-order phrase
byte-identical to the current spec — including its legacy-`openspec/backlog.json` clause and scenario.**
The working tree carries an unplanned, unspecced removal of that legacy notice; it has no change folder, so
this change neither ratifies nor reverts it. Whichever of the two is planned second re-bases its
restatement of this requirement. Its historical *"installed by this change"* clause about the preflight
verdict line is likewise carried **verbatim** and still refers to the change that first installed that
line; restating a requirement does not re-date its provenance clauses.

**The project-URL requirement is restated for one paragraph it happens to carry, and for nothing else.**
Its heading gives no hint that it owns an ordering claim, but its last paragraph is the scope-note
obligation that reports entries whose creation stamp could not be established **as ordering last** — a date
ordering claim this change reverses. Every other clause and both existing scenarios are byte-identical to
the current spec.

## ADDED Requirements

### Requirement: The board read fixes each entry's position from one explicitly ordered traversal

The read SHALL obtain every entry's **position** from **one** item traversal that covers **every** item —
archived and non-archived alike — and SHALL NOT take it from any other call.

That traversal SHALL pass its **order explicitly**, requesting the board's own item order ascending, and
SHALL NOT rely on a transport default. The explicitness obligation SHALL rest on the same ground as the
explicit-limit rule: a read never rests on a default it did not state.

**An entry's position SHALL be the index at which that traversal returned it**, its page rounds
concatenated in the order they were issued. The board's API exposing no per-item position field, arrival
order SHALL be the only form the fact takes, and no requirement SHALL be written as though a position could
be selected per item.

**An item the traversal returned more than once SHALL take its first arrival index**, its later arrivals
being ignored, so that every item has **exactly one** position. A live reorder mid-traversal is the benign
race the read already tolerates; leaving the duplicate case unstated would leave *the index it arrived at*
naming two indices for one item and the key non-total on exactly the document a race produces.

The rank SHALL be held **outside** the entry objects, as the content-node-id handle already is, and SHALL
materialize as the **order of the produced `epics` array** and nowhere else. **No entry field SHALL be
added, no carrier SHALL be touched, and no field count SHALL change.**

An item the ordered traversal did not return — the read having produced it from a content row with no
roster row — SHALL have **no position**, which SHALL NOT be a defect, SHALL NOT raise a problem code, and
SHALL place the entry after every entry that has one.

The traversal restricted to archived items SHALL carry **no order argument**: it is joined by node id and
contributes no rank.

**The read SHALL write no position and SHALL issue no item-reordering mutation**, on any path.

#### Scenario: The order is requested, never inherited

- **WHEN** the read issues the traversal that covers every item
- **THEN** it passes the board's own item order ascending as an explicit argument, and no requirement is
  discharged by a transport default having happened to return that order

#### Scenario: A position is an arrival index, not a selected field

- **WHEN** an implementer looks for the field carrying an item's position
- **THEN** the contract states that no such field exists on the item, and that the position is the index at
  which the ordered traversal returned it

#### Scenario: An item returned twice across page rounds takes its first arrival index

- **WHEN** a card is reordered while the traversal is between page rounds, so one item's node id arrives in
  two rounds
- **THEN** that entry's position is the index of its **first** arrival, its second arrival is ignored, the
  entry appears exactly once in the produced `epics` array, and the order over that document is still total

#### Scenario: An item the traversal did not return has no position and is not a defect

- **WHEN** a benign mid-read race produces an entry from a content row with no roster row
- **THEN** that entry carries no position, no problem code is raised on that ground, it orders after every
  positioned entry, and it therefore cannot reach the head of the ready set

## MODIFIED Requirements

### Requirement: Entry timestamps come from the board's own stamps

`createdAt` and `updatedAt` SHALL be read from the **board item's own stamps**, normalized to an ISO-8601
**UTC instant**, any offset converted. A stamp that will not normalize SHALL raise `malformed-entry` on
that field and SHALL NOT be coerced. A stamp the transport omits SHALL read as `null`, its empty value,
which SHALL NOT be a defect. `createdAt` and `updatedAt` keys appearing **inside** the metadata block
SHALL NOT be recognized carriers: they SHALL be retained as unrecognized keys, reported as ignored, and
play no part in the entry model.

Both stamps SHALL be **board-maintained**. The store exposing no setter, ptp SHALL send no value for
either, and no caller SHALL treat a post-write in-memory `updatedAt` as the stored value. No ptp-owned
second timestamp field SHALL be invented.

**Neither stamp SHALL be an ordering input, and neither SHALL be read by any computed result.** The
canonical `epics` order, the ready-set order, and the problem sort key SHALL all read the item's
**position**, and this SHALL be stated in place rather than left to inference. The **one** way either stamp
reaches a computed outcome SHALL be the structural `malformed-entry` a stamp that will not normalize
raises, whose consequences are stated below; that is **validation of the stamp**, not computation **with**
it, and the two SHALL NOT be conflated. The churn argument SHALL be **retired rather than carried forward**: it existed to keep
a human's UI touch from moving what ptp computes, and under a position key the human's arrangement of the
board **is** the input ptp is asked to read. A UI edit SHALL therefore be described as moving a deliberate
signal where it moves a position, and as inert where it moves only a stamp.

A `malformed-entry` on `createdAt` SHALL withhold the ready set as any structural problem does, SHALL
**not** make the store writer-ineligible, and SHALL **not** affect the entry's place in the canonical
order. It SHALL still be reported and still never coerced: a stamp the read cannot interpret is a fact
about the board, and SHALL NOT be silenced on the ground that nothing computes with it.

#### Scenario: A UI edit that moves only a stamp changes nothing computed

- **WHEN** a human edits a card in the GitHub UI without moving it, and its `updatedAt` moves
- **THEN** the entry's position in the canonical order, its membership in the ready set, and the problem
  order are all unchanged, and only the displayed stamp differs

#### Scenario: An unnormalizable creation stamp is reported, not coerced, and does not reorder

- **WHEN** an item's creation stamp will not normalize to a UTC instant
- **THEN** a `malformed-entry` on `createdAt` is reported, the entry's place in the canonical order is
  determined by its position alone, the ready set is withheld, and a writer is still permitted to proceed

### Requirement: `/ptp:backlog` renders a Projects-backed backlog and creates nothing on the board

`/ptp:backlog`'s header SHALL identify the resolved **board** — its owner, project number, project title,
and URL — together with the version and the entry count, and **alongside**, never instead of, a
**preflight verdict line** carrying the verdict the transport capability's preflight record reports.

The board identity's parts SHALL be distinguished by where they come from. The **owner** and the
**project number** come from the resolved configuration, are available on every path including every
failure path, and SHALL always be shown. The **project title** and the **URL** require a board call and
SHALL render as `unavailable` on any path that did not retrieve the project — a preflight that did not
admit the read, or a post-preflight failure to obtain it. Rendering them as `unavailable` SHALL satisfy
the always-show-the-store-identity rule; guessing or omitting them SHALL NOT.

That verdict line SHALL also be **installed by this change**. The transport capability defines the
preflight and its record but installs no rendering of its own, so the first change that renders a board
SHALL be the change that places the verdict line in the header, taking the verdict and the namespace from
the preflight record rather than composing either.

The entries table SHALL render each entry's **node id verbatim, in its own column**, so the value can be
copied directly as `/ptp:backlog-edit`'s target, and the table SHALL be rendered in the canonical order
`ptp-backlog` defines — the same order a backlog runner takes ready epics in, so the view and the runner
can never disagree about what runs next. That order SHALL be cited by reference and its key SHALL NOT be
restated here.

The view SHALL render a **scope note** carrying, when each is non-empty: the entries that are
board-archived; the metadata-block keys it ignored; the degraded-scope state and what it withholds; and
the legacy-file notice below. It SHALL carry **no** unmanaged-items line and **no** next-identifier line,
neither concept existing.

The empty state SHALL name the board and how entries are added, SHALL NOT name any local file, and SHALL
be reachable **only** from a board that was successfully read and carries **no items at all**.

The view SHALL perform a **presence check only** on `openspec/backlog.json` and, when the path exists,
SHALL emit exactly one scope-note line stating that the file is legacy, is no longer read, has not been
migrated, and that its entries must be re-created on the board. It SHALL read no bytes of that file, and
SHALL NOT parse it, count its entries, validate it, block on it, or let it affect any computation.

The view SHALL create nothing on the board and SHALL modify nothing on it.

Unchanged and required to remain so: the six output sections and the short fatal rendering; the attention
section with its three-way `attribution` distinction; the ready-set suppression rule; the conditional
stale-`in-progress` wording; no branch guard; no `ptp-run-at-model`; no argument; and no reconciliation
affordance.

#### Scenario: A failing preflight still names the board it could not reach

- **WHEN** the preflight does not admit the read, so no project was ever retrieved
- **THEN** the header names the configured owner and project number, renders the project title and URL
  as `unavailable` rather than guessing or omitting them, and carries the verdict line alongside the
  full STOP message

#### Scenario: The node id is rendered as a copyable target

- **WHEN** the entries table is rendered for a backlog holding several entries
- **THEN** each row carries that entry's node id verbatim in its own column, the table is in the canonical
  order `ptp-backlog` defines, and the view states that the column is what `/ptp:backlog-edit` takes as its
  target

#### Scenario: The empty board names the board rather than a file

- **WHEN** `/ptp:backlog` runs against a successfully-read board carrying the required custom field and no
  items
- **THEN** the view reports that there are no entries yet, names the board and how entries are added, and
  names no local backlog file as the store

#### Scenario: A legacy backlog file is noticed but not read

- **WHEN** `openspec/backlog.json` exists in the repository and `/ptp:backlog` runs
- **THEN** one scope-note line states that the file is legacy, unread, and not migrated; no byte of it is
  read; and the rendered backlog is exactly what the board says

### Requirement: The project URL is rendered from the project payload and is never composed

Where the resolved transport's project payload carries the project **URL**, `/ptp:backlog` SHALL render it
from that payload. It SHALL render `unavailable` only on a path that did not retrieve the project — a
preflight that did not admit the read, or a post-preflight failure to obtain it.

The URL SHALL **never** be composed from the owner, the owner type, and the project number. A composed
link that is wrong points the user at another board, and with the payload carrying the value, composing is
unnecessary as well as forbidden.

The view SHALL additionally report, in its scope note when non-empty, the entries the board returned **no
position for** — reported as ordering **last** rather than as absent from the board, the two being
different claims. An entry whose **creation stamp could not be established** SHALL be reported as exactly
that, and **no ordering claim SHALL be made from it**, no date taking part in the order.

#### Scenario: A successful read renders the real URL

- **WHEN** `/ptp:backlog` retrieves the project and its payload carries the URL
- **THEN** the header renders that URL verbatim and composes nothing

#### Scenario: A failed retrieval renders the URL unavailable

- **WHEN** the preflight does not admit the read, so no project was retrieved
- **THEN** the header renders the URL as `unavailable`, and no URL is composed from the owner and the
  project number

#### Scenario: An unestablished creation stamp carries no ordering claim

- **WHEN** the scope note reports an entry whose creation stamp could not be established
- **THEN** it states that fact alone, makes no claim about where the entry falls in the order, and the
  ordering-last line is reserved for entries the board returned no position for

