# backlog-github-projects — delta for 0042_03_github-projects-read-path

A new capability carrying everything that is true of the backlog **because it is a GitHub Projects
board**: the field mapping, the item body's metadata block, the status option table, the version marker,
the board stamps, the fetch precondition, the board-shaped problem conditions, the `unreachable-store`
outcome, and the board-shaped half of `/ptp:backlog`'s rendering. The store-agnostic half — the entry
model, the problem vocabulary, the ready set, the view's sections — stays in `backlog`.

## ADDED Requirements

### Requirement: A board item is a backlog entry exactly when it carries a non-empty trimmed backlog id

A board item SHALL be a backlog **entry** if and only if its `Backlog ID` field carries a value that is
non-empty **after trimming surrounding whitespace**, and this test SHALL be evaluated **before** any
required-field check.

An item with no `Backlog ID` value, or one that is empty after trimming, SHALL be an **unmanaged item**:
not an entry, excluded from `epics`, excluded from id allocation, **reported** by the view, and **not a
validation problem**. An item carrying a non-empty trimmed value SHALL be an entry whatever its content
type — draft issue, issue, or pull request — and whether or not it is archived. An entry whose value is
non-empty after trimming but is not a well-formed `BK-NNNN` SHALL be a `malformed-entry` on `id`.

Field names SHALL be matched case-insensitively with surrounding whitespace trimmed, and nothing further
SHALL be inferred: a differently-named field is a **missing** field. Two board fields whose names
normalize to the same required carrier name SHALL raise `malformed-file`, naming both colliding field
names, and the carrier SHALL NOT be resolved by choosing one of them.

#### Scenario: A hand-dragged card is unmanaged rather than defective

- **WHEN** a human drags an ordinary issue onto the board and it carries no `Backlog ID` value
- **THEN** it is reported as an unmanaged item, it is not an entry, it contributes nothing to id
  allocation, and no validation problem is raised for it

#### Scenario: A whitespace-only backlog id does not lock writers out

- **WHEN** an item's `Backlog ID` holds only whitespace
- **THEN** it is an unmanaged item, exactly as if the field were empty, and it is **not** reported as a
  `malformed-entry` on `id` — so the store does not become writer-ineligible because of a typed space

### Requirement: Exactly two custom fields must pre-exist and a missing or mistyped required carrier is fatal

A board SHALL be usable as a backlog store when, and only when, it carries **at least** these two custom
fields: `Backlog ID`, of type TEXT, and `Status`, of type SINGLE_SELECT. **Exactly two** custom fields
SHALL be **required**; any number of further custom fields MAY be present, and their presence SHALL NOT
make a board unusable, SHALL NOT be a validation problem, and SHALL NOT be read into the entry model.

A required carrier that is **absent** from the board, or **present with a different type**, SHALL raise
`malformed-file` and SHALL be **fatal**, because no item on that board can yield a required entry field
and deriving a value from a differently-typed field would be a coercion. The problem SHALL name the
missing or mistyped carrier and the type it must have.

A missing **optional** carrier SHALL NOT be a validation problem: the tolerant read supplies the entry
model's empty value **in memory only**, coercing nothing and writing nothing back.

The read SHALL NOT create a required custom field, a `Status` option, a board item, a project, or a
version marker under any circumstance. A missing required carrier SHALL be **reported**, never created.

A board carrying both required carriers and **no item with a non-empty trimmed `Backlog ID`** SHALL be a
successfully-read, empty backlog rather than a defect.

#### Scenario: A board never used as a ptp backlog is reported fatally and actionably

- **WHEN** `/ptp:backlog` runs against a reachable board that has no `Backlog ID` custom field
- **THEN** a fatal `malformed-file` problem is reported naming that carrier and the type it must have,
  no entries table and no ready set are rendered, nothing is created on the board, and the view does not
  report the backlog as empty

#### Scenario: An extra board field is not a defect

- **WHEN** the board carries a `Priority` field the mapping does not recognize
- **THEN** no validation problem is raised, the field is never read into the entry model, and it is
  neither modified nor removed

### Requirement: The ten entry fields map to six board carriers

Each recognized entry field SHALL be read from exactly one board carrier, as follows: `id` from the
`Backlog ID` custom field; `title` from the item content's title; `description` from the item body,
everything before the metadata block's opening sentinel; `status` from the board's `Status`
single-select through the option table; `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`
from the metadata block in the item body; and `createdAt` and `updatedAt` from the board item's own
stamps.

The document's `version` SHALL come from the board's version marker, and its `epics` SHALL be the board's
entries sorted **ascending numeric id** — never board order and never column order. The order SHALL be
total: a malformed id orders after every well-formed one, and two entries sharing an id SHALL be ordered
between themselves by their board item node ids, ascending by Unicode code point.

No entry field SHALL be read from more than one carrier, and no board state SHALL cause a field to be
inferred from a carrier other than its own.

#### Scenario: An entry is assembled from its six carriers

- **WHEN** an item carries `BK-0007` in `Backlog ID`, a title, body prose, a `Status` of `Todo`, and a
  well-formed metadata block
- **THEN** the produced entry carries `id` `BK-0007`, that title, the body prose before the sentinel as
  `description`, `status` `pending`, the block's four fields, and the item's own stamps as `createdAt`
  and `updatedAt`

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

### Requirement: The five status values map to Status option names through a fixed table

The entry `status` SHALL be read from the selected `Status` option's **name**, matched
case-insensitively with surrounding whitespace trimmed, through this fixed table: `pending` from
`pending` or `Todo`; `in-progress` from `in-progress` or `In Progress`; `done` from `done` or `Done`;
`blocked` from `blocked` or `Blocked`; `cancelled` from `cancelled`, `Cancelled`, or `Canceled`.

An option name outside the table SHALL raise `malformed-entry` on `status` and SHALL NOT be coerced to a
nearby value. An item with no `Status` value set SHALL raise `malformed-entry` on `status`, `status`
being required on read and never invented.

The board's `Status` field lacking an option for one of the five values SHALL NOT be a read defect, no
item being able to carry an option that does not exist.

#### Scenario: An unrecognized column is reported rather than coerced

- **WHEN** an item's `Status` is set to an option named `Needs review`
- **THEN** a `malformed-entry` on `status` is reported for that entry and no nearby status value is
  assumed for it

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

`createdAt` and `updatedAt` SHALL be read from the board item's own stamps, normalized to an ISO-8601
UTC instant, any offset converted to UTC. A stamp that will not normalize SHALL raise `malformed-entry`
on that field and SHALL NOT be coerced. A stamp the transport does not return SHALL read `null`, its
empty value, and SHALL NOT be a defect.

Both stamps SHALL be **store-maintained**: ptp SHALL send no value for either. Consequently a writer's
in-memory `updatedAt` bump SHALL NOT be persisted, and no caller SHALL treat a post-write in-memory
`updatedAt` as the stored value.

A `createdAt` or `updatedAt` key appearing inside the metadata block SHALL NOT be a recognized carrier:
it SHALL be retained as unrecognized data, reported as ignored, and SHALL play no part in the entry
model.

#### Scenario: A UI edit moves a stamp without changing anything computed

- **WHEN** a human edits a card in the GitHub UI and the item's `updatedAt` moves
- **THEN** the view displays the new stamp, no validation problem is raised, and neither the entry order,
  the ready set, nor the problem list changes as a result

### Requirement: Backlog id allocation over a board requires a complete fetch and uses no persisted counter

Before any id is allocated, the read SHALL require a **complete** item fetch. **Complete SHALL mean
pagination-complete**: every page retrieved and the cursor exhausted, with no page erroring. A fetch that
is not pagination-complete SHALL produce the `unreachable-store` outcome and SHALL allocate **no** id,
because a maximum taken over a partially-fetched board would reuse a live id.

An item set that is **pagination-complete** but whose **archive coverage is not established** SHALL NOT
be treated as an incomplete fetch and SHALL NOT produce `unreachable-store`. It is governed instead by
the degraded-scope requirement, which withholds allocation without classifying a transport capability
limit as a failure to obtain the board. The two SHALL be kept distinct: pagination failing is the board
not being obtained; an archive tier the transport cannot return is the board being obtained in part, by
a transport that says so.

The allocation input SHALL be exactly the board's entries: items carrying a non-empty trimmed
`Backlog ID`, **archived items included** and unmanaged items excluded. Allocation SHALL NOT be derived
from the item count, and SHALL NOT rely on a persisted counter, a manifest, a sentinel item, or any other
persisted state.

When any entry's id is malformed or two entries share an id, the store SHALL be writer-ineligible and no
id SHALL be allocated.

#### Scenario: A partial page fetch allocates nothing

- **WHEN** the paged item fetch errors partway through, or the cursor is not exhausted while items remain
- **THEN** the `unreachable-store` outcome is produced, no id is allocated, and no entries, ready set, or
  next id is computed

#### Scenario: Archived cards still hold their numbers

- **WHEN** the highest-numbered entry on the board is archived and a new id is allocated
- **THEN** that entry is counted in the maximum, and the allocated id is one greater than its number

### Requirement: The backlog store is read whole and read-only

A backlog read SHALL resolve the `backlog.*` configuration and evaluate its **completeness verdict
first**, before the capability preflight and before any board call. On an **incomplete** verdict the
read SHALL refuse non-silently, naming the missing required keys, and SHALL make no board call at all.
This step SHALL NOT be folded into the preflight: the preflight establishes that the required tools are
callable and says nothing about whether a board was named, so without this step an unset
`projectOwner` or `projectNumber` reaches the transport and returns as a project-not-found
`unreachable-store` — a transport error standing in for a configuration the user can actually fix.

A backlog read SHALL then run the capability preflight and, on a verdict that does not admit reading,
SHALL terminate through the preflight's own non-silent STOP rather than through any problem code or
outcome of this capability.

On a verdict that admits reading, the read SHALL fetch every item page to cursor exhaustion, apply the
membership rule, map the carriers, apply the version gate, validate, and return.

The read SHALL create nothing — no project, no custom field, no `Status` option, no item, and no version
marker — SHALL modify nothing, and SHALL delete nothing. A defect SHALL be **reported**, never repaired,
never overwritten, and never worked around.

This capability SHALL define **no** write path. A write to the board is out of scope for this capability
and is specified separately.

#### Scenario: An incomplete configuration refuses before any board call

- **WHEN** `/ptp:backlog` runs with `backlog.projectNumber` unset in every configuration layer, while the
  required Projects tools are all callable
- **THEN** the read refuses non-silently naming `backlog.projectNumber` as missing, makes no Projects
  tool call, and does **not** report the failure as `unreachable-store` or as a project that could not
  be found

#### Scenario: A read against a defective board changes nothing on it

- **WHEN** `/ptp:backlog` runs against a board with a missing required custom field and a card whose
  metadata block does not parse
- **THEN** both defects are reported, and the read issues no mutating operation at all: no field
  created, no option created, no item created, and no body edited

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

`duplicate-id` SHALL be raised when the same id appears on more than one entry, exactly as the shared
vocabulary defines it and with no board-specific narrowing — two entries carrying the same malformed
value raise `duplicate-id` as well as their `malformed-entry` on `id`.

`malformed-entry` SHALL be raised, in addition to every condition the entry model already defines, when a
`Backlog ID` is non-empty after trimming but malformed, when `Status` is unset or names an option outside
the option table, when the metadata block fails to parse, and when a board timestamp will not normalize
to a UTC instant.

The problem sort key's fallback for an entry whose id is unusable SHALL be the **board item's node id**,
ascending by Unicode code point of its canonical JSON serialization, a board having no array index. Every
other component of the key SHALL be unchanged.

Determinism SHALL be claimed over the **produced document** only — the validator, the entry order, the
ready set, and the problem list being pure functions of it — and SHALL NOT be claimed over the board over
time, the read being non-transactional.

#### Scenario: A missing optional carrier raises nothing while a missing required one is fatal

- **WHEN** a board has a `Status` field but no `Backlog ID` field, and no other custom fields at all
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

The outcome SHALL be fatal-equivalent: no entries are rendered, no ready set is computed, and no id is
allocated. The view SHALL render the short fatal form, naming the outcome and its transport detail in the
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
node id**, carrying for each entry the item identifier, the raw `Backlog ID` value as read, the content
type, and whether the item is archived.

The handles SHALL be kept **outside** the entry objects, so the entry model gains no store-specific
field.

The table SHALL be keyed by node id rather than by backlog id, because a duplicated id would otherwise
lose one item's handle and a malformed id would have no key at all — both being states the read still
renders. A backlog-id-keyed lookup MAY be derived from it, and SHALL be well-defined exactly when the
store is writer-eligible.

#### Scenario: A duplicated backlog id still yields two handles

- **WHEN** two board items carry the same well-formed `Backlog ID`
- **THEN** `duplicate-id` is reported, both entries are still rendered, and the handle table carries a
  row for each item, keyed by its own node id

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

The view SHALL render a **scope note** carrying, when each is non-empty: the unmanaged items, by count
and title, stated as not a defect; the entries that are board-archived; the metadata-block keys it
ignored; the degraded-scope state and what it withholds; and the legacy-file notice below.

The empty state SHALL name the board and how entries are added, SHALL NOT name any local file, and SHALL
be reachable **only** from a board that was successfully read and carries no entries.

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

#### Scenario: The empty board names the board rather than a file

- **WHEN** `/ptp:backlog` runs against a successfully-read board carrying both required fields and no
  entries
- **THEN** the view reports that there are no entries yet, names the board and how entries are added, and
  names no local backlog file as the store

#### Scenario: A legacy backlog file is noticed but not read

- **WHEN** `openspec/backlog.json` exists in the repository and `/ptp:backlog` runs
- **THEN** one scope-note line states that the file is legacy, unread, and not migrated; no byte of it is
  read; and the rendered backlog is exactly what the board says

### Requirement: Unreachable archived items degrade scope without manufacturing defects

When the resolved transport can enumerate board items but cannot return archived ones, that limit SHALL
NOT raise any problem code, and the read SHALL still proceed.

Under that state the view SHALL render the next id as **unavailable**, naming archived unreachability as
the cause, and no id SHALL be allocated — an unreachable archived tier being a partial id space exactly
as an incomplete page fetch is.

Under that state the **ready set SHALL be withheld**, and the reason SHALL be named in the scope note: an
incomplete set of `pending` entries can put the wrong entry at the head of the ascending-id order, which
is what a runner consumes.

This SHALL be understood as an **additional** withholding condition, standing alongside the
problem-based one rather than replacing it. The inherited rule is one-directional — a ready set is
displayed *only when* the backlog is free of fatal and structural problems — so it constrains when a
ready set MAY be shown and does not oblige showing one whenever no problem is present. A board that is
clean **and** archive-uncertain therefore withholds, with no problem code invented to justify it.

The corresponding **runner-side** condition — whether a backlog runner must refuse to consume a ready
set computed under unestablished archive coverage — SHALL be decided by the change that ships the write
path, the runner being unable to act at all while every writer refuses. Until then the view SHALL NOT be
described as withholding "exactly when a runner would refuse", because that symmetry is not established
for this state.

Every other problem SHALL still be reported, each being one that an incomplete item set can only cause to
be missed, never manufactured. The residual false negative SHALL be stated rather than hidden: an
archived entry sharing an id with a visible one raises no `duplicate-id` under degraded scope. What
bounds that false negative SHALL be the withheld allocation — its only consequence is on the id space,
and no id may be derived from a degraded read.

This state SHALL NOT be defined as making the store writer-ineligible: it raises no problem code, and
writer eligibility is defined solely over the problem vocabulary. Whether a write that requires no newly
allocated id may proceed under degraded scope SHALL be left to the change that ships the write path.

Archive reachability SHALL be established **only** from the capability preflight's record — its
`archiveReachable` fact — and SHALL NEVER be inferred from the result set, a complete fetch of a board
with no archived cards being indistinguishable from an archive-limited one.

**Only the value establishing reachability SHALL establish full scope.** The transport capability
defines that fact as exactly one of `true`, `false`, or `"unknown"` and requires consumers to treat
`false` and `"unknown"` **identically** — as *not established* — distinguishing them only so the
reported reason is honest. The read SHALL therefore degrade as above whenever the fact resolves to
anything other than `true`, and SHALL NOT treat `"unknown"` as permission to assume full scope.

Where a record publishes **no** archive-reachability fact at all, the read SHALL likewise degrade rather
than claim a scope it cannot establish. The consequence SHALL be rendered plainly rather than implied —
the view names the withheld ready set and the unavailable next id, and never presents a full-scope
reading it cannot support.

#### Scenario: A record that does not establish archive reachability degrades the read

- **WHEN** the preflight record's archive-reachability fact resolves to anything other than the value
  establishing reachability — including the not-established value — and the board is otherwise readable
- **THEN** the entries table renders, the ready set is withheld with unestablished archive coverage named
  as the reason, the next id renders as unavailable, no problem code is raised, and no archive
  reachability is inferred from how many archived items came back

#### Scenario: A record establishing reachability leaves the read at full scope

- **WHEN** the preflight record establishes that archived items are reachable and the item fetch is
  pagination-complete
- **THEN** scope is not degraded: the ready set is not withheld on that ground, and a next id may be
  allocated over the whole entry set

#### Scenario: A pagination-complete but archive-limited fetch is not unreachable

- **WHEN** every item page is retrieved and the cursor is exhausted, while archived items are not
  returned
- **THEN** the read produces a document and degrades scope rather than producing the `unreachable-store`
  outcome, that outcome being reserved for a fetch that is not pagination-complete

### Requirement: The read path installs every writer's refusal

`/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, and `/ptp:backlog-continue` SHALL each
refuse, non-silently and up front, while the board write path is unshipped, naming the unshipped write
path as the reason.

That refusal SHALL be **installed by this change**. The transport capability defines the consumer
obligations but is inert by its own contract — it modifies no `/ptp:backlog*` command file and installs
no refusal — so the first change that removes the local file store SHALL be the change that installs the
refusal, rather than assuming an existing one. Exactly **one** refusal SHALL exist per command: no second,
divergently-worded refusal SHALL be added by any later change, which SHALL amend this one instead.

The refusal SHALL be worded over the **write path alone** being unshipped. It SHALL NOT be guarded on the
read and write paths both being absent, because this change ships the read half and such a guard's
antecedent would lapse the moment it landed.

No writer SHALL fall back to a local backlog file, to any other store, or to any other recovery path,
under any verdict, any problem, or any outcome. A fallback would split one backlog across two stores.

**This refusal SHALL take precedence over every surviving clause that describes a writer reading or
writing a local backlog file.** The published writer and runner requirements — `/ptp:backlog-add`'s and
`/ptp:backlog-edit`'s command contracts in the backlog capability, and the runner capabilities' load and
write-back contracts — still describe a whole-file read-modify-write, because the change that ships the
board write path is the change that rewrites them. While every writer refuses, **none of those clauses
is reachable**: no writer runs far enough to perform the write they describe. Where such a clause and
this requirement disagree, this requirement SHALL govern, and no implementation SHALL read a surviving
file clause as permission to touch a local file.

#### Scenario: A surviving file-shaped writer clause is unreachable

- **WHEN** a published writer or runner requirement still describes a whole-file read-modify-write of a
  local backlog file, and that writer is invoked
- **THEN** the writer refuses before reaching that step, no local file is read or written, and the
  refusal governs over the surviving clause

#### Scenario: The refusal survives the read path shipping

- **WHEN** the read path has shipped and `/ptp:backlog-run` is invoked against a readable board
- **THEN** it still refuses, naming the unshipped write path — not the read path — as the reason, and it
  writes nothing anywhere

#### Scenario: A writer refuses rather than falling back

- **WHEN** `/ptp:backlog-add` is invoked against a fully-configured, readable board while the write path
  is unshipped
- **THEN** it refuses non-silently, names the unshipped write path, writes nothing to the board, and does
  not read, create, or write any local backlog file
