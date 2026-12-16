# backlog — delta for `0047_06_backlog-gh-read-path`

## MODIFIED Requirements

### Requirement: The entry identifier is the board item's own node id

The entry `id` SHALL be the **board item's GraphQL node id**, an **opaque string** carrying no ptp-defined
format. It SHALL be supplied by the transport on every item it returns, so it SHALL be required on read and
SHALL be satisfied **by construction**: a read SHALL NOT be able to produce an entry without one.

**That node id SHALL also be the address the transport's item-scoped writes take.** Identity and address
SHALL be the **same value**: no second identifier SHALL be defined for an entry, no translation step SHALL
stand between an entry's `id` and a callable write, and no handle SHALL carry an item address. An artifact
SHALL NOT describe the entry's identity and its write address as distinct values, and SHALL NOT reintroduce
a numeric or otherwise derived second item handle.

A **draft-issue node id** carried alongside an entry SHALL NOT be an alternative identity. It SHALL exist
only because the transport's title and body writes address a draft issue rather than a board item, it SHALL
live in the handle table rather than in the entry model, and it SHALL be **`null`** for every other content
type — a present cell carrying `null`, not an absent one, so a consumer distinguishes *this item has no
draft-issue id* from *this handle was never populated*.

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
  an address

#### Scenario: A draft-issue handle is not an identity

- **WHEN** an entry's item content is a draft issue
- **THEN** the draft issue's own node id is carried in the handle table, the entry's `id` remains the
  board item's node id, and neither is substituted for the other

#### Scenario: No command allocates an identifier

- **WHEN** `/ptp:backlog-add` creates an entry
- **THEN** it allocates nothing, writes no identifier, and the created entry's `id` is the node id the
  creation returned
