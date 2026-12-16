# backlog — delta for `0047_03_backlog-read-path-transport-fit`

The read half: what the resolved transport must be asked for, what it demonstrably cannot return, and
how each unreachable carrier lands in machinery that already exists.

**Scope note.** Every write is `0047_04_backlog-write-path-transport-fit`'s. In particular the
requirement *Every writer takes a pre-dispatch snapshot and binds every decision to it* — which carries
the degraded-scope writer rule — is deliberately **not** touched here.

## ADDED Requirements

### Requirement: The read requests the `Status` field explicitly and pages both board reads to exhaustion

The read SHALL dispatch onto the resolved transport's board methods in an order fixed by a data
dependency: the project, then the board's **field list**, then the board's **items**.

The read SHALL obtain the board's field list **before** it fetches any item, and SHALL **page that
field list to exhaustion** by the transport's own cursor convention. A field list is a paginated
collection with a per-page maximum, so a truncated first page that happens not to contain the required
carrier would manufacture a **false fatal** `malformed-file` against a board that carries it. Absence
SHALL be established only over a completed field enumeration.

From that completed field list, and **before any item call**, the read SHALL establish: the required
`Status` carrier's **presence**; that its type is the single-select type; whether two field names
normalize to it; its **field identifier**; and its **option names, verbatim and in board order**. Each
of the first three failures SHALL be `malformed-file` and **fatal**, exactly as already specified, and
SHALL be decided from the field list rather than from any item response.

The item read SHALL pass the **field identifier established above** as the transport's explicit
field-selection input. Where a transport returns only item titles unless field values are explicitly
requested, a read that requests none returns **no `Status` value for any item**, every entry raises
`malformed-entry` on `status`, and the ready set is withheld for a reason that is not true of the
board. Requesting the field is therefore a requirement of the read, not an optimization.

Where the transport offers both an identifier-based and a **name-based** field-selection input, the
read SHALL use the **identifier-based** one and SHALL NOT use the name-based one, for two reasons that
hold independently. Name resolution performed **inside the transport** would delegate this contract's
own field-name normalization — case-insensitive, surrounding whitespace trimmed, nothing further
inferred — to an external matcher this contract does not own. And a name-based input that returns a
**structured error** for a name it cannot resolve would turn *the board has no `Status` field* — a
fatal `malformed-file` naming the carrier and the type it must have — into a transport error, which
after the preflight is the `unreachable-store` outcome: one condition rendered two different ways
according to which input was passed.

The item read SHALL likewise **page to exhaustion** by the transport's cursor convention. A page that
cannot be obtained, and a page loop that does not run to completion, SHALL each be the
`unreachable-store` outcome, never a short document.

The read SHALL match an item's `status` on the **selected option's name** through the resolved option
table, unchanged. Any option identifier or colour the transport returns alongside that name SHALL be
read into nothing, the existing prohibition on inferring anything from an option's order, position, or
colour being unchanged. An item for which the transport returns **no value for the `Status` field**
SHALL be the genuine *no `Status` set* state — `malformed-entry` on `status` — and SHALL NOT be
conflated with a read that did not request the field, which this requirement makes unreachable.

#### Scenario: The field identifier is resolved before the items are fetched

- **WHEN** a read runs against a board carrying a `Status` single-select field
- **THEN** the field list is fetched and paged to exhaustion first, the `Status` field's identifier and
  option names are established from it, and the item fetch passes that identifier as its explicit
  field-selection input

#### Scenario: A missing required carrier is a board defect, not a transport error

- **WHEN** the board carries no field normalizing to `Status`
- **THEN** the read reports a fatal `malformed-file` naming the carrier and the type it must have,
  decided from the completed field list, and no item call is made and no `unreachable-store` outcome is
  produced

#### Scenario: A truncated field page never establishes absence

- **WHEN** the board carries more custom fields than one page returns and `Status` is not on the first
  page
- **THEN** the read continues paging and finds it, and no `malformed-file` is reported

#### Scenario: An incomplete item page loop is not a short board

- **WHEN** an item page cannot be obtained partway through the cursor loop
- **THEN** the read produces the `unreachable-store` outcome carrying the method and the transport
  error, and does not produce a document holding the items it did receive

### Requirement: An unreachable item body masks five entry slots without raising a problem code

A resolved transport that returns board items **without their body** SHALL be a **transport capability
limit and not a document defect**, on the identical standing already given to an unreachable archived
tier. It SHALL raise **no problem code**, and the read SHALL still proceed.

Under it, **all five body-carried entry slots SHALL be unavailable on every entry**: `description`,
carried by the body prose, and `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`,
carried by the body's metadata block. None of the five SHALL be defaulted to its empty value, a read
that never obtained a body supporting no claim at all about what the body holds.

This SHALL be a **second cause** of the unavailable mask and SHALL NOT be merged with the
malformed-block cause. The two differ in what they mask (five slots against four), in whether a problem
is raised (none against `malformed-entry` on `description`), in scope (every entry against one), and in
whether the user holds a repair (none against fixing the card). The mask SHALL therefore **carry its
cause**, and every consumer that renders it SHALL name the right one. An unreachable body SHALL NOT be
reported as a malformed one.

No consumer SHALL answer over a masked slot as though it were empty. Specifically: staleness, which
reads `runBaseline`, SHALL be reported as **undeterminable** and SHALL be neither flagged nor reported
as not-stale; a `changeEpics` cell SHALL render `unavailable` and never a count and never `0`; and a
recommendation whose predicate reads `changeEpics` SHALL be reported as **not computed**, naming the
unavailable input, rather than as *nothing to continue*.

This state SHALL **not** make the store writer-ineligible, raising no problem code and eligibility
refusing only past a fatal problem. What it establishes SHALL be narrower and sufficient: **a writer
that must preserve the body cannot proceed**, both the preserve-the-region-byte-for-byte obligation and
the never-destroy-the-user's-text obligation being defined over a body the read never obtained. Which
writers those are, and how they refuse, SHALL be the write path's question.

Body reachability SHALL be a property of the **resolved transport**, established from its fetched
schema, and SHALL lift without any change to this contract the moment a transport returns bodies. No
rule of this requirement SHALL be stated as a claim about GitHub Projects as such.

#### Scenario: Five slots are unavailable and nothing is defaulted

- **WHEN** the resolved transport returns items carrying no body and a read runs
- **THEN** every entry's `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`
  are covered by the unavailable mask, no problem code is raised, and none of the five is reported as
  `""`, `[]`, or `null`

#### Scenario: The two mask causes are reported differently

- **WHEN** the transport returns no bodies at all
- **THEN** the cause is reported once for the board, naming the transport, and no entry is reported as
  carrying a malformed metadata block

#### Scenario: Staleness is undeterminable rather than absent

- **WHEN** an entry's `status` is `in-progress` and `runBaseline` is covered by the unavailable mask
- **THEN** the view reports that staleness cannot be determined for that entry and names the cause, and
  it neither raises the stale flag nor reports the entry as not stale

## MODIFIED Requirements

### Requirement: The entry identifier is the board item's own node id

The entry `id` SHALL be the **board item's GraphQL node id**, an **opaque string** carrying no
ptp-defined format.

The requirement SHALL be satisfied by **the transport's item payload carrying that node id**. Where a
payload carries **no node id — or no numeric item identifier —** the read SHALL NOT substitute one, SHALL
NOT produce a partial entry, and SHALL report `unparseable-file`, **fatal**, naming the offending item by
whichever identifier it does carry. Falling back to the numeric handle would silently change what an
entry's identity *is* — the value rendered verbatim as a copy-paste target and handed to
`/ptp:backlog-edit` — which is a substitution this contract SHALL NOT make.

The **two identifiers SHALL NOT be interchangeable**. The **node id** is the entry's **identity**: the
`id`, the value rendered verbatim, and the key of the handle table. A **numeric item identifier**, where
the transport also supplies one, is the **address**: the value a transport's item-scoped methods take,
and where such a method types that input as a number an opaque node-id string is a type error rather
than a near-miss. Neither SHALL ever be reported, rendered, or stored in place of the other.

No identifier SHALL be allocated, minted, derived, or written by any ptp command. There SHALL be no
`max + 1` rule, no zero-padding, no allocation precondition, and no persisted counter, manifest, or
sentinel item. The identifier SHALL have **no writable carrier**, and no write stage, journal row, or
pre-write check SHALL apply to it.

Two identifiers SHALL NOT be able to collide and an identifier SHALL NOT be able to be malformed from
ptp's perspective, so a `duplicate-id` problem and a `malformed-entry` on `id` SHALL remain
**unreachable by construction** rather than merely unlikely. A payload that supplies no identifier at
all SHALL NOT be reached through either, being the fatal `unparseable-file` above.

Backlog identifiers SHALL NOT be added to the `ptp-change-selector` `epic:` / `story:` selector grammar,
`ptp-change-selector` SHALL NOT be modified to read the backlog, and backlog identifiers SHALL reserve no
ptp change-epic numbers.

#### Scenario: An entry is identified without any ptp-minted value

- **WHEN** the read path produces an entry from a board item
- **THEN** the entry's `id` is that item's node id verbatim, no value was allocated, and no field on the
  board was written to establish it

#### Scenario: No command allocates an identifier

- **WHEN** `/ptp:backlog-add` creates an entry
- **THEN** it allocates nothing, writes no identifier, and the created entry's `id` is the node id the
  creation returned

#### Scenario: A payload with no node id is fatal rather than substituted

- **WHEN** the transport returns an item payload carrying a numeric item identifier and no node id
- **THEN** the read reports a fatal `unparseable-file` naming that item by its numeric identifier, and
  it does not use the numeric identifier as the entry's `id`

### Requirement: A stale in-progress entry is flagged without asserting a crash

`/ptp:backlog` SHALL flag every entry whose `status` is `in-progress` and whose `runBaseline` is
non-null.

The flag SHALL be worded conditionally and SHALL NOT assert that a crash occurred: a live backlog run
sets `in-progress` and `runBaseline` in a single write **group**, `runBaseline` dispatched as a payload
write **before** the `in-progress` commit and before its work begins, so a **store** read cannot
distinguish a running epic from a crashed one, and the command performs no process inspection. The flag
SHALL therefore state that the entry is un-reconciled from a crashed run **only if no backlog run is
currently live**.

**The view SHALL additionally surface the null-baseline shape**, and SHALL surface it **distinctly**
from the flagged baseline-set shape. An entry whose `status` is `in-progress` and whose `runBaseline` is
**null** is the residual the ordered write sequence accepts — a settling write group whose baseline clear
landed and whose status commit did not — **or** a hand edit. Such an entry SHALL NOT be described as
merely stale, since **no diff is available for it**, and it SHALL NOT be left unsurfaced merely because
it fails the non-null-baseline flag predicate: it is outside the ready set, is not reachable by the
runner, and would otherwise appear nowhere in this view. The same conditional register applies — **no
sentence SHALL assert that a crash occurred** — and the recommendation SHALL name `/ptp:backlog-edit`.

**A third shape SHALL be surfaced distinctly from both: an entry whose `runBaseline` is covered by the
unavailable mask.** For such an entry the flag's predicate is not evaluable at all, so staleness SHALL
be reported as **undeterminable**, naming the cause. The view SHALL NOT raise the flag, and SHALL NOT
report the entry as not stale or as carrying a null baseline — both would assert a value the read never
obtained, which is the false negative the mask exists to prevent, reached through the flag rather than
through the cell.

The command SHALL NOT offer any affordance that performs, or triggers, reconciliation — doing so
would either make a read-only command write or make it invoke a write command. It SHALL name
`/ptp:backlog-edit` in its recommendation only, in the same way `/ptp:status` recommends a next
command without running it.

#### Scenario: An in-progress entry with a run baseline is flagged conditionally

- **WHEN** an entry has status `in-progress` and a non-null `runBaseline`
- **THEN** the view flags it and states it is un-reconciled from a crashed run only if no backlog run
  is currently live, without asserting that a crash occurred

#### Scenario: A null-baseline in-progress entry is surfaced as its own shape

- **WHEN** an entry has status `in-progress` and a **null** `runBaseline`
- **THEN** the view surfaces it distinctly from the baseline-set shape, states that no diff is available
  for it, names both a hand edit and a settling write group whose clear landed and whose commit did not
  as how it can arise, asserts no crash, and names `/ptp:backlog-edit`

#### Scenario: A masked baseline is undeterminable rather than null

- **WHEN** an entry has status `in-progress` and its `runBaseline` is covered by the unavailable mask
- **THEN** the view reports staleness as undeterminable for that entry and names the cause, and it
  neither flags the entry nor reports it as carrying a null baseline

#### Scenario: The view offers no reconciliation action

- **WHEN** the view flags a stale `in-progress` entry
- **THEN** it names `/ptp:backlog-edit` as the next command and performs no reconciliation, no status
  change, and no write of any kind
