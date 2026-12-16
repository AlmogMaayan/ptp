## MODIFIED Requirements

### Requirement: The read returns the document and the board handles as separate results

A read that produces a document SHALL return, alongside it, a **handle table keyed by the board item's
node id**, carrying for each entry the **content type**, whether the item is **archived**, and the
**content node id** — the node id of the object the item's content is, published on **every content type
the transport exposes**, draft issue, issue and pull request alike. It SHALL NOT carry a `Backlog ID`
value, that field no longer being read, and it SHALL NOT carry a second item address.

**The board item's node id SHALL be both the entry's identity and the address the transport's item-scoped
writes take**, so no handle cell SHALL hold an item address, no translation step SHALL exist, and the two
SHALL NOT be described as distinct values. A **content node id SHALL NOT be an item address**: it
addresses the content object through a content-scoped route, it grants no item-scoped write, and it SHALL
NOT be passed anywhere an item id is expected.

**The content node id SHALL NOT be an alternative identity.** It SHALL be carried because content-scoped
writes address the content object rather than the board item, and because the item payload the read
already fetches is the only place it is free.

**A `null` content node id SHALL carry exactly one meaning: the read obtained no content node id for that
item.** It SHALL NOT mean that the item is of any particular content type, SHALL NOT encode a refusal, and
SHALL NOT be read as a statement that any carrier is unwritable. No consumer SHALL infer a content type,
a writability verdict, or a refusal from the cell's presence, absence, or value; the content type SHALL be
taken from the handle's own content-type cell, and the authoritative content type SHALL remain the one the
compose read returns immediately before dispatch. The cell SHALL remain **present and `null`** rather than
absent, so *no content node id for this item* stays distinguishable from *this handle was never
populated*. A `null` cell on a returned, interpretable item SHALL raise **no problem code** and SHALL NOT
be a new fatal; an item returned without interpretable content SHALL remain the existing fatal, unchanged.

**Two claims SHALL NOT appear in any artifact.** That a `null` content-scoped handle cell is the concrete
shape of a content-type refusal; and that there is no route at all to a non-draft item's title or body.
Both SHALL be retired rather than restated in a weakened form. What the board's write surface offers per
content type, and what refuses, SHALL be stated by the write-surface contract and SHALL NOT be derived
from the presence or absence of a handle cell.

The read SHALL also return the required carrier's **own node id** and its options as **`{ id, name }`
pairs**, verbatim and in board order, with the **names unnormalized**. Option selection SHALL continue to
match on the **name** through the resolved table; the id SHALL be carried because the write path takes an
id and the field read is the only place it is free. Matching on an option id SHALL NOT be introduced.

The handles SHALL be kept **outside** the entry objects, so the entry model gains no store-specific
field.

The table SHALL be keyed by node id, which is also the entry's `id`, so the key is the entry's own
identifier and the justification is trivially true: every entry has exactly one, no two entries share one,
and no derived second lookup SHALL be defined.

#### Scenario: Every entry has exactly one handle

- **WHEN** a read produces a document over a board carrying several items
- **THEN** the handle table carries one row per entry, keyed by that entry's own node id, and no entry
  lacks a handle and no two entries share one

#### Scenario: An issue-backed item carries a content node id

- **WHEN** the board carries an item whose content is an issue and another whose content is a pull request
- **THEN** each entry's handle records its content type **and** that content object's own node id, neither
  cell is `null`, and no artifact states that the item's title or body is unreachable because the content
  is not a draft

#### Scenario: A null cell states nothing about content type or writability

- **WHEN** a consumer reads a handle whose content node id is `null`
- **THEN** it takes the content type from the content-type cell, derives no refusal and no writability
  verdict from the `null`, and the read raises no problem code for it

#### Scenario: The option ids and names are returned together

- **WHEN** a read maps the `Status` carrier
- **THEN** it returns the field's own node id and each option as an id-and-name pair in board order, the
  names unnormalized, and no consumer re-fetches either

## ADDED Requirements

### Requirement: The content node id is published for every item from the reads already issued

The read SHALL publish a content node id for **every** item it produces an entry for — archived and
non-archived alike — and SHALL obtain it **without issuing any additional per-item call and without any
additional read**. A read that satisfies the cell by calling the board once per item SHALL be
non-conformant.

The **supplementary raw query's archived-items selection SHALL select the content's `id` inside the
`Issue` and `PullRequest` inline fragments exactly as it already selects it inside `DraftIssue`.** The
content is a union with no default field set, so an unselected `id` is not returned at all; a selection
omitting either fragment's `id` SHALL be **non-conformant** on the same ground as the selections the read
protocol already declares load-bearing, because an archived non-draft entry would then reach a consumer
with a `null` cell — a **false negative, not a gap**. The archived selection SHALL be self-sufficient for
an archived item, that payload being the complete-entry source for it, so an archived entry's coordinate
SHALL come from the same payload its title, body and status come from.

Where the resolved transport's **non-archived** item output does not carry a content node id, the read
SHALL obtain it from the **roster connection it already issues**, by selecting the content's **type name
and its own `id` only** — no title and no body — so that the roster still duplicates none of the content
the non-archived item read already returned in full. Because the content is a **union**, on which no
field but the type name is selectable directly, that `id` SHALL be selected **inside one inline fragment
per content type the transport exposes**, on the same ground the archived selection's fragments are
required; a union member left without a fragment SHALL be non-conformant rather than an accepted absence. Where both sources return a coordinate for one item they
SHALL return the same value, and the row the **join** already resolved that item to SHALL be
authoritative.

This SHALL NOT be read as assembling an entry field from two payloads. The content node id is a **handle**
and is kept outside the entry objects; the one-payload rule governs **entry fields**, and it SHALL survive
unchanged.

No selection added under this requirement SHALL create anything, write anything, or change what the read
returns beyond the handle cell, and none SHALL introduce a new problem code.

#### Scenario: An archived pull-request item's coordinate comes from its own payload

- **WHEN** the board carries an archived item whose content is a pull request and the supplementary read
  returns it
- **THEN** that entry's title, body, status and content node id all come from the archived selection's own
  payload, and its handle cell is not `null`

#### Scenario: A selection omitting a fragment's id is non-conformant

- **WHEN** a supplementary raw query selects the content id inside the draft-issue fragment only
- **THEN** the read is non-conformant, and the resulting `null` cell on an archived issue-backed entry is
  named as a false negative rather than accepted as an absent coordinate

#### Scenario: No per-item call is introduced

- **WHEN** a board of forty items, half of them issue-backed, is read
- **THEN** every entry's handle carries a content node id, and the read issues exactly the calls the read
  protocol already prescribes, with no call made per item
