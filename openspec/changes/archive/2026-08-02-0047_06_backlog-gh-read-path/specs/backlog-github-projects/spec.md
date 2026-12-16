# backlog-github-projects — delta for `0047_06_backlog-gh-read-path`

## MODIFIED Requirements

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

### Requirement: The read returns the document and the board handles as separate results

A read that produces a document SHALL return, alongside it, a **handle table keyed by the board item's
node id**, carrying for each entry the **content type**, whether the item is **archived**, and, on a
draft-issue item only, the **draft issue's own node id**. It SHALL NOT carry a `Backlog ID` value, that
field no longer being read, and it SHALL NOT carry a second item address.

**The board item's node id SHALL be both the entry's identity and the address the transport's item-scoped
writes take**, so no handle cell SHALL hold an address, no translation step SHALL exist, and the two
SHALL NOT be described as distinct values.

**The draft-issue node id SHALL NOT be an alternative identity.** It SHALL be carried because the
transport's title and body writes address a draft issue rather than a board item, and it SHALL be `null`
for every non-draft content type — which is the concrete shape of the content-type refusal the read path
installs, there being no route at all to a non-draft item's title or body through an item-scoped write.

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

#### Scenario: A non-draft item carries no draft-issue handle

- **WHEN** the board carries an item whose content is an issue
- **THEN** that entry's handle records the content type, records no draft-issue node id, and the read
  states that the item's title and body are unwritable through the item-scoped write

#### Scenario: The option ids and names are returned together

- **WHEN** a read maps the `Status` carrier
- **THEN** it returns the field's own node id and each option as an id-and-name pair in board order, the
  names unnormalized, and no consumer re-fetches either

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

## ADDED Requirements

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

The view SHALL additionally report, in its scope note when non-empty, the entries whose **creation stamp
could not be established** — reported as ordering **last** rather than as having no creation stamp on the
board, the two being different claims.

#### Scenario: A successful read renders the real URL

- **WHEN** `/ptp:backlog` retrieves the project and its payload carries the URL
- **THEN** the header renders that URL verbatim and composes nothing

#### Scenario: A failed retrieval renders the URL unavailable

- **WHEN** the preflight does not admit the read, so no project was retrieved
- **THEN** the header renders the URL as `unavailable`, and no URL is composed from the owner and the
  project number
