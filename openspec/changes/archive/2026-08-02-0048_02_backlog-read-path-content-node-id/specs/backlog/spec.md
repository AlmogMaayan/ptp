## MODIFIED Requirements

### Requirement: The entry identifier is the board item's own node id

The entry `id` SHALL be the **board item's GraphQL node id**, an **opaque string** carrying no ptp-defined
format. It SHALL be supplied by the transport on every item it returns, so it SHALL be required on read and
SHALL be satisfied **by construction**: a read SHALL NOT be able to produce an entry without one.

**That node id SHALL also be the address the transport's item-scoped writes take.** Identity and address
SHALL be the **same value**: no second identifier SHALL be defined for an entry, no translation step SHALL
stand between an entry's `id` and a callable write, and no handle SHALL carry a second **item** address. An
artifact SHALL NOT describe the entry's identity and its write address as distinct values, and SHALL NOT
reintroduce a numeric or otherwise derived second item handle.

A **content node id** carried alongside an entry — the node id of the object the item's content is — SHALL
NOT be an alternative identity and SHALL NOT be an item address. It SHALL exist only because
content-scoped writes address the content object rather than the board item, it SHALL live in the handle
table rather than in the entry model, and it SHALL address the content object through a content-scoped
route only: it grants no item-scoped write and SHALL NOT be passed anywhere an item id is expected. It
SHALL be published for **every content type the transport exposes** rather than for one of them, and it
SHALL be **`null`** only where the read obtained none — a present cell carrying `null`, not an absent one,
so a consumer distinguishes *no content node id for this item* from *this handle was never populated*.

**A `null` in that cell SHALL NOT be given a second meaning.** It SHALL NOT be read as a content type, as
a refusal, or as a statement that any carrier is unwritable, and no artifact SHALL describe it as the shape
of a content-type refusal. The content type SHALL be taken from the handle's own content-type cell, and
what the write surface offers per content type SHALL be stated by the write-surface contract rather than
inferred from this cell.

**The coordinate's existing status is unchanged and is not weakened by its generalization.** It remains a
**dispatch coordinate and never an identity**, it SHALL NOT enter any command's argument grammar, and no
report SHALL name it as an entry's identifier — every report SHALL continue to name an entry by its **item
node id** and title. A coordinate published by the **read path** SHALL remain consumable only as a
**hint**, the **fresh compose read** immediately before a carrier write remaining authoritative for both
the coordinate and the content type. Those rules are the dispatch-coordinate requirement's and are cited
here, not restated as an independent grant.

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

#### Scenario: The identity is the write address

- **WHEN** a writer addresses an entry's field value on the board
- **THEN** it passes the entry's own `id`, no second identifier is looked up, and no handle cell supplies
  an item address

#### Scenario: A content-node handle is not an identity on any content type

- **WHEN** an entry's item content is a draft issue, and another entry's is an issue
- **THEN** each carries its own content node id in the handle table, each entry's `id` remains the board
  item's node id, and neither value is substituted for the other on either content type

#### Scenario: The read-path coordinate is a hint and the compose read is authoritative

- **WHEN** a writer holds a content node id published by the read path and is about to compose a carrier
  write
- **THEN** it takes the coordinate and the content type from the fresh compose read, treats the published
  value as a hint only, and no artifact describes the handle cell as a dispatch source

#### Scenario: No command allocates an identifier

- **WHEN** `/ptp:backlog-add` creates an entry
- **THEN** it allocates nothing, writes no identifier, and the created entry's `id` is the node id the
  creation returned
