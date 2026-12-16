# backlog-github-projects Specification

## Purpose
TBD - created by archiving change 0042_03_github-projects-read-path. Update Purpose after archive.
## Requirements
### Requirement: A body that announces a metadata block and fails to deliver one is a defect

The item body SHALL be read as free prose followed by an optional metadata block delimited by an opening
sentinel and a closing sentinel, the block being a single fenced JSON object between them.

The sentinels SHALL be exactly these HTML comments, matched literally and case-sensitively, each on its
own line with leading and trailing whitespace on that line ignored:

- opening sentinel: `<!-- ptp-backlog:begin -->`
- closing sentinel: `<!-- ptp-backlog:end -->`

They are specified here rather than left to the implementer because they are a **storage format**: a
body written under one spelling and read under another loses its metadata silently, and HTML comments
are what keep the block invisible in the GitHub UI.

`description` SHALL be the body before the opening sentinel with trailing blank lines trimmed. A body
with no opening sentinel SHALL be entirely `description` under the same trim, and every block-carried
field SHALL read as its empty value. Only the first sentinel pair SHALL be treated as the block. Text
after the closing sentinel, and prose inside the region around the fence, SHALL be preserved verbatim and
SHALL NOT be part of `description`.

Within the region, exactly **one** fenced code block SHALL be accepted, and its language tag SHALL be
`json` or empty.

Each of the following SHALL raise exactly one `malformed-entry` on `description`, SHALL leave the
block-carried fields **unavailable** rather than defaulted to their empty values, and SHALL preserve the
region **byte-for-byte**: an opening sentinel with no matching closing sentinel; a region with no fenced
code block, or whose only fence carries another language tag; a region with two or more fenced code
blocks; fence contents that are not valid JSON; valid JSON that is not an object; and an object carrying
a duplicate member name, at its top level or inside a `changeEpics` element.

A closing sentinel with no preceding opening sentinel SHALL NOT be a defect: the whole body is
`description`, the closing-sentinel line included, and every block-carried field reads as its empty value.

An **unavailable** field SHALL be a rendering state carried alongside the document as a mask naming the
affected entries and fields. It SHALL NOT be substituted into the document as a value, and it SHALL NOT
be defaulted to its empty value — an empty `attributionWarnings` or `changeEpics` would assert an absence
the item does not support.

#### Scenario: A block that does not parse yields one problem and no defaults

- **WHEN** an item's metadata block contains text that is not valid JSON
- **THEN** exactly one `malformed-entry` on `description` is reported for that entry, its four
  block-carried fields render as unavailable rather than as empty values, the region is preserved
  byte-for-byte, and every other entry is unaffected

#### Scenario: A stray closing sentinel is benign

- **WHEN** an item body contains a closing sentinel with no preceding opening sentinel
- **THEN** no validation problem is raised, the whole body including that line is `description`, and the
  block-carried fields read as their empty values

### Requirement: The version marker gates reads and writes and an absent marker reads as v1

The document `version` SHALL be read from a marker line in the board project's short description, and
from its readme **only** when the short description carries no marker candidate at all.

The marker key SHALL be exactly `ptp-backlog-version:`, matched literally and case-sensitively.

A **marker candidate** SHALL be any line matching `^\s*ptp-backlog-version:` — the key present at the
start of the line after **any amount of leading whitespace**, whatever follows it — and the **value**
SHALL be whatever follows the colon, whitespace-trimmed. Leading whitespace SHALL NOT prevent a line
from being a candidate: an indented marker is a **present** marker, and treating it as absent would read
it as v1, the silent coercion this gate exists to prevent. Candidate detection and value parsing SHALL
be separate steps, so that a marker key with no value is a present-but-invalid marker rather than an
absent one. Within whichever string is consulted, the first candidate SHALL win.

The gate SHALL be: a value of `1` reads and writes normally; an integer greater than the supported
version SHALL cause both reads and writes to **refuse**, reporting `unsupported-version` with the found
and supported versions; a value that is present but non-integer, empty, or less than 1 SHALL raise
`malformed-file` and refuse both directions; and **no candidate in either string** SHALL be read as
`version: 1`, synthesized in memory, with writes permitted.

The absent-marker case SHALL be rendered honestly in the view as an assumed version rather than as a
stored one.

#### Scenario: A board that predates ptp is readable

- **WHEN** a board carries no version marker in either its short description or its readme
- **THEN** the document is read as version 1, no validation problem is raised, and the header states that
  the version was assumed because no marker is present

#### Scenario: A marker key with no value is invalid rather than absent

- **WHEN** the short description carries the marker key followed by nothing
- **THEN** `malformed-file` is reported and the version is not silently assumed to be 1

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

### Requirement: The backlog store is read whole and read-only

A backlog read SHALL resolve the `backlog.*` configuration and evaluate its **completeness verdict
first**, before the capability preflight and before any board call. On an **incomplete** verdict the
read SHALL refuse non-silently, naming the missing required keys, and SHALL make no board call at all.
This step SHALL NOT be folded into the preflight: the preflight establishes that the transport is
reachable and says nothing about whether a board was named, so without this step an unset
`projectOwner` or `projectNumber` reaches the transport and returns as a project-not-found
`unreachable-store` — a transport error standing in for a configuration the user can actually fix.

**That verdict SHALL be evaluated by the invoking command as its own first action, ahead of consulting
this capability's read protocol.** Specifying the gate only as step 0 *of* the read protocol SHALL NOT
satisfy this requirement: the preflight is step 1 of that same protocol, so a gate reachable only from
inside the protocol is a gate the preflight can be reached without. The refusal SHALL therefore be
stated in the command's own numbered steps or preconditions, naming the grounds and citing this
capability for their content.

**"Own first action" SHALL carry the definition given in the backlog capability's gate requirement and
SHALL NOT be read literally.** It means the first action that reaches the **store**, the **transport**,
or the **worktree**. A command's own local checks that reach none of those three — argument parsing and
argument validity, and any mode, posture, count-token or invocation classification it already performs —
SHALL be permitted to precede the gate and SHALL NOT be reordered behind it, so that a malformed
argument is still reported as itself rather than masked by a configuration refusal. This definition
governs every use of the phrase in this requirement, its scenarios included.

The refusal SHALL have exactly **two** grounds, and the read SHALL take them in a fixed order: an
**incomplete** `backlog.*` configuration naming the missing required keys; and a **colliding resolved
status-option table**. Both SHALL be decidable from configuration alone, so both SHALL precede the
preflight and precede every board call, and **no transport call SHALL be made on either**.

**The ground count SHALL be two rather than three because the third ground's subject was retired, not
because a live ground was dropped.** The former invalid-transport-server ground was decidable only from
a configuration key that no longer exists; retiring the key retires the ground, and no configuration
state that previously reached it is now reachable by any other path. Because board identity is the only
required configuration, the missing-key set SHALL contain only `backlog.projectOwner` and/or
`backlog.projectNumber`.

A backlog read SHALL then run the capability preflight and, on a verdict that does not admit reading,
SHALL terminate through the preflight's own non-silent STOP rather than through any problem code or
outcome of this capability.

On a verdict that admits reading, the read SHALL issue **four** reads in this execution order and SHALL
NOT reorder them:

1. a **project read**, establishing the project's title, its URL, the two strings the version marker may
   live on, the project's own node id, the owner type, and the **item and field counts that size the two
   list reads below**. It SHALL be the only source of those values, and none of them SHALL be inferred
   from the items;
2. a **field read**, before any item call, establishing over the returned field descriptors and under
   this capability's own normalization: the required carrier's presence, its type, a normalized-name
   collision, a **flattened-key collision**, the field count ceiling, the required carrier's node id, and
   its options as `{ id, name }` pairs in board order with the names unnormalized;
3. an **item read** returning the board's **non-archived** items, their content, and their flattened field
   values, passing **no** server-side item filter;
4. a **supplementary read** recovering what the item read cannot return — the board stamps, the archived
   flag, and the **archived items themselves as complete entries**.

The four reads SHALL then be joined, the carriers mapped, the version gate applied, the document
validated, and the result returned.

Every **fatal carrier defect SHALL be decided at the field read, before any item call**, so that a board
defect can never be reported as a transport failure. A server-side item filter SHALL NOT be passed: it
would be a membership test the capability forbids, it is host-gated, and under it the response's
`totalCount` counts the filtered set, which would defeat the reconciliation this capability requires.

The read SHALL create nothing — no project, no custom field, no `Status` option, no item, and no version
marker — SHALL modify nothing, and SHALL delete nothing. A defect SHALL be **reported**, never repaired,
never overwritten, and never worked around.

This capability SHALL define **no** write path. A write to the board is out of scope for this capability
and is specified separately.

#### Scenario: An incomplete configuration refuses before any board call

- **WHEN** `/ptp:backlog` runs with `backlog.projectNumber` unset in every configuration layer, while the
  transport is otherwise fully reachable
- **THEN** the read refuses non-silently naming `backlog.projectNumber` as missing, makes no transport
  call, and does **not** report the failure as `unreachable-store` or as a project that could not be
  found

#### Scenario: The gate is taken before the read protocol is entered

- **WHEN** `/ptp:backlog` runs with no `backlog.*` key set in any configuration layer
- **THEN** the command refuses on its own first action, naming `backlog.projectOwner` and
  `backlog.projectNumber`, without entering the read protocol, without running the capability preflight,
  and without invoking any transport command

#### Scenario: The refusal enumerates exactly two grounds

- **WHEN** the read protocol's configuration gate is inspected in any artifact that states it
- **THEN** it enumerates exactly two grounds — an incomplete configuration and a colliding resolved
  status-option table — and no artifact states a third ground or names a transport-server configuration
  key among the grounds

#### Scenario: A missing required carrier is decided before any item is fetched

- **WHEN** the board carries no `Status` field
- **THEN** the fatal `malformed-file` is raised from the field read, no item read is issued, and the
  failure is not reported as a transport error

#### Scenario: A read against a defective board changes nothing on it

- **WHEN** `/ptp:backlog` runs against a board that carries the required custom field and a card whose
  metadata block does not parse
- **THEN** that defect is reported, and the read issues no mutating operation at all: no field created,
  no option created, no item created, and no body edited

#### Scenario: A fatal carrier defect suppresses the item-level defects behind it

- **WHEN** the board is missing the required custom field **and** also carries a card whose metadata
  block does not parse
- **THEN** only the fatal `malformed-file` is reported, the card's defect is not reported because no item
  read was issued, and the read still issues no mutating operation at all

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

### Requirement: Unknown data survives in both board scopes and the metadata block has one canonical form

Data the mapping does not recognize SHALL survive in both scopes it can occur in.

Inside the metadata block — at its top level and inside a `changeEpics` element — an unrecognized key
SHALL be retained with its name and its complete nested value, SHALL NOT be a validation problem, and
SHALL be reported as ignored by the view. The block's recognized keys SHALL be exactly `changeEpics`,
`attributionWarnings`, `runBaseline`, and `notes`; any other key, whatever the entry model calls it, SHALL
be unrecognized and SHALL be read into nothing.

Board custom fields the mapping does not recognize SHALL be preserved by construction: never read into
the entry model, never written, and never removed.

The metadata block's canonical form SHALL be defined once, here, and performed by whichever change ships
a writer: the four recognized keys in the entry model's order, then unrecognized keys ascending
lexicographically by key name; within a `changeEpics` element, `id`, then `attribution`, then its
unrecognized keys under the same rule; `changeEpics` elements retaining their array order as read; and
the interior of an unrecognized value emitted exactly as read and never re-sorted.

The sentinel pair SHALL be written when at least one block-carried field is non-empty, **or** an
unrecognized key exists, **or** the region carries preserved text bound to it — the third condition
because in-region prose and text after the closing sentinel are anchored by the sentinels and by nothing
else, so dropping the pair would turn a user's note into `description` on the next read.

#### Scenario: A hand-written dependency key is retained and ignored

- **WHEN** an item's metadata block carries a `dependsOn` key left by a hand edit
- **THEN** the key and its complete value are retained, it is reported as ignored, no validation problem
  is raised, and no entry field is populated from it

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

### Requirement: Unreachable archived items degrade scope without manufacturing defects

A transport that can enumerate board items but cannot return **archived** ones SHALL be a **transport
capability limit and not a document defect**. It SHALL raise no problem code, and the read SHALL still
proceed.

Exactly **one** thing SHALL be withheld: the **ready set**, because an incomplete set of `ready` entries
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

**Archive reachability SHALL be a property of the resolved transport rather than a constant.** Where the
resolved transport can address the item connection's archived-state filter directly, archived items SHALL
be returned **as complete entries**, reachability SHALL be established, and **this requirement's
withholding SHALL NOT fire**: the ready set is produced, an archived item is an ordinary entry in the
canonical order, and a consumer of the ready set proceeds.

**Recovering only an archived item's timestamps SHALL NOT establish reachability.** An archived entry
reaching `epics` with no `title` and no `status` raises structural problems that withhold the ready set
regardless, so a transport SHALL be taken to establish reachability only when it returns archived items
**whole** — identity, stamps, content, and status.

This requirement SHALL be retained rather than deleted, archive reachability being per-transport, so that
a transport lacking it can never silently run the backlog on a partial order.

#### Scenario: Degraded scope withholds the ready set alone

- **WHEN** the preflight record reports archived items as not reachable and `/ptp:backlog` runs
- **THEN** the entries render, no problem code is raised, the ready set is withheld with the reason named
  in the scope note, and no other value is withheld

#### Scenario: A transport that returns archived items whole does not degrade

- **WHEN** the preflight record establishes archive reachability and the read returns each archived item
  with its identity, stamps, content, and status
- **THEN** the ready set is produced, each archived item is an ordinary entry in the canonical order
  flagged as board-archived, and no withholding is reported on archive grounds

#### Scenario: Timestamps alone do not lift the withholding

- **WHEN** a read recovers archived items' creation stamps but not their titles or statuses
- **THEN** those entries raise structural problems, the ready set is still withheld, and the transport is
  not treated as having established archive reachability

#### Scenario: The id-allocating refusal is gone

- **WHEN** `/ptp:backlog-add` runs under degraded scope
- **THEN** it proceeds and creates the entry, allocating nothing, and does not refuse on archived
  unreachability

### Requirement: The read path installs every writer's refusal

`/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, and `/ptp:backlog-continue` SHALL each
refuse **non-silently and up front** whenever they cannot write, naming the specific reason. The
**unshipped-write-path** wording SHALL be retired by the change that ships the board write path, that
refusal's antecedent having lapsed the moment the write path landed.

**Retiring that wording SHALL retire no other refusal.** The grounds on which a writer still refuses
SHALL be the ones their owning contracts define, cited and not restated here: the store contract's
**writer-eligibility** rule; the capability preflight's **read-only** and **unavailable** verdicts; the
read path's **degraded-scope** withholding, for a writer that consumes something withheld; an entry whose
content type offers **no path to update the carrier** a planned field rides; and the read path's **two
configuration grounds** — an incomplete `backlog.*` configuration and a colliding resolved status-option
table. Each SHALL name its own cause, and none SHALL be worded over the write path being unshipped.

**The two configuration grounds SHALL be enumerated in each writer's refusal contract.** A
closed-looking enumeration that omits a live ground reads as a statement that the ground does not exist.
Where a writer previously enumerated a third, transport-server ground, that ground SHALL be **removed
together with the configuration key that defined it**, and its removal SHALL NOT be read as licence to
weaken either surviving ground.

**Every writer SHALL take the configuration grounds as an aborting precondition ordered before its
branch guard**, so that an invocation that provably cannot write — decided from configuration alone, at
no transport cost — SHALL NOT cause a stash, a checkout, a pull, or a branch to be cut. A writer whose
first configuration read occurs inside a spawned main run SHALL NOT satisfy this clause. Where a writer
carries a combined "resolve the configuration and evaluate the preflight verdict" precondition, that
precondition SHALL be expressed as an **ordered pair** — the configuration grounds first, the preflight
verdict second and reachable only when the first passed — because a conjunction cannot express that a
failing first gate precludes the second, and because the configuration resolver is contractually
forbidden from stopping anything itself.

**Exactly one refusal SHALL exist per command**, and no second, divergently-worded refusal SHALL be added
by any later change — that change SHALL amend the existing one instead. This rule SHALL survive both the
write path shipping and the transport changing, **unweakened and unchanged in scope**: neither retiring
the unshipped-write-path wording, nor adding the configuration grounds, nor removing a ground whose
configuration key was retired SHALL be read as licence to add a second refusal contract to any command.
The grounds enumerated above SHALL be carried as **conditions within that one refusal contract**, each
naming its own cause when it fires.

**No writer SHALL fall back to a local backlog file, to any other store, or to any other recovery path,
under any verdict, any problem, any refusal, or any write outcome.** A fallback would split one backlog
across two stores. This prohibition SHALL survive both the write path shipping and the transport changing
**unchanged and unweakened**, and SHALL bind the **error path** as well as the refusal path: a failed,
partial, or unresolved write SHALL NOT be compensated, mirrored, or recorded anywhere but the board and
the operation's own report.

**The precedence clause SHALL lapse with the refusal it served.** No artifact SHALL retain a clause
asserting that a writer's file-shaped description is merely unreachable, and none SHALL read any
surviving text as permission to touch a local backlog file.

#### Scenario: The unshipped-write-path refusal is retired when the write path lands

- **WHEN** the board write path has shipped and `/ptp:backlog-run` is invoked against a readable board
  with a `ready` preflight verdict and a writer-eligible store
- **THEN** it does not refuse, no refusal names an unshipped write path, and it proceeds through the
  ordered write sequence

#### Scenario: Retiring the wording retires no other refusal

- **WHEN** the write path has shipped and a writer meets writer-ineligibility, a read-only preflight
  verdict, or degraded scope on something it consumes
- **THEN** it still refuses non-silently, naming that specific cause rather than the write path, through
  that command's **single** refusal contract rather than a second one added for the ground

#### Scenario: A writer names the two configuration grounds in its one refusal contract

- **WHEN** any of the four writer command files is read
- **THEN** its single refusal contract enumerates the incomplete-configuration and
  colliding-status-option-table grounds among its conditions, citing the owning contract for each, names
  no transport-server ground, and the file carries exactly one refusal contract

#### Scenario: A combined configuration-and-preflight precondition is split into an ordered pair

- **WHEN** `/ptp:backlog-run` or `/ptp:backlog-continue` evaluates its transport preconditions
- **THEN** the configuration grounds are taken first as their own precondition, the preflight verdict is
  evaluated only if that precondition passed, and no transport call is made when the configuration
  precondition refuses

#### Scenario: Removing a retired ground adds no second refusal

- **WHEN** the change that retires the transport-server configuration key edits each writer's refusal
  grounds
- **THEN** each writer still carries exactly one refusal contract, the surviving grounds are unweakened,
  and no ground is restated as a separately worded refusal of its own

#### Scenario: No fallback survives the write path shipping

- **WHEN** a write group ends in any verdict other than `complete`
- **THEN** no local backlog file is read, created, or written, no other store is substituted, no
  compensating write is issued, and the outcome is recorded only on the board and in the report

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
`Status`, a single-select field. **Exactly one** custom field SHALL be **required**; any number of further
custom fields MAY be present, and their presence SHALL NOT make a board unusable, SHALL NOT be a validation
problem, and SHALL NOT be read into the entry model — **subject to the flattened-key collision rule and the
field-count ceiling specified separately**.

The required carrier's type SHALL be matched against **the type name the resolved transport reports**, and
an artifact SHALL NOT compare against a literal the transport never emits.

A `Backlog ID` field left on a board by an earlier ptp SHALL be treated as any other unrecognized custom
field: never read, never written, never removed. Its presence SHALL NOT be a validation problem, and no
ptp command SHALL delete it.

The required carrier SHALL raise `malformed-file` and SHALL be **fatal** when it is **absent** from the
board or **present with a different type**, because no item on that board can yield a required entry field
and deriving a value from a differently-typed field would be a coercion. The problem SHALL name the missing
or mistyped carrier and the type it must have.

A required carrier that is present, correctly typed, and carries **no selectable options at all** SHALL
NOT be a defect: the field exists and has the right type, and the existing missing-status-option advisory
SHALL name every status in consequence. Where the transport omits an empty option list from its output,
that omission SHALL be read as **zero options** and SHALL NOT be read as a value the transport failed to
return.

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

#### Scenario: A Status field with no options is not a defect

- **WHEN** the board's `Status` single-select carries no options
- **THEN** no validation problem is raised on that ground, and the missing-status-option advisory names
  every status the board can carry no option for

#### Scenario: A leftover Backlog ID field is inert

- **WHEN** the board still carries a `Backlog ID` text field from an earlier ptp
- **THEN** no validation problem is raised, its values are never read into the entry model, and no ptp
  command writes to or removes it

### Requirement: The ten entry fields map to five board carriers

Each recognized entry field SHALL be read from exactly one source, as follows: `id` from the **board
item's own node id**, which is the item's identity rather than a carried value; `title` from the item
content's title; `description` from the item body, everything before the metadata block's opening
sentinel; `status` from the board's `Status` single-select through the option table; `changeEpics`,
`attributionWarnings`, `runBaseline`, and `notes` from the metadata block **in the item body**; and
`createdAt` and `updatedAt` from the board item's own stamps.

The **five carriers** SHALL therefore be: the one required custom field `Status`; the two positional
carriers on the item itself, its title and its body; and the two board stamps. `id` SHALL NOT be counted
as a carrier, being the identity the other nine hang on rather than a slot the item carries, and SHALL
have **no writable carrier**.

**The item body SHALL be read from the content payload of whichever item-returning read carried that
item** — the item read for a non-archived item, the supplementary read for an archived one — and on
**every content type the transport exposes**, draft issue, issue, and pull request alike, so `description`
and all four block-carried fields have a reachable source on both paths. The two reads draw from
connections **partitioned by archive state**, so this is one carrier with two sources and never two
carriers; where a mid-read archive transition places one item in both, the join SHALL resolve it to
**exactly one row before any carrier is read**, so each field of each produced entry still comes from one
payload. **The board stamps SHALL be read from the supplementary read**, the item read not carrying them.

A read SHALL NOT introduce a board-wide unavailability of the body, and the unavailable mask SHALL
retain **exactly one** cause: an entry whose metadata block did not parse. A transport that could not
return an item body at all would be a **transport capability limit** rather than a document defect, and
no such limit SHALL be asserted where the transport does return the body.

The document's `version` SHALL come from the board's version marker, and its `epics` SHALL be the board's
items ordered per the `backlog` capability's canonical order.

No entry field SHALL be read from more than one carrier, and no board state SHALL cause a field to be
inferred from a carrier other than its own. Two reads that return **disjoint** sets of items SHALL NOT be
treated as two carriers for one field.

#### Scenario: An entry is assembled from its five carriers plus its identity

- **WHEN** an item carries a title, body prose, a `Status` of `Ready`, and a well-formed metadata block
- **THEN** the produced entry carries the item's node id as `id`, that title, the body prose before the
  sentinel as `description`, `status` `ready`, the block's four fields, and the item's own stamps as
  `createdAt` and `updatedAt`

#### Scenario: A draft issue's body is read like any other content type's

- **WHEN** the board's items are draft issues
- **THEN** each entry's `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`
  are read from that item's body, and none of the five is reported as unavailable on transport grounds

#### Scenario: The identifier is never written

- **WHEN** any backlog writer plans its journal rows
- **THEN** `id` is never a planned row, sharing the never-written bucket with `createdAt` and `updatedAt`

### Requirement: The seven status values map to Status option names through a configurable table with a built-in default

The entry `status` SHALL be read from the selected `Status` option's **name**, matched
**case-insensitively** with surrounding whitespace **trimmed**, through the **resolved status-option
table**.

The **built-in default table** SHALL be, in canonical status order: `backlog` from `backlog` or
`Backlog`; `ready` from `ready` or `Ready`; `in-progress` from `in-progress` or `In Progress`;
`in-review` from `in-review` or `In Review`; `done` from `done` or `Done`; `blocked` from `blocked` or
`Blocked`; `cancelled` from `cancelled`, `Cancelled`, or `Canceled`. Every row SHALL accept its
lowercase-kebab canonical spelling and its Title-Case board name.

`Todo` SHALL NOT appear on any row of the default table. It SHALL NOT be retained as an alias on the
`backlog` row: retaining it would make it impossible to stop `Todo` meaning `backlog` on a board that
uses that column for something else, which is the same ground on which a configured row replaces rather
than extends its default.

The **resolved table** SHALL be that default table with each status's row **replaced** by the
corresponding validated override resolved from `backlog.statusOptions`, and left at its default row where
no override resolved. With `backlog.statusOptions` unset, the resolved table SHALL be the default table
in full.

Configuration SHALL change **which names are in the table** and SHALL NOT change **how a name is
matched**: no fuzzy matching, no near-match, and no inference from option order, position, or color SHALL
be introduced. Configuration SHALL NOT add an eighth status value.

An option name outside the **resolved** table SHALL raise `malformed-entry` on `status` and SHALL NOT be
coerced to a nearby value. An item with **no `Status` value set** SHALL raise `malformed-entry` on
`status`, `status` being required on read and never invented. A board with **no `Status` field**, or one
whose `Status` field is not a SINGLE_SELECT, SHALL remain `malformed-file` and fatal.

The case in which the board's `Status` field **lacks an option** for one of the seven status values SHALL
remain **not a read defect**: no item can carry an option that does not exist. It SHALL instead be
governed by the write path's refusal, and the read view SHALL emit an **advisory note** naming every
status the board can carry no option for. That note SHALL raise **no problem code**, SHALL add nothing to
the problem vocabulary, SHALL withhold **nothing** — not the ready set, not the entries table — SHALL
change no verdict, and SHALL NOT make the store writer-ineligible.

The read SHALL still create no `Status` option under any circumstance.

#### Scenario: A board following the recommended layout reads every pipeline status

- **WHEN** `backlog.statusOptions` is unset and items carry `Status` values of `Backlog`, `Ready`,
  `In Progress`, `In Review`, and `Done`
- **THEN** the entries' statuses are `backlog`, `ready`, `in-progress`, `in-review`, and `done`
  respectively

#### Scenario: A board still running a Todo column is a defect with a configured recovery

- **WHEN** `backlog.statusOptions` is unset and an item's `Status` is `Todo`
- **THEN** `Todo` is outside the resolved table, a `malformed-entry` on `status` is raised naming the
  item, the value is not coerced, and setting `backlog.statusOptions` for the row that column meant
  restores the read without renaming the column

#### Scenario: A renamed column reads through the configured row

- **WHEN** `backlog.statusOptions` sets `{"done": "Shipped"}` and an item's `Status` is `Shipped`
- **THEN** the entry's `status` is `done`

#### Scenario: A configured row replaces rather than extends its default

- **WHEN** `backlog.statusOptions` sets `{"ready": "Next"}` and an item's `Status` is `Ready`
- **THEN** `Ready` is outside the resolved table, a `malformed-entry` on `status` is raised naming the
  item, and the value is not coerced to `ready`

#### Scenario: An unconfigured status keeps its own default row

- **WHEN** `backlog.statusOptions` sets only `{"done": "Shipped"}` and an item's `Status` is `In Review`
- **THEN** the entry's `status` is `in-review`, the `in-review` row having kept its default

#### Scenario: Matching stays case-insensitive and trimmed for configured names

- **WHEN** `backlog.statusOptions` sets `{"blocked": "On Hold"}` and an item's `Status` is `  on hold  `
- **THEN** the entry's `status` is `blocked`

#### Scenario: A status the board cannot carry is noted, not raised as a defect

- **WHEN** the board's `Status` field offers no option named `Blocked` or `blocked`
- **THEN** the view emits an advisory naming `blocked`, no problem code is raised, the ready set is not
  withheld on that ground, and no `Status` option is created

### Requirement: The five pipeline columns in their declared order are the recommended board layout

The default table's first five rows SHALL be the **pipeline** statuses, and their Title-Case names in the
order declared — **`Backlog`, `Ready`, `In Progress`, `In Review`, `Done`** — SHALL be published as the
**recommended left-to-right board layout** for a Projects board used as a ptp backlog.

The auxiliary statuses `blocked` and `cancelled` SHALL be **deliberately excluded** from that recommended
layout. A board that carries no `Blocked` or `Cancelled` option SHALL NOT be a defect on that ground: it
simply has no writable option for those statuses, which the write path's existing zero-match refusal
governs and the read view's existing missing-option advisory names. No new rule, problem code, or verdict
SHALL be added for the omission.

That recommended order SHALL be **documentation and SHALL NOT be a rule**. No read, no ready set, no
transition, and no write SHALL depend on a board option's position, index, or color, and this requirement
SHALL NOT be read as introducing such a dependence. A board that declares the five columns in a different
order, or that carries additional columns between them, SHALL read and write identically.

#### Scenario: Board option order is never read

- **WHEN** a board declares the five recommended columns in a different left-to-right order
- **THEN** every entry's `status` is read identically, the ready set is identical, and no problem, note,
  or verdict is raised on the ordering

#### Scenario: A board with no Blocked column is not defective

- **WHEN** a board carries exactly the five recommended columns and no `Blocked` or `Cancelled` option
- **THEN** the read succeeds, the ready set is not withheld on that ground, and only the existing
  missing-option advisory names those two statuses

### Requirement: A rendered board identity names the provenance of every value it carries

Every surface that renders the board identity SHALL render each of its values **together with that
value's provenance**, and the values SHALL be exactly three: the board's **owner**, the board's **project
number**, and the **identity the transport acts as**.

For the **owner** and the **project number**, the provenance SHALL be the **configuration layer** that
supplied the value. A configuration layer SHALL be rendered by its **role** — the global layer or the
project layer — and SHALL NOT be rendered as a resolved absolute filesystem path, which would place a
username in command output and make the rendering machine-dependent.

For the **acting identity** — the resolved account and host — the provenance SHALL be that the value was
**resolved by the transport CLI itself**. **No configuration key SHALL be named as its source**, no key
supplying it, and it SHALL NOT be rendered as a contract constant, no constant supplying it either. It
SHALL be rendered on every surface that renders a board identity and in every transport failure message,
because more than one account MAY be authenticated at once and acting as the wrong one must be visible
rather than silent.

Where the transport failed **before** it resolved an identity, that surface SHALL **disclose that the
identity was not established**, naming the stage that did not pass, and SHALL render no value in its
place. The no-legal-rendering rule below binds the **value**, not the disclosure: a message that omits
the acting identity entirely reads as a message about a board reached under some identity, which is the
ambiguity this requirement exists to remove.

A value that **no** configuration layer and **no** transport resolution supplied SHALL have **no legal
rendering**. It SHALL NOT be rendered as a bare value, SHALL NOT be rendered as `unavailable`, and SHALL
NOT be inferred, guessed, or taken from any observed source, so that a board identity or an acting
identity that nothing supplied cannot appear in any output.

Provenance SHALL NOT attach to the **project title** or the **URL**. Those come from a board call rather
than from configuration or transport resolution, and their existing `unavailable` rendering already
discloses that they were not obtained.

This obligation SHALL require **no** change to the configuration resolver, **no** new configuration key,
and **no** change to the `backlog.*` schema: the layered resolver already determines which layer last
supplied each key as it walks the layers, and the acting identity is read from the transport's own
resolution.

#### Scenario: A configured board renders where each value came from

- **WHEN** `/ptp:backlog` renders its header for a board whose owner comes from the global layer and
  whose project number comes from the project layer
- **THEN** the header names the owner with the global layer as its source and the project number with
  the project layer as its source, each layer named by role rather than by resolved path

#### Scenario: The acting identity is rendered as transport-resolved, sourced to no key

- **WHEN** the board identity is rendered on any surface
- **THEN** the acting account and host are rendered together with the disclosure that the transport CLI
  resolved them, no configuration key is named as their source, and they are not presented as a
  configured value or as a contract constant

#### Scenario: An unsourced value has no rendering

- **WHEN** a rendering surface holds an owner, project number, or acting identity that no configuration
  layer and no transport resolution supplied
- **THEN** the value is not rendered at all, and no header naming that board is emitted

#### Scenario: More than one account is authenticated

- **WHEN** the transport resolves its acting identity while several accounts are authenticated
- **THEN** the resolved account and host are rendered in the header and in any failure message, so that
  acting as an unintended account is visible in the output rather than silent

#### Scenario: The transport failed before an identity was resolved

- **WHEN** a transport failure message is emitted for a failure that occurred before an account was
  resolved
- **THEN** the message discloses that the acting identity was not established and names the stage that
  did not pass, and it renders no account, host, or placeholder in its place

### Requirement: Every list read passes an explicit limit and reconciles against the response's own totalCount

Every list read of the board SHALL pass an **explicit result limit**, and a read that omits one SHALL be
non-conformant. The resolved transport's list commands default to a small result cap, stop at it, and exit
**successfully**, so an omitted limit silently truncates a backlog and a short read is indistinguishable
from a small board.

The limit SHALL be derived from the **project read's** corresponding count, with a **floor of one**, the
transport rewriting a zero limit to its own default.

Each list read SHALL then compare its returned row count against **that same response's** `totalCount`,
never against the project read's, which was taken at an earlier instant. On a shortfall the read SHALL
**re-issue once** at the returned `totalCount`. A shortfall surviving that re-issue SHALL be the
**`unreachable-store` outcome**, under the existing *the paged fetch did not complete* condition, and SHALL
NOT be reported as a short board or an empty one.

A read supplemented by a raw query SHALL page each of its connections to exhaustion on that connection's
own cursor and SHALL reconcile each against that connection's own `totalCount`. **Its reconciliation
remedy differs and SHALL NOT be conflated with the one above**: a cursor traversal is already the
exhaustive form, so there is no limit to re-issue at. A traversal that does not reach its connection's end,
**and** a completed traversal whose accumulated node count still falls short of that connection's own
`totalCount`, SHALL both be the **`unreachable-store` outcome** directly, with no retry step.

**Where such a traversal spans more than one round, the count it reconciles against SHALL be pinned**: it
SHALL be the **lowest `totalCount` that connection reported across the rounds of its own traversal**. A
`totalCount` that changes between rounds SHALL NOT itself be a defect, SHALL raise no problem code, and
SHALL NOT be treated as evidence about archive reachability — it is the same live-board race the join
already tolerates. The floor SHALL be the lowest observed rather than the first or the last precisely
because **both** directions of drift are benign and neither may manufacture a failure: an item added
mid-traversal raises the count, and an item removed lowers it, so reconciling against either endpoint alone
would report a shortfall on a healthy board.

#### Scenario: A count that moves during a cursor traversal is not a failure

- **WHEN** a supplementary connection is paged over several rounds and reports a higher `totalCount` on a
  later round than on its first, because an item was added to the board mid-read
- **THEN** the traversal reconciles against the lowest count it observed, no problem code is raised, no
  `unreachable-store` outcome is produced, and nothing is concluded about archive reachability

A board carrying the required carrier and **no items** SHALL still satisfy the reconciliation, its row
count and its `totalCount` both being zero, and SHALL remain the only source of the "no entries yet"
rendering. A transport's own "no results" error SHALL NOT be treated as an empty-backlog signal.

#### Scenario: A backlog larger than the transport's default is read whole

- **WHEN** the board holds forty-one items and the transport's default result cap is thirty
- **THEN** the item read passes an explicit limit of forty-one, returns forty-one rows, and reconciles
  against a `totalCount` of forty-one

#### Scenario: An unreconcilable short read is a transport failure, not a short board

- **WHEN** an item read returns fewer rows than its own `totalCount` and the single re-issue at that count
  returns fewer still
- **THEN** the `unreachable-store` outcome is produced, carrying the transport detail, and the backlog is
  not rendered as holding only the rows that came back

#### Scenario: An empty board reconciles trivially

- **WHEN** the board carries the required carrier and no items
- **THEN** the item read returns zero rows against a `totalCount` of zero, the reconciliation passes, and
  the view renders "no entries yet"

### Requirement: A board field whose transport-flattened key collides with identity, content, or the required carrier is fatal

The resolved transport SHALL be taken to return each item as one object carrying the item's identity, its
content, **and every field value the item holds flattened in under a key derived from that field's name**,
with the identity and content keys written **before** the field values — so a board field whose derived key
collides with one of them **silently overwrites** it.

Three collisions SHALL raise `malformed-file` and SHALL be **fatal**, and each problem SHALL **name both**
the offending field and the key it collides with:

- a field whose derived key is the **identity key**, which would replace the entry's node id — the value a
  user copies as an edit target;
- a field whose derived key is the **content key**, which would replace the item's title and body
  together;
- two fields sharing a derived key where one of them is the **required carrier**, which would replace the
  entry's `status`.

Two fields sharing a derived key SHALL NOT be a defect **only** where that key is **neither the identity
key nor the content key** and **neither field is the required carrier** — this capability reading neither
value, and refusing a board over fields it never reads SHALL NOT be introduced. The three fatal conditions
above SHALL take precedence: a shared key that **is** the identity or content key SHALL be fatal under the
first two conditions regardless of how many fields share it, the entry's identity or content being
overwritten either way.

This rule SHALL be a **second, independent** rule alongside the normalized-name collision rule, both SHALL
run, and either alone SHALL be fatal. Both SHALL be decided from the **field list, before any item is
fetched**, so neither can depend on which items happen to carry which values.

**A board carrying more fields — built-in and custom alike — than the transport resolves keys from SHALL raise
`unparseable-file` and SHALL be fatal**, naming the count, the ceiling, and the transport as the cause.
The transport resolves an item's field keys from a bounded prefix of the board's fields and does not page
them, so a value whose field falls outside that window is flattened under an empty key — and where the
required carrier falls outside it, **every entry silently reads as having no status**. It SHALL be
`unparseable-file` rather than `malformed-file`: the board was obtained and it is the **item payload** that
cannot be interpreted, while `malformed-file`'s conditions are a missing, mistyped, or name-colliding
required carrier and a bad version marker.

An item object carrying **no key** for the required carrier SHALL be the genuine *no `Status` selected*
state and SHALL raise `malformed-entry` on `status`. It SHALL NOT be conflated with the read having failed
to request the field, the transport flattening every value an item holds and this capability choosing none
of them.

#### Scenario: A field named so that it overwrites the identity is fatal

- **WHEN** the board carries a custom field whose transport-derived key is the item object's identity key
- **THEN** a fatal `malformed-file` is reported naming that field and the key, no entry is produced, and
  no entry's node id is taken from that field's value

#### Scenario: Two unread fields sharing a key are not a defect

- **WHEN** two custom fields, neither of them the required carrier, share one transport-derived key that is
  neither the identity key nor the content key
- **THEN** no validation problem is raised, and the board is read normally

#### Scenario: Two fields sharing the identity key are fatal, not exempt

- **WHEN** two custom fields, neither of them the required carrier, share a transport-derived key that **is**
  the identity key
- **THEN** a fatal `malformed-file` is reported, the two-unread-fields exemption does not apply, and no
  entry's node id is taken from either field's value

#### Scenario: Too many fields is fatal before any item is read

- **WHEN** the board's field count exceeds the number of fields the transport resolves item keys from
- **THEN** a fatal `unparseable-file` is reported naming the count, the ceiling, and the transport, and no
  item read is issued

### Requirement: An item returned without interpretable content is fatal and is never masked

An item the transport returns with **no interpretable content at all** SHALL raise `unparseable-file` and
SHALL be **fatal** — no title and no body, its content type being none the transport exposes — naming the
item by its node id. The content association being **nullable** on the underlying API, the problem SHALL
state the cause as **likely rather than certain**, the likely one being content the acting identity cannot
resolve — canonically a repository its token cannot see — and SHALL NOT assert it as the only possible
one, a content type newer than the transport reaching the same state. The problem SHALL state the repair
for the likely cause — grant the token access, or remove the card from the board.

It SHALL NOT be masked, and no board-wide or per-entry unavailability cause SHALL be introduced for it:
masking would assert an empty body the read never obtained, which the *unavailable is not empty* rule
forbids.

It SHALL NOT be reported as `malformed-entry` on `title`, which would report a **card** as defective when
the token's **access** is what is defective, and would leave the entry in `epics` asserting values it does
not carry.

Such an item SHALL NOT be excluded from the entry set on membership grounds, every board item being an
entry.

#### Scenario: An unreadable item content is fatal and attributed correctly

- **WHEN** the item read returns a row whose content is absent because the token cannot see the content's
  repository
- **THEN** a fatal `unparseable-file` is reported naming that item's node id and the likely cause, the
  entry is not produced with empty values, and no card is described as malformed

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

### Requirement: The board write path is documented with its transport prerequisites

The plugin's user-facing documentation SHALL state the backlog board's **write surface** plainly: that the
board is written through the transport the transport contract names; that **creating** an entry produces a
**draft-backed** card; and that **title and body updates** work on **all three** content types a board item
can carry — draft-backed, issue-backed and pull-request-backed.

The documentation SHALL state the **out-of-board consequence** of that last fact in user terms: where a
card is backed by a **real issue or pull request**, the update edits **that issue's or pull request's own
carrier** — an update to the entry's title edits its **title**, and an update to any body-carried field
edits its **body**. Either way a **repository artifact** is edited, visible outside the board and not undone
by discarding any branch. It SHALL NOT describe such a card as `Status`-writable only, as
having no in-board write path for its body, or as refusing title, description, notes or run-settling
edits, and SHALL NOT state that ptp never writes to the underlying issue or pull request.

The documentation SHALL state the **authorization prerequisite** in user terms — that reading the board
and writing it require different granted scopes, and that the write scope is the stronger of the two — and
SHALL state that **ptp never performs the credential refresh**, obtaining the scope being a user action.

The documentation SHALL NOT restate the preflight, the write sequence, the write journal, or any refusal's
full text, and SHALL NOT spell any transport tool literal.

#### Scenario: A user learns the write surface without reading a skill

- **WHEN** a user reads the plugin's backlog documentation
- **THEN** it states that creation produces a draft-backed card, that title and body updates work on all
  three content types a board item can carry, that reading and writing need different granted scopes, and
  that ptp never performs the credential refresh

#### Scenario: The repository-artifact consequence is documented, not the retired limitation

- **WHEN** a user reads the same documentation looking for what happens to a card backed by a real issue
- **THEN** it says the update edits that issue's own title or body outside the board — the title carrier
  for a title update, the body carrier for a body-carried field — and it nowhere says the card is
  `Status`-writable only, that its body has no in-board write path, or that ptp never writes the underlying
  issue or pull request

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

### Requirement: The board's write surface is stated per content type and every content type is title/body-writable

The board write surface SHALL be stated as a table over the three content types a board item may carry,
naming for each the path that updates the item's **title and body** and the path that updates the `Status`
field. **No row SHALL record an absent title/body path.**

A **draft-backed** item SHALL have an in-board title/body path — one item-edit call taking the item's
draft-issue content id together with both the title and the body, requiring no project id. An
**issue-backed** and a **pull-request-backed** item SHALL each have a title/body path through the
transport contract's admitted **content mutation**, addressed by the item's **content node id**. **All
three** content types SHALL retain a working `Status` path through the field-value route, which carries no
content-type check.

The consequence SHALL be stated plainly: **every content type is both `Status`-writable and
title/body-writable**, and no artifact SHALL describe an issue- or pull-request-backed entry as
body-unwritable, as partially writable, or as not writer-eligible on its content type.

The **per-carrier content-type refusal SHALL NOT survive**, and its **four consequences** SHALL be retired
with it: an editing command's `title` / `description` / `notes` edits, every settling edit, and the
runner's take SHALL all dispatch against an entry of any content type. Retiring them SHALL remove **no**
bucket, terminal state, verdict or skip-and-continue behaviour — a genuine transport failure SHALL still
land exactly where it did; only the content-type **cause** stops routing into it.

**Two fail-closed leaves SHALL replace the retired refusal**, each refusing before anything is dispatched
on the carrier: a content type **outside the three**, which has no route; and a content type whose
**content node id was not returned** by the read the write composes from, which has a route and no
address and SHALL be reported as a **transport defect**.

The repository blast radius SHALL be recorded as an **accepted cost**, not as a rejected option: a
title/body write against an issue- or pull-request-backed entry **edits that live repository object**,
changing it for every viewer, entering its edit history, notifying its subscribers, and placing the
backlog's sentinel-fenced metadata block in its body. The transport's repository-scoped issue-edit and
pull-request-edit commands SHALL remain **rejected as mechanisms**, requiring repository coordinates the
board read does not publish and reaching nothing the admitted content mutation does not already reach by
node id.

#### Scenario: An issue-backed entry keeps its status writes

- **WHEN** a status transition is requested against an issue-backed entry and the operation plans no title
  or body row
- **THEN** the commit is dispatched normally through the field-value route and no content-type refusal
  fires

#### Scenario: An issue-backed entry accepts a body write

- **WHEN** an edit plans a `notes` change against a pull-request-backed entry
- **THEN** the operation dispatches the content mutation addressed by the item's content node id, writes
  nothing through a repository-scoped edit command, and reports that a repository object was edited

#### Scenario: The write surface is published per content type

- **WHEN** the board contract is read
- **THEN** it carries a table naming, per content type, the title/body path and the `Status` path, records
  no absent title/body path, and states that every content type is both `Status`-writable and
  title/body-writable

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

