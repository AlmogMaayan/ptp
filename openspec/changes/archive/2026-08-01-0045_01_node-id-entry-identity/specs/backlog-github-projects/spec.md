# backlog-github-projects — delta for 0045_01_node-id-entry-identity

The board-shaped half of the identity substitution: membership, the required-carrier floor, the carrier
table, and id allocation.

**Why REMOVED + ADDED.** Each requirement's **header** is the thing that is wrong — *"…exactly when it
carries a non-empty trimmed backlog id"*, *"Exactly **two** custom fields…"*, *"…map to **six** board
carriers"*, *"**Backlog id allocation** over a board…"* — and OpenSpec matches a MODIFIED block by its
header. The replacements carry forward every obligation that survives.

## REMOVED Requirements

### Requirement: A board item is a backlog entry exactly when it carries a non-empty trimmed backlog id

**Reason**: The membership test reads a `Backlog ID` custom field that no longer exists, and it exists to
separate items that carry ptp's minted identifier from items that do not. Every board item carries a node
id, so there is nothing left to decide. The **unmanaged item** concept, the trimming rule, and the
whitespace-lockout carve-out all go with it.

**Migration**: Replaced by *Every board item is a backlog entry* below. The field-name matching rule and
the normalized-name collision rule — which are properties of board fields generally, not of membership —
are carried forward there verbatim in substance.

### Requirement: Exactly two custom fields must pre-exist and a missing or mistyped required carrier is fatal

**Reason**: The requirement's subject is a floor of **two** custom fields, one of which is `Backlog ID`.
The floor drops to one.

**Migration**: Replaced by *Exactly one custom field must pre-exist and a missing or mistyped required
carrier is fatal* below, which keeps the fatal treatment of a missing or mistyped required carrier, the
floor-never-a-cap rule for extra fields, the not-a-defect treatment of a missing optional carrier, the
creates-nothing rule, and the successfully-read-empty-backlog case — the last re-expressed over a board
carrying **no items** rather than no item with a non-empty trimmed backlog id.

### Requirement: The ten entry fields map to six board carriers

**Reason**: The carrier count and the first mapping row both name the `Backlog ID` custom field, and the
requirement's ordering clause defines the `epics` order as ascending numeric id with a duplicate-id
tie-break — three things that no longer exist.

**Migration**: Replaced by *The ten entry fields map to five board carriers* below. The mapping of the
other nine fields is unchanged; the ordering clause is replaced by the `backlog` capability's *Entries are
ordered by the board's creation stamp with a total tie-break*.

### Requirement: Backlog id allocation over a board requires a complete fetch and uses no persisted counter

**Reason**: Nothing is allocated. The formula, the zero-padding, the every-status-counted rule, the
archived-items-count rule, the never-from-the-item-count rule, the complete-fetch precondition **for
allocation**, and the stated id-reuse-after-hand-deletion limitation all describe an identifier ptp no
longer mints.

**Migration**: Not replaced — the obligation is discharged by deletion. Two rules it carried survive
elsewhere and are **not** lost with it: a **pagination-incomplete** fetch remains the `unreachable-store`
outcome under *The backlog store is read whole and read-only*, which is a separate rule that this change
does not touch; and archived items remain ordinary entries, stated in *Every board item is a backlog
entry* below.

## ADDED Requirements

### Requirement: Every board item is a backlog entry

Every item on the resolved board SHALL be a backlog **entry**. No membership test SHALL be performed, no
field value SHALL decide membership, and no item SHALL be excluded from `epics`. The concept of an
**unmanaged item** SHALL NOT exist, and no artifact SHALL describe an item as unmanaged, as reported but
not an entry, or as blocking nothing on membership grounds.

An item SHALL be an entry whatever its content type — **draft issue, issue, or pull request** — and
**whether or not it is archived**; an archived item SHALL be an ordinary entry, flagged as board-archived
by the view.

Board field names SHALL be matched case-insensitively with surrounding whitespace trimmed, and nothing
further SHALL be inferred: a differently-named field SHALL be a **missing** field rather than a fuzzy
match. Two board fields whose names normalize to the same required carrier name SHALL raise
`malformed-file`, naming both colliding field names, and the carrier SHALL NOT be resolved by choosing one
of them.

The consequence SHALL be stated rather than hidden: an item added to the board by hand **is** an entry,
and with no `Status` set it raises a `malformed-entry` on `status`, which withholds the ready set until it
is repaired. The documentation SHALL state that the board is ptp's epic backlog and that unrelated cards
do not belong on it.

#### Scenario: A hand-dragged card is an entry

- **WHEN** a human drags an ordinary issue onto the board and sets no `Status`
- **THEN** it is an entry, it appears in `epics`, a `malformed-entry` on `status` is reported naming it by
  node id, and it is not described as an unmanaged item

#### Scenario: An archived item is an ordinary entry

- **WHEN** the board carries an archived item and the transport can return it
- **THEN** it is an entry in `epics`, flagged as board-archived by the view, and excluded from nothing

### Requirement: Exactly one custom field must pre-exist and a missing or mistyped required carrier is fatal

A board SHALL be usable as a backlog store when, and only when, it carries **at least** one custom field:
`Status`, of type SINGLE_SELECT. **Exactly one** custom field SHALL be **required**; any number of further
custom fields MAY be present, and their presence SHALL NOT make a board unusable, SHALL NOT be a validation
problem, and SHALL NOT be read into the entry model.

A `Backlog ID` field left on a board by an earlier ptp SHALL be treated as any other unrecognized custom
field: never read, never written, never removed. Its presence SHALL NOT be a validation problem, and no
ptp command SHALL delete it.

The required carrier SHALL raise `malformed-file` and SHALL be **fatal** when it is **absent** from the
board or **present with a different type**, because no item on that board can yield a required entry field
and deriving a value from a differently-typed field would be a coercion. The problem SHALL name the missing
or mistyped carrier and the type it must have.

A missing **optional** carrier SHALL NOT be a validation problem: the tolerant read supplies the entry
model's empty value **in memory only**, coercing nothing and writing nothing back.

The read SHALL NOT create a custom field, a `Status` option, a board item, a project, or a version marker
under any circumstance. A missing required carrier SHALL be **reported**, never created.

A board carrying the required carrier and **no items at all** SHALL be a successfully-read, empty backlog
rather than a defect, and SHALL be the only state that may render as "no entries yet".

#### Scenario: A board with only a Status field is fully usable

- **WHEN** `/ptp:backlog` runs against a reachable board carrying a `Status` single-select and no other
  custom field
- **THEN** the board is read normally, no validation problem is raised about a missing carrier, and the
  entries render

#### Scenario: A board with no Status field is reported fatally and actionably

- **WHEN** `/ptp:backlog` runs against a reachable board that has no `Status` custom field
- **THEN** a fatal `malformed-file` problem is reported naming that carrier and the type it must have, no
  entries table and no ready set are rendered, nothing is created on the board, and the view does not
  report the backlog as empty

#### Scenario: A leftover Backlog ID field is inert

- **WHEN** the board still carries a `Backlog ID` text field from an earlier ptp
- **THEN** no validation problem is raised, its values are never read into the entry model, and no ptp
  command writes to or removes it

### Requirement: The ten entry fields map to five board carriers

Each recognized entry field SHALL be read from exactly one source, as follows: `id` from the **board
item's own node id**, which is the item's identity rather than a carried value; `title` from the item
content's title; `description` from the item body, everything before the metadata block's opening
sentinel; `status` from the board's `Status` single-select through the option table; `changeEpics`,
`attributionWarnings`, `runBaseline`, and `notes` from the metadata block in the item body; and
`createdAt` and `updatedAt` from the board item's own stamps.

The **five carriers** SHALL therefore be: the one required custom field `Status`; the two positional
carriers on the item itself, its title and its body; and the two board stamps. `id` SHALL NOT be counted
as a carrier, being the identity the other nine hang on rather than a slot the item carries, and SHALL
have **no writable carrier**.

The document's `version` SHALL come from the board's version marker, and its `epics` SHALL be the board's
items ordered per the `backlog` capability's canonical order.

No entry field SHALL be read from more than one carrier, and no board state SHALL cause a field to be
inferred from a carrier other than its own.

#### Scenario: An entry is assembled from its five carriers plus its identity

- **WHEN** an item carries a title, body prose, a `Status` of `Todo`, and a well-formed metadata block
- **THEN** the produced entry carries the item's node id as `id`, that title, the body prose before the
  sentinel as `description`, `status` `pending`, the block's four fields, and the item's own stamps as
  `createdAt` and `updatedAt`

#### Scenario: The identifier is never written

- **WHEN** any backlog writer plans its journal rows
- **THEN** `id` is never a planned row, sharing the never-written bucket with `createdAt` and `updatedAt`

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

**`updatedAt` SHALL be read by nothing computed.** `createdAt` SHALL be read by the canonical `epics`
order, the ready-set order, and the problem sort key, and this SHALL be stated in place rather than left
to inference. The churn argument SHALL be carried forward in amended form: `createdAt` is the one board
stamp the board never mutates after creation, so a card **touched** in the UI moves only `updatedAt` and
therefore changes what the view *displays* about it and nothing about what the view *computes*.

A `malformed-entry` on `createdAt` SHALL withhold the ready set as any structural problem does, SHALL
place the entry after every entry with a usable stamp in the canonical order, and SHALL **not** make the
store writer-ineligible.

#### Scenario: A UI edit changes what is displayed and nothing computed

- **WHEN** a human edits a card in the GitHub UI and its `updatedAt` moves
- **THEN** the entry's position in the canonical order, its membership in the ready set, and the problem
  order are all unchanged, and only the displayed stamp differs

#### Scenario: An unnormalizable creation stamp is reported, not coerced

- **WHEN** an item's creation stamp will not normalize to a UTC instant
- **THEN** a `malformed-entry` on `createdAt` is reported, the entry orders after every entry with a
  usable stamp, the ready set is withheld, and a writer is still permitted to proceed

### Requirement: Unreachable archived items degrade scope without manufacturing defects

A transport that can enumerate board items but cannot return **archived** ones SHALL be a **transport capability limit and not a document defect**.
It SHALL raise no problem code, and the read SHALL still proceed.

Exactly **one** thing SHALL be withheld: the **ready set**, because an incomplete set of `pending` entries
can put the wrong entry at the **head** of the canonical order and the head is exactly what a runner
consumes. The view SHALL state that it is withheld and why. Nothing else SHALL be withheld, no id
allocation existing to withhold.

Everything else SHALL still be reported, on the criterion of **soundness over a subset**: each surviving
problem code SHALL only ever be *missed* when an entry is unreturnable, never manufactured. The residual
SHALL be stated rather than hidden — an archived entry is not seen at all, and its only consequence is on
the order, which the withheld ready set already bounds.

Degraded scope SHALL **not** make the store writer-ineligible, raising no problem code. What it
establishes SHALL be narrower: a writer that consumes the ready set cannot proceed.

Archive reachability SHALL be read from the capability preflight's record and SHALL **never** be inferred
from the result set, a complete fetch of a board with no archived cards being indistinguishable from an
archive-limited fetch. Only **reachable** SHALL establish full scope; **not reachable** and **not
established** SHALL be treated identically and both SHALL degrade, the two being distinguished only so the
reported reason is honest. Where the record publishes no such fact, the read SHALL degrade rather than
claim a scope it cannot establish.

#### Scenario: Degraded scope withholds the ready set alone

- **WHEN** the preflight record reports archived items as not reachable and `/ptp:backlog` runs
- **THEN** the entries render, no problem code is raised, the ready set is withheld with the reason named
  in the scope note, and no other value is withheld

#### Scenario: The id-allocating refusal is gone

- **WHEN** `/ptp:backlog-add` runs under degraded scope
- **THEN** it proceeds and creates the entry, allocating nothing, and does not refuse on archived
  unreachability

### Requirement: Board-shaped defects are reported through the fixed problem codes with no new code

Every board-shaped defect SHALL be reported through the existing fixed problem vocabulary, and this
capability SHALL introduce **no** additional problem code.

`unparseable-file` SHALL be raised when the board **was obtained** and its content could not be turned
into the in-memory document, and SHALL NOT be used for a failure to reach the board at all.

`malformed-file` SHALL be raised when a required carrier is missing, when a required carrier is present
with the wrong type, when two board fields normalize to the same required carrier name, or when a present
version marker is non-integer, empty, or less than 1.

`unsupported-version` SHALL be raised when the version marker parses to an integer greater than the
supported version.

`duplicate-id` SHALL NOT be raised and SHALL NOT exist, two board items being unable to share a node id.

`malformed-entry` SHALL be raised, in addition to every condition the entry model already defines, when
`Status` is unset or names an option outside the option table, when the metadata block fails to parse, and
when a board timestamp will not normalize to a UTC instant. It SHALL NOT be raisable on an entry's `id`, a
node id being unable to be malformed from ptp's perspective.

The problem sort key SHALL carry **no** separate node-id fallback component for an entry whose id is
unusable, no such entry being possible; the entry's position in the canonical `epics` order — itself total
by its node-id tie-break — SHALL be the key's entry component. Every other component of the key SHALL be
unchanged.

Determinism SHALL be claimed over the **produced document** only — the validator, the entry order, the
ready set, and the problem list being pure functions of it — and SHALL NOT be claimed over the board over
time, the read being non-transactional.

#### Scenario: A missing optional carrier raises nothing while a missing required one is fatal

- **WHEN** a board has no `Status` field and no other custom fields at all
- **THEN** a fatal `malformed-file` is reported for the missing required carrier, and no problem is
  raised for any optional carrier

### Requirement: An unreachable board is a fatal-equivalent outcome and never an empty backlog

A failure to obtain the board, once the preflight has admitted the read, SHALL produce a distinct
`unreachable-store` outcome in place of a document. It SHALL NOT be reported under any problem code and
SHALL NOT be a member of the problem vocabulary.

Its conditions SHALL be: the resolved tool call failed; the project does not exist or is not visible;
authentication or authorization failed; or the paged fetch did not complete. It SHALL carry the tool name
and the transport error in place of a parser message, and SHALL be distinct, as a returned value, from
both "the backlog is empty" and any validation problem.

The outcome SHALL be fatal-equivalent: no entries are rendered and no ready set is computed. The view
SHALL render the short fatal form, naming the outcome and its transport detail in the
validation section, with the board identity always shown and every uncomputable value rendered
`unavailable`.

A board that could not be read SHALL NEVER be rendered as an empty backlog. There SHALL be exactly three
failing **read** exits and two rendering shapes — the incomplete-configuration refusal is not among
them, being a refusal issued before any read is attempted rather than a read that failed: a preflight that did not admit the read renders the preflight's
full STOP message **alongside**, never instead of, the header verdict line; a post-preflight failure to
obtain the board renders the short fatal form naming `unreachable-store`; and an obtained-but-
uninterpretable board renders the same short fatal form naming an `unparseable-file` problem.

#### Scenario: A transport failure is never an empty backlog

- **WHEN** the resolved Projects tool call fails with an authentication error after a passing preflight
- **THEN** the view renders the short fatal form naming the `unreachable-store` outcome, the tool, and
  the transport error, and it does **not** report that the backlog has no entries

### Requirement: The read returns the document and the board handles as separate results

A read that produces a document SHALL return, alongside it, a **handle table keyed by the board item's
node id**, carrying for each entry the item identifier, the content type, and whether the item is
archived. It SHALL NOT carry a `Backlog ID` value, that field no longer being read.

The handles SHALL be kept **outside** the entry objects, so the entry model gains no store-specific
field.

The table SHALL be keyed by node id, which is also the entry's `id`, so the key is the entry's own
identifier and the justification is trivially true: every entry has exactly one, no two entries share one,
and no derived second lookup SHALL be defined.

#### Scenario: Every entry has exactly one handle

- **WHEN** a read produces a document over a board carrying several items
- **THEN** the handle table carries one row per entry, keyed by that entry's own node id, and no entry
  lacks a handle and no two entries share one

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
copied directly as `/ptp:backlog-edit`'s target, and the table SHALL be rendered in the canonical
`createdAt` order.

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
- **THEN** each row carries that entry's node id verbatim in its own column, the table is in `createdAt`
  order, and the view states that the column is what `/ptp:backlog-edit` takes as its target

#### Scenario: The empty board names the board rather than a file

- **WHEN** `/ptp:backlog` runs against a successfully-read board carrying the required custom field and no
  items
- **THEN** the view reports that there are no entries yet, names the board and how entries are added, and
  names no local backlog file as the store

#### Scenario: A legacy backlog file is noticed but not read

- **WHEN** `openspec/backlog.json` exists in the repository and `/ptp:backlog` runs
- **THEN** one scope-note line states that the file is legacy, unread, and not migrated; no byte of it is
  read; and the rendered backlog is exactly what the board says
