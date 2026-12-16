## ADDED Requirements

### Requirement: A GitHub Projects backlog store is registered and reached through the store seam

The system SHALL make the GitHub Projects backend reachable exactly the way `ptp-backlog`'s backend
registry defines: the registry SHALL gain a row for **each** GitHub value of `backlog.system` —
`global-github-projects` and `custom-github-projects` — and both rows SHALL resolve to the **same**
backend store skill, which is where this capability's mapping and read rules live. No `/ptp:backlog*`
command SHALL branch on a `backlog.system` value of its own; every command SHALL reach this backend
only through the once-per-invocation backend resolution and the store operations `ptp-backlog` already
owns.

The backend store skill SHALL NOT name any **other** backend — neither by skill name nor by `backlog.system`
value — per the store contract's rule that one skill SHALL NOT name another; it SHALL state the two
`backlog.system` values **it** implements, which that rule permits, and SHALL express any contrast against a
**capability declaration** (“a backend declaring `dependencyTracking: true`”) rather than against a sibling.
This restriction SHALL apply to the skill text; it SHALL NOT restrict this specification, which is not a skill.

This capability SHALL supply the `read-document` **backend primitive** only. The core operations
`load`, `allocate-id`, `ready-set`, and `commit` SHALL remain `ptp-backlog`'s and SHALL NOT be
redefined here; tool-namespace derivation and the capability preflight SHALL remain
`github-projects-mcp`'s.

The backend **store skill** SHALL carry this backend's capability declaration
**`dependencyTracking: false`**, covering both `backlog.system` values that resolve to it. The declaration
SHALL live in that skill and nowhere else: `ptp-backlog`'s registry rows SHALL carry **no** capability cell,
the registry remaining a two-column map from a resolved `backlog.system` value to a backend store skill, as
the store-interface contract requires — a capability being a property of the **backend** rather than of the
configuration that selected it.

This capability SHALL declare **no** value for the `atomic` capability, that capability describing a property
of writing and this capability shipping no write primitive. Per the store interface's omission rule an omitted
declaration means `true`, so this backend SHALL be held to `atomic: true` **vacuously** — there being no
`write-document` here for that guarantee to bind — and the omission SHALL NOT be read as claiming the
non-atomic exemption in advance. Declaring `atomic: false`, with the substitute contract the store interface
requires of a non-atomic backend, SHALL belong to the write-path capability.

#### Scenario: The declaration lives in the backend skill, not in the registry row

- **WHEN** the backend registry resolves either GitHub `backlog.system` value to this backend
- **THEN** the row carries only the value-to-skill mapping with no capability cell, the resolved store skill
  states `dependencyTracking: false` for both values, and no `atomic` value is declared by this capability

Throughout this capability, "a GitHub Projects system" SHALL mean a resolved `backlog.system` of
`global-github-projects` or `custom-github-projects`. The default `local-files` system SHALL be
unaffected by every requirement below.

Throughout this capability, `github-projects-mcp` SHALL name the **transport capability** whose requirements
the references below target, and `ptp-github-projects-mcp` SHALL name the **skill file** that carries it.
The two SHALL NOT be read as different surfaces: every normative reference here is to that one transport
contract, cited and never restated.

#### Scenario: Both GitHub system values reach the same store

- **WHEN** the resolved `backlog.system` is `global-github-projects`, and separately when it is
  `custom-github-projects`
- **THEN** each resolves through the backend registry to the same GitHub Projects store skill, and the
  two differ only in how transport derives the MCP server name

#### Scenario: A command does not branch on the backend itself

- **WHEN** `/ptp:backlog` runs under a GitHub Projects system
- **THEN** it invokes the core `load` operation and the resolved backend supplies `read-document`, with
  no backend-name test written into the command

### Requirement: A board item is a backlog entry exactly when it carries a backlog id

Under a GitHub Projects system, the system SHALL treat a GitHub Projects v2 board
item as a backlog entry **if and only if** its `Backlog ID` custom field carries a value that is non-empty
**after surrounding whitespace is trimmed**. Membership SHALL be decided **before** any other field of the
item is read.

An item carrying **no** `Backlog ID` value, **or a value that is empty after trimming**, SHALL be an
**unmanaged item**: excluded from the produced document's `epics`, excluded from id allocation, **reported**
by the read, and **not** a validation problem of any kind. The trimmed test SHALL be normative rather than
left to the implementer, because the alternative reading would make a whitespace-only field a
`malformed-entry` on `id` and so render the whole store writer-ineligible — a full writer lockout caused by
a stray space.

An item whose `Backlog ID` is **non-empty after trimming but malformed** SHALL be an entry carrying a
`malformed-entry` problem on `id`, which under `ptp-backlog`'s writer-eligibility rule leaves the store
writer-ineligible.

Draft issues, issues, and pull requests SHALL be treated uniformly, and archived board items SHALL be
ordinary entries. Carrier field names SHALL be matched case-insensitively with surrounding whitespace
trimmed, and a differently-named field SHALL be treated as a missing field rather than inferred.

Where two or more board fields normalize to the **same** carrier name, the carrier SHALL be ambiguous and the
read SHALL report `malformed-file`, classed fatal, naming every colliding field. It SHALL NOT resolve the
collision by selecting one field, since any selection rule would silently choose a value.

#### Scenario: A hand-dragged card is reported rather than treated as a defect

- **WHEN** a human drags a card onto the board and it carries no `Backlog ID` value
- **THEN** it is excluded from the entry set and from id allocation, is reported as an unmanaged item,
  and raises no validation problem

#### Scenario: Two fields normalizing to one carrier name are fatal, not disambiguated

- **WHEN** the board carries both a `Status` field and a ` Status ` field, which normalize identically
- **THEN** a `malformed-file` problem is reported, classed fatal, naming both fields, and no `status` value is
  read from either

#### Scenario: A whitespace-only backlog id is unmanaged, not a writer lockout

- **WHEN** a board item's `Backlog ID` field holds only whitespace
- **THEN** it is an unmanaged item exactly as an absent value would be, no `malformed-entry` on `id` is
  reported, and the store is **not** made writer-ineligible by it

#### Scenario: A malformed backlog id is an entry with a broken id

- **WHEN** a board item's `Backlog ID` field holds `bk-1`
- **THEN** the item is an entry, a `malformed-entry` problem is reported on its `id`, and the store is
  writer-ineligible

#### Scenario: An archived card remains an ordinary entry

- **WHEN** a board item carrying a `Backlog ID` has been archived on the board
- **THEN** it appears in the produced document's `epics`, counts toward id allocation, and is flagged as
  board-archived in the read's report

### Requirement: Ten of the thirteen entry field slots map to exactly one board carrier and three map to none

The system SHALL map the backend-agnostic entry model onto a Projects v2 board as follows: `id` to the
`Backlog ID` custom field; `title` to the item content's title; `description` to the item body preceding
the `<!-- ptp-backlog:begin -->` sentinel; `status` to the board's `Status` single-select field;
`changeEpics`, `attributionWarnings`, `runBaseline`, and `notes` to keys of the fenced JSON block between the
`<!-- ptp-backlog:begin -->` and `<!-- ptp-backlog:end -->` sentinels in that body; and `createdAt` and
`updatedAt` to the board item's own timestamps. The document's `epics` SHALL be the board's entries and its
`version` SHALL come from the board's version marker.

`dependsOn`, `dependencyEvidence`, and `dependencyRejected` SHALL map to **no carrier**: they SHALL NOT be
read from a board and SHALL NOT be written to one, per the dependency-tracking requirement below. Their
Their **slots** SHALL remain part of the thirteen-field **schema**, which is `ptp-backlog`'s and is
unamended by this capability — but SHALL NOT be **materialized** in the entries this backend produces, per
the dependency-tracking requirement below. Schema membership and materialization SHALL NOT be conflated: the
model still has thirteen fields and there is no second schema variant, while this backend supplies a value for
ten of them.

The carriers SHALL therefore be six in three groups — the two required custom fields; the item's title and
its body, whose sentinel block carries the **four** block keys named above; and the two board item timestamps
— and the block's recognized keys SHALL be exactly those four.

`description` SHALL be the body text preceding the `begin` sentinel with **trailing blank lines trimmed**,
and a body containing no sentinel SHALL be read entirely as `description` under that same trailing-blank-line
trim, with every block-carried field at its schema empty value. Only the **first** sentinel pair SHALL be treated as the block, and text
following the `end` sentinel SHALL be preserved verbatim and SHALL NOT form part of `description`.

Exactly two custom fields — `Backlog ID` and `Status` — SHALL be required to pre-exist on a board.

#### Scenario: A hand-written card with no metadata block reads cleanly

- **WHEN** a board item carries a `Backlog ID`, a `Status` value, a title, and a body of free prose with
  no sentinel
- **THEN** the entry's `description` is that prose, `changeEpics` is `[]`, `attributionWarnings` is `[]`,
  `runBaseline` is `null`, `notes` is `""`, and no validation problem is raised

#### Scenario: A metadata block supplies the list-shaped fields

- **WHEN** a board item's body carries a sentinel-delimited JSON block containing
  `{ "changeEpics": [{ "id": "0041_04", "attribution": "terminal-report" }] }`
- **THEN** the entry's `changeEpics` holds that one element and its `description` is the prose preceding the
  `begin` sentinel

### Requirement: This backend tracks no dependencies, so the core's non-tracking ready-set definition applies to it

Under a GitHub Projects system the system SHALL track **no** dependency data. `dependsOn`,
`dependencyEvidence`, and `dependencyRejected` SHALL never be read from a board and SHALL never be written to
one, so this backend SHALL hold no dependency graph, no dependency evidence, and no dependency-rejection
state. The `local-files` backend, which declares `dependencyTracking: true`, SHALL retain them; this
capability SHALL make no claim about any other backend's declaration, the store interface leaving each backend
free to declare or to omit and reading an omission as `true`.

Those three fields SHALL be **not materialized at all** in the produced document — neither read, nor
written, nor supplied with their schema empty values — exactly as the core's tolerant-read contract specifies
for a backend declaring `dependencyTracking: false`, and their absence SHALL NOT be reported as a validation
problem. They SHALL NOT be defaulted to `[]`, `{}`, and `[]` and then required to stay empty: defaulting them
would make them part of this backend's contract and give a validator something to complain about, whereas
their absence makes them a concern this backend does not have. The thirteen-field entry model itself SHALL be
unchanged — no field is removed from the schema and no second schema variant is introduced; what this
capability states is only that this backend materializes none of the three.

The distinction from a missing optional carrier SHALL be normative: a missing *optional carrier* takes its
empty value because a board might have carried one, whereas these three have no carrier on any board, so
nothing is ever absent, the never-coerce rule is not engaged, and no board state SHALL be capable of producing
a value for one of them.

A metadata block key named `dependsOn`, `dependencyEvidence`, or `dependencyRejected` SHALL be an
**unrecognized** key: retained with its complete value, reported as ignored, and playing no part in the entry
model. It SHALL NOT be read into the field of that name, and it SHALL NOT be reported as a validation problem.

The `ready-set` operation SHALL remain `ptp-backlog`'s core operation and this capability SHALL define no
readiness notion, no ready-set definition, no ordering, and no withholding rule of its own — the core
requiring that the ready set be defined once per `dependencyTracking` declaration and that **no backend supply
a definition of its own**. What this capability SHALL contribute is the **declaration** and nothing more:
because this backend declares `dependencyTracking: false`, the definition that applies to it SHALL be the
core's already-stated `dependencyTracking: false` `ready-set` definition, **cited and not restated here**. The
consequences named below SHALL be read as consequences of that core definition applying — no dependency
predicate evaluated, no topological pass performed, and no graph-based filtering — and SHALL NOT be read as
this capability restating, narrowing, or re-deriving the definition. **Withholding** the ready set under a fatal or structural problem SHALL NOT be attributed to the core
`ready-set` operation, which is a definition and an order only: it is the existing `backlog` requirement *The
view withholds the ready set exactly when a runner would refuse to act*, which this capability SHALL leave
untouched and which SHALL apply to this backend unchanged. No requirement, and no rendering, SHALL describe this backend's ready set as
dependency-filtered, and none SHALL describe the core operation as modified, relaxed, or replaced for this
backend.

Because their only inputs are those three fields, the problem codes `unknown-id`, `self-edge`, `cycle`, and
`depends-and-rejected` SHALL be **vacuous** on this backend, as the problem-code requirement below states.

#### Scenario: The core's non-tracking ready-set definition is what the board's ready set comes from

- **WHEN** a board carries `BK-0001` and `BK-0002` both with `Status` `Todo`
- **THEN** the ready set is `BK-0001` then `BK-0002`, the next entry is `BK-0001`, and no dependency
  filtering is applied to either

#### Scenario: A hand-written dependency key is preserved and ignored

- **WHEN** a board item's metadata block carries `"dependsOn": ["BK-0001"]`
- **THEN** the key and its value are retained and reported as ignored, the entry's `dependsOn` field is
  **not materialized** rather than being set from that key or defaulted to `[]`, no validation problem is
  raised, and the entry's presence in the ready set depends on its `status` alone

### Requirement: A missing optional carrier yields the schema empty value without coercion

The read SHALL be tolerant: a recognized **optional** field whose carrier is absent SHALL take the schema's
empty value (`""`, `[]`, `{}`, or `null` as the entry model defines) **in memory only**, with nothing written
back to the board to materialize a default. That defaulting SHALL apply to optional fields **only**; a
required field SHALL never receive an empty value, its absence being governed by the two clauses below and
by the membership and `status` requirements.

This requirement's subject SHALL be a recognized field that **has** a carrier on a board and whose carrier is
**absent** on a given board. The three dependency fields have **no carrier at all** (as the mapping requirement
above states), so they fall outside that subject by construction and this requirement SHALL NOT be read as
reaching them. That SHALL NOT be read as a **scoping clause disapplying** the core's empty-value materialization
rule: the core already scopes that rule for a `dependencyTracking: false` backend, exactly three of its own
requirements carry such a clause, and a fourth acquiring one would be a change to the core contract rather than
an application of it. Whether the three fields are materialized SHALL therefore be stated **only** by the
dependency-tracking requirement above, which cites the core's scope; this requirement establishes nothing about
them.

A missing **required** carrier field on the board — `Backlog ID` or `Status` — SHALL be reported as
`malformed-file` and SHALL be fatal, because no item on that board can yield a required field. A required
carrier present with the **wrong field type** SHALL be treated identically: `Backlog ID` SHALL be a TEXT field
and `Status` a SINGLE_SELECT field, and either being of another type SHALL be `malformed-file` and fatal,
since a value SHALL NOT be inferred out of a differently-typed carrier.

A present value of the wrong type SHALL be reported as `malformed-entry` and SHALL NOT be coerced to a
valid value.

#### Scenario: A board without the Status field is fatal rather than defaulted

- **WHEN** the resolved board has no `Status` single-select field
- **THEN** a `malformed-file` problem is reported, it is classed fatal, and no entry, ready set, or id
  allocation is computed

#### Scenario: A required carrier of the wrong type is fatal, not coerced

- **WHEN** the board carries a field named `Backlog ID` that is a NUMBER field rather than a TEXT field
- **THEN** a `malformed-file` problem is reported and classed fatal, and no id value is inferred from it

#### Scenario: An absent optional carrier is not a defect

- **WHEN** no item on the board carries a metadata block
- **THEN** every block-carried field of every entry reads as its empty value, no problem is reported, and
  nothing is written to the board

### Requirement: The five status values map to Status option names through a fixed table

The system SHALL map the board's selected `Status` option name to an entry `status` case-insensitively,
whitespace-trimmed, through this table and no other: `pending` from `pending` or `Todo`; `in-progress`
from `in-progress` or `In Progress`; `done` from `done` or `Done`; `blocked` from `blocked` or `Blocked`;
`cancelled` from `cancelled`, `Cancelled`, or `Canceled`.

An option name outside that table SHALL be reported as `malformed-entry` on `status` and SHALL NOT be
coerced to a nearby value. An item with **no** `Status` value set SHALL likewise be reported as
`malformed-entry` on `status`, because `status` is required on read and SHALL never be invented.

A board whose `Status` field exists but lacks an option for some enum value SHALL NOT be a read defect,
since no item can carry an option that does not exist.

#### Scenario: An unrecognized column is reported rather than guessed

- **WHEN** a board item's `Status` is set to `Needs review`
- **THEN** a `malformed-entry` problem is reported on `status`, no status is inferred, and — the problem
  being structural — the ready set is withheld

#### Scenario: An unset status is never defaulted to pending

- **WHEN** a board item carrying a `Backlog ID` has no `Status` value selected
- **THEN** a `malformed-entry` problem is reported on `status` and the entry is not placed in the ready
  set by an invented value

### Requirement: The version gate reads a board marker and defaults an absent marker to v1

The system SHALL detect a version **marker candidate** as any line matching `^\s*ptp-backlog-version:` — the
key present, whatever follows — and SHALL then parse the **value** as whatever follows the colon,
whitespace-trimmed. Candidate detection and value parsing SHALL be separate steps, so a candidate carrying an
**empty** value SHALL be a present-but-invalid marker and SHALL NOT be read as absent.

The **first candidate in the project's `shortDescription`** SHALL win, and its `readme` SHALL be consulted
**only** when `shortDescription` carries no candidate at all — so a malformed candidate SHALL be refused
rather than silently superseded by a well-formed marker elsewhere. Within whichever string is consulted the
first candidate SHALL win.

A marker holding an integer greater than the supported version SHALL be refused in **both** the read and the
write direction as `unsupported-version`, naming the found and supported versions. A marker that is present
but non-integer, **empty**, or less than 1 SHALL be refused as `malformed-file`.

A board carrying **no candidate in either string** SHALL be read as version `1`, synthesized in memory, and
the read SHALL render the version as assumed rather than as found. This SHALL be documented as a deliberate divergence from the file
backend, whose absent `version` key is `malformed-file`.

#### Scenario: A board from a newer ptp is refused in both directions

- **WHEN** the project's description carries `ptp-backlog-version: 2`
- **THEN** an `unsupported-version` problem is reported, it is classed fatal, and neither a read result
  nor any write proceeds

#### Scenario: An unmarked board is viewable

- **WHEN** neither the project's `shortDescription` nor its `readme` carries a version marker candidate
- **THEN** the document's `version` is `1`, no problem is reported, and the read's header states that the
  version was assumed because the board carries no marker

#### Scenario: A marker with no value is invalid rather than absent

- **WHEN** the project's `shortDescription` carries the line `ptp-backlog-version:` with no value after it
- **THEN** a `malformed-file` problem is reported and classed fatal, and the version is **not** read as the
  assumed `1`

#### Scenario: A malformed candidate is not superseded by a valid marker elsewhere

- **WHEN** the `shortDescription` carries `ptp-backlog-version: abc` and the `readme` carries
  `ptp-backlog-version: 1`
- **THEN** the `shortDescription` candidate governs, a `malformed-file` problem is reported, and the `readme`
  is not consulted

### Requirement: Entry timestamps come from the board's own stamps and the core bump rule stays in force

The system SHALL populate `createdAt` and `updatedAt` from the board item's own timestamps, normalized to
an ISO-8601 UTC instant. A timestamp that cannot be so normalized SHALL be reported as `malformed-entry`
on that field and SHALL NOT be coerced. A timestamp the transport does not supply SHALL read as `null`,
which SHALL NOT be a defect.

Keys named `createdAt` or `updatedAt` appearing inside the metadata block SHALL NOT be recognized
carriers: they SHALL be retained as unrecognized keys with their **complete value**, SHALL play no part in
the entry model, and SHALL be reported as ignored. That retention SHALL be of the **data, not the lexical
form** — the block is reserialized canonically, so byte-identical form SHALL NOT be promised for any
well-formed block key; byte-for-byte preservation SHALL apply only to a **malformed** body region, which is
never reserialized.

`ptp-backlog`'s core obligation that `commit` bumps `updatedAt` only on entries an operation actually
changed SHALL remain in force and SHALL NOT be treated as waived, amended, or diverged from by this
backend. Core `commit` SHALL still perform that in-memory bump unchanged.

**The carrier fact this capability establishes**, and the only thing about `updatedAt` it establishes:
`updatedAt`'s carrier on this backend is the board item's **own** stamp, which GitHub Projects v2 maintains and
for which it accepts **no** value — there is no setter — so the value read back after any write SHALL be the
board's own stamp rather than a value ptp supplied. Consequently no consumer SHALL treat a post-`commit`
in-memory `updatedAt` as the persisted value on this backend.

**What a write path then does with the bumped value is NOT specified here.** This capability ships no
`write-document`, so it SHALL state no obligation on one: the disposition of the in-memory bump belongs to the
**write-path capability**, and this requirement SHALL NOT be read as imposing, permitting, or pre-approving a
discard. The reason for that restraint is stated rather than left implicit: the store contract requires
`write-document` to persist a **complete** in-memory document, never partially, and says **nothing** about a
field whose carrier the store itself owns, so a normative discard stated here would create a present conflict
with a clause this capability has no standing to amend. What this capability SHALL do instead is **file** the
gap: the store contract needs one clause saying that a field whose carrier the store maintains, and for which
the store accepts no value, is persisted **by the store** rather than by the writer, so a writer that does not
send it has not written partially. That clause SHALL be **not blocking for this capability**, which can never
perform a write, and SHALL be a **prerequisite of the write-path capability**, which both performs the write
and owes the conformance statement.

Until that clause lands, no requirement of this capability SHALL describe a write of `updatedAt` as
conforming to, or as exempt from, the complete-document guarantee.

`updatedAt` SHALL be the **only** store-maintained carrier in this mapping that is also bumped (`createdAt`
is store-maintained but never bumped), so this is the one field for which the distinction has to be drawn.

Timestamp movement caused by a human editing a card in the GitHub UI SHALL be reported as such and SHALL NOT
be characterized as a ptp operation, a divergence, or a defect.

#### Scenario: The board's own stamp is what a read returns

- **WHEN** an entry's `updatedAt` is read from the board after any change to that item
- **THEN** the value is the board item's own stamp rather than a value ptp supplied, the core bump rule is
  neither amended nor reported as violated, and this capability states no obligation about what a write path
  does with a bumped in-memory value

No ordering rule, and neither the ready set nor the problem-emission order, SHALL read a timestamp.

#### Scenario: A UI edit does not change what the view computes

- **WHEN** a user edits a card's title in the GitHub UI, moving the board's `updatedAt`
- **THEN** the rendered `updatedAt` changes while the ready set, its order, and the problem list are
  unaffected

#### Scenario: A hand-written timestamp in the block is ignored rather than fatal

- **WHEN** a metadata block carries a `createdAt` key
- **THEN** the entry's `createdAt` still comes from the board item, the block key is preserved, the read
  reports that it was ignored, and no validation problem is raised

### Requirement: Backlog id allocation over a board uses no persisted counter and requires a complete fetch

The `allocate-id` operation SHALL remain `ptp-backlog`'s core operation, unamended: this capability SHALL
NOT restate its formula, its zero-padding, its every-status-counted rule, or its no-persisted-counter
posture. What this capability SHALL supply is the board-shaped input that operation runs over, and its
preconditions.

The entries `allocate-id` sees SHALL be every board item carrying a non-empty `Backlog ID` — board-archived
entries **included** — and SHALL exclude unmanaged items, which carry no id. There SHALL be **no manifest
and no sentinel item** on the board, and the next id SHALL NOT be derived from the board's item count.

Allocation SHALL require a **complete** item fetch — every page retrieved and the cursor exhausted — and
SHALL NOT be performed over an incomplete fetch or over a store carrying a `malformed-entry` on an `id` or
a `duplicate-id` problem.

Id reuse following a hand-deletion of the highest-numbered card SHALL be an accepted limitation, mitigated
by terminal and archived entries continuing to count.

#### Scenario: Terminal and archived entries still reserve their numbers

- **WHEN** the board's highest-numbered entry is `BK-0009` with status `cancelled` and archived
- **THEN** the next allocated id is `BK-0010`

#### Scenario: An incomplete fetch allocates nothing

- **WHEN** a page of the project's items fails to load
- **THEN** the `unreachable-store` outcome is returned, it is treated as fatal-equivalent, and no id is
  allocated

### Requirement: Board-shaped defects are reported through the existing nine problem codes

The system SHALL classify every board-shaped defect using `ptp-backlog`'s existing nine problem codes and
SHALL introduce **no additional code**. The nine SHALL fall into three groups summing to nine: **two**
backend-invariant and reachable, **four** vacuous on this backend, and **three** carrying board-shaped
conditions.

`duplicate-id` SHALL remain a pure function of the produced document and SHALL be unchanged by the backend;
`unsupported-version` SHALL differ only in where the version came from.

`unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` SHALL be **vacuous** on this backend: each is
derived solely from the three dependency fields — `dependsOn`, `dependencyRejected`, and
`dependencyEvidence`, whose **keys** the core's `unknown-id` condition also reads — none of which this backend
materializes, so **no board
state SHALL be capable of raising one of them**. They SHALL NOT be removed from the vocabulary, renamed, or
reclassified, and a consumer SHALL continue to handle all nine identically; this capability SHALL supply **no**
board-shaped condition for any of them. Their absence from a board's problem list SHALL NOT be presented as
evidence that a dependency graph was checked and found clean. In particular, this capability SHALL define **no**
condition for a malformed dependency edge, a missing or malformed dependency-evidence entry, or a rejection
recorded against a live edge, no such carrier existing here.

`unparseable-file` SHALL additionally cover a board that **was obtained** and whose content could not be
turned into the core's in-memory shape. It SHALL NOT be used for a failure to **reach** the board: because
`ptp-backlog` reserves its three fatal codes for a stored document that was obtained and then found
unusable, and requires a backend that can fail to reach its store to define a distinct outcome instead,
this capability SHALL define that outcome rather than misreport such a failure under a fatal code.

The system SHALL define an **`unreachable-store` `read-document` outcome**, returned in place of a document
when — and only once the capability preflight has admitted the read — the board could not be obtained as a
document: a failed tool call, a project that does not exist or is not visible, an authentication or
authorization failure, **or a paged fetch that did not complete**. That outcome SHALL carry the tool name
and the transport error in place of a parser message and line, SHALL be **distinct from "no backlog exists
yet"**, and SHALL NOT be a member of the nine problem codes — so no tenth **code** is introduced. It SHALL
be treated as fatal-**equivalent**: no entries, no ready set, no id allocation, and the view's shorter fatal
rendering, with the outcome named in the validation section in place of a problem row.

A **failed preflight** — an unresolved namespace, or a namespace exposing none or only part of the required
Projects read tools — SHALL NOT be reported as a problem code **or as this outcome**: it SHALL terminate through
`github-projects-mcp`'s non-silent STOP, which owns that message shape. Only a preflight verdict that
admits reading SHALL reach this capability's read at all. A `read-only` verdict SHALL admit reading, that
contract stopping writers only where the read tier fully resolved.

Because registering this backend makes `/ptp:backlog` an operation that **reaches the store**, the reader
SHALL no longer be covered by that contract's exemption from the full STOP message — an exemption that
contract conditions on the reader performing no store read while no backend is registered. Under a verdict
that stops reads, `/ptp:backlog` SHALL therefore render the **full STOP message**. That obligation SHALL be
**additive**: the header verdict line is required by that contract's separate and still-unconditional
surfacing requirement — the verdict appearing in the header of whatever the reader renders — so the STOP
message SHALL accompany that line and SHALL NOT replace it. The three failure **exits** SHALL remain distinct
and SHALL NOT be conflated, across **two** rendering shapes: a failed
preflight renders that STOP message; a post-preflight failure to obtain the board renders the shorter fatal
output naming the `unreachable-store` outcome; and an obtained-but-uninterpretable board renders the **same**
shorter fatal output, naming an `unparseable-file` problem row instead. The latter two SHALL be distinguished
by what the validation section names rather than by rendering shape, and no requirement SHALL be read as
demanding three distinct shapes.

#### Scenario: A failed preflight and a post-preflight failure render differently

- **WHEN** the preflight returns a verdict that stops reads, and separately when the preflight admits the read
  and the board then cannot be obtained
- **THEN** the first renders the transport contract's full STOP message — alongside, not instead of, the
  header verdict line — with no problem code and no outcome of
  this capability's, the second renders the shorter fatal output naming the `unreachable-store` outcome, and
  neither renders an entries view or states that the backlog has no entries

#### Scenario: A failure to reach the board is an outcome, not a fatal code

- **WHEN** the preflight admits the read and the resolved tool call then fails outright
- **THEN** `read-document` returns the `unreachable-store` outcome naming the tool and the transport error,
  no `unparseable-file`, `malformed-file`, or `unsupported-version` problem is reported for it, and the
  outcome is distinguishable from "no backlog exists yet"

`malformed-file` SHALL additionally cover a missing **required** carrier field, a `Status` field that is
not a single-select, and a present-but-invalid version marker.

`malformed-entry` SHALL additionally cover a present-but-malformed `Backlog ID`, an unset or out-of-table
`Status`, a metadata block that is not valid JSON, and a board timestamp that will not normalize.

#### Scenario: A missing required custom field is fatal and a missing optional one is not

- **WHEN** the board lacks the `Backlog ID` field
- **THEN** a `malformed-file` problem is reported and classed fatal
- **AND WHEN** the board merely lacks any optional carrier
- **THEN** no problem is reported and the affected fields read as their empty values

#### Scenario: No tenth problem code is introduced

- **WHEN** any board-shaped defect is reported
- **THEN** its code is one of `unparseable-file`, `unsupported-version`, `malformed-file`,
  `duplicate-id`, `malformed-entry`, `unknown-id`, `self-edge`, `cycle`, or `depends-and-rejected`

#### Scenario: The dependency-derived codes cannot be raised by any board

- **WHEN** any board is read under a GitHub Projects system, whatever its items' bodies contain
- **THEN** no `unknown-id`, `self-edge`, `cycle`, or `depends-and-rejected` problem is reported, their inputs
  being carried nowhere, and the empty result is not presented as a dependency graph having been validated

### Requirement: An unreadable board is a fatal-equivalent failure and never an empty backlog

The system SHALL report an unreadable or incompletely-fetched board through the `unreachable-store` outcome,
treated as fatal-equivalent, and SHALL NOT render, report, or otherwise present it as a backlog containing
no entries. Because that outcome is defined as **distinct from "no backlog exists yet"**, the two SHALL NOT
be representable as the same value at the interface. An
unparseable metadata block on a single item SHALL NOT be fatal: it SHALL be a structural `malformed-entry`
so every other entry still renders, and the affected block-carried fields SHALL be reported as
**unavailable** rather than as their empty values. The ground for that SHALL be stated as the absence it
would assert, not as a ready-set effect: an empty `attributionWarnings` asserts that the entry holds no
undispositioned warning and an empty `changeEpics` asserts that it links to no change epic, neither of which a
card whose block failed to parse supports. A broken block SHALL NOT be capable of widening the ready set on
this backend, the ready set reading `status` alone.

#### Scenario: An expired token does not look like an empty backlog

- **WHEN** the resolved tool call fails with an authorization error
- **THEN** the `unreachable-store` outcome is returned with the tool and error named, it is treated as
  fatal-equivalent, and the output never states that the backlog has no entries

#### Scenario: One malformed card does not blank the view

- **WHEN** exactly one board item's metadata block is not valid JSON
- **THEN** a structural `malformed-entry` problem names that entry, every other entry still renders, that
  entry's block-carried fields render as unavailable rather than empty, and the ready set is withheld

### Requirement: The problem-emission order stays total over a store with no array index

The problem list SHALL be emitted in `ptp-backlog`'s specified order, with one substitution: where that
contract falls back to ascending entry **index** for an unusable id, this backend SHALL fall back to the
**board item's node id**, ordered ascending by Unicode code point of its canonical JSON serialization.
Every other component of the sort key SHALL be unchanged, so a given fetched board state SHALL yield a
byte-identical problem list.

The purity guarantee SHALL be stated over the **produced document**: the read SHALL NOT be presented as
transactional, and two reads of a changing board MAY legitimately differ.

#### Scenario: Two entries with unusable ids order deterministically

- **WHEN** two board items each carry a malformed `Backlog ID`
- **THEN** their `malformed-entry` problems are ordered by their board item node ids, and re-running the
  read over the same board state produces the same list in the same order

### Requirement: Unknown fields survive in both board scopes

An unrecognized key inside the metadata block SHALL be retained with its name and its complete nested
value — at the block's top level **and** inside a `changeEpics` element — and its internal ordering SHALL
NOT be re-sorted. Board custom fields the mapping does not recognize SHALL never be read into the entry model,
written, or removed.

The block's **recognized** keys SHALL be exactly `changeEpics`, `attributionWarnings`, `runBaseline`, and
`notes`. A key named `dependsOn`, `dependencyEvidence`, or `dependencyRejected` SHALL therefore be
**unrecognized** and SHALL be governed by the preceding paragraph and by the dependency-tracking requirement,
so it SHALL serialize in the unrecognized group at its lexicographic position rather than in the schema
position it occupies on the `local-files` backend.

The block's canonical serialization SHALL be the four block-carried recognized keys in the entry model's
canonical order followed by unrecognized keys ascending lexicographically by key name, two-space indent,
LF line endings; the block SHALL be written only when a block-carried field is non-empty, an
unrecognized key is present, **or the sentinel region carries preserved text bound to it** — in-region prose
around the fence, or text following the `end` sentinel. That third condition SHALL be normative: such text is
anchored by the sentinel pair and by nothing else, so omitting the pair over an otherwise-empty block would
either fold that text into `description` on the next read or discard it, and both are forbidden. This
serialization is defined by this capability and performed by the write
path.

#### Scenario: An empty block with a trailing note keeps its sentinels

- **WHEN** an item's body carries a sentinel region whose fence holds `{}` and a note following the `end`
  sentinel
- **THEN** the write path still emits the sentinel pair, the note keeps its position after the `end` sentinel,
  and a subsequent read reports the same `description` as before rather than absorbing the note into it

That same two-part order SHALL apply at the **second** preservation scope, so the serialization is complete for
the scope the preservation rule above singles out: within each **`changeEpics` element** the element's
recognized keys SHALL come first in the entry model's order for that object — `id`, then `attribution` — and
its unrecognized keys SHALL follow ascending lexicographically by key name, under the same indent and line
ending. `changeEpics` elements SHALL keep their **array order as read**, array position being data. The rule
that a value is emitted exactly as read and never re-sorted SHALL govern an **unrecognized** value only and
SHALL NOT be read as governing a recognized `changeEpics` object.

#### Scenario: An unknown key on a changeEpics element has a defined position

- **WHEN** a `changeEpics` element carries `id`, `attribution`, and an unrecognized key
- **THEN** the canonical serialization emits `id`, then `attribution`, then the unrecognized key, the element
  keeps its position in the array, and the unrecognized key's own nested value is emitted exactly as read

#### Scenario: A future ptp's key is preserved through a read

- **WHEN** a metadata block carries a key this version does not recognize
- **THEN** the key and its complete value are retained in the produced document, are reported as
  unrecognized rather than as a problem, and remain available for the write path to re-emit

#### Scenario: A team's own board field is untouched

- **WHEN** the board carries a `Priority` custom field
- **THEN** it is neither read into the entry model nor modified nor removed by any read operation

### Requirement: `read-document` returns a backend-agnostic document plus a separate handle table

This backend's `read-document` primitive SHALL return the backend-agnostic document `{ version, epics }`,
in the core's in-memory shape, with `epics` sorted **ascending numeric id**. Board or column order, item position, and any `Iteration` or priority field
SHALL NOT influence that order, the ready set, or its ordering. `read-document` SHALL create nothing.

Over the **ten mapped** field slots the produced entries SHALL be identical to what the `local-files`
backend produces, empty values and canonical key order included. The **three dependency slots SHALL NOT be
materialized**, per the requirement above and the core's tolerant-read scope for a `dependencyTracking: false`
backend; that SHALL NOT be read as this capability diverging from the core shape, it being the shape the core
specifies under the declaration. No core computation SHALL be left without an input on that account: the four
id-graph codes are unreachable under the declaration, dependency detection is never invoked, and `ready-set`
is redefined to the `pending` entries in ascending `BK-NNNN` order, so no core reader of the three fields
remains.

That order SHALL be **total** over every entry the read produces. `ptp-backlog`'s existing rule SHALL govern
malformed ids — ordered after every well-formed id, ascending by Unicode code point of the canonical JSON
serialization — and SHALL NOT be restated here. This capability SHALL supply only the tie-break the core
cannot have, a file being unable to hold two entries at one id: two entries sharing an id SHALL be ordered
between themselves by their **board item node ids**, the same total key the problem-emission order uses.

Alongside the document, `read-document` SHALL return board handles — the item id, the raw `Backlog ID` value
as read, the content type, and whether the item is archived — in a table **outside** the entry objects, so no
board-specific field is injected into the entry model. The handle table SHALL be carried as part of the
data captured for preservation, not as an entry field.

The handle table SHALL be keyed by the **board item's node id** and SHALL carry exactly one row per entry.
It SHALL NOT be keyed by backlog id, because a `duplicate-id` store is a supported structural read whose
second entry such a table could not represent, and an entry whose `Backlog ID` is malformed has no
well-formed backlog id yet still requires its node id for problem ordering. Any backlog-id-to-handle lookup
SHALL be a **derived** view of that table, well-defined only when the store is writer-eligible — carrying
neither a `duplicate-id` problem nor a `malformed-entry` on an `id`.

The core validator invoked by `load` and the `ready-set` operation SHALL run **unchanged** over the produced
document, the existing ready-set **withholding** requirement SHALL apply to it unchanged, and this capability
SHALL introduce no readiness notion, no withholding rule, and no validator of its own.

`read-document` SHALL retain everything the write path must re-emit: unrecognized block keys, malformed
values verbatim, body text following the `end` sentinel, and the handle table.

#### Scenario: The ready set is unchanged by the backend given the same inputs

- **WHEN** a Projects-backed board holds the same logical entries as an equivalent backlog file that carries
  **no** dependency data
- **THEN** the computed ready set and its order are identical, and no board column, iteration, or
  position affects them — the two differing only where the file backlog carries edges, which this backend
  does not carry at all

#### Scenario: The entry model carries no board-specific field

- **WHEN** the read produces its document
- **THEN** each entry object carries only the **ten** recognized fields this backend materializes — the three
  dependency fields being absent rather than defaulted — plus any unrecognized block keys,
  and the board item id is available only through the separate handle table

#### Scenario: Two entries sharing a backlog id each keep their own handle

- **WHEN** two board items carry the same valid `Backlog ID` and the read reports `duplicate-id`
- **THEN** the handle table holds a row for each of the two items, keyed by their distinct board node ids
  and each carrying that shared raw `Backlog ID`, the two entries are ordered between themselves by those
  node ids so `epics` stays totally ordered, and no backlog-id-to-handle lookup is offered while the store is
  writer-ineligible

### Requirement: `/ptp:backlog` renders a Projects-backed backlog and creates nothing on the board

Under a GitHub Projects system, `/ptp:backlog` SHALL render its existing view over
the board: the header SHALL name the board (owner, project number, project title, and URL) as the store's
identity and SHALL render the version per the version-gate requirement above, while retaining the
preflight verdict line `github-projects-mcp` already places there; a board holding no entries
SHALL read as having no entries yet, naming the board and SHALL NOT name `openspec/backlog.json`. The
`backlog` capability's header requirement is modified below to make store identity backend-dependent, since
an added requirement cannot override an existing unconditional one.

The view SHALL add a scope note reporting unmanaged items **by count and by title**, board-archived entries,
ignored block keys — timestamp keys and any dependency keys found in a block — the fact that **this backend
does not track dependencies**, and — when the resolved namespace cannot return archived items — the degraded
scope described in the requirement below. Naming the unmanaged items rather than only counting them SHALL be
normative, since a count alone does not let a user tell which card the read declined to treat as an entry.

The entries table's `dependsOn` cell and its unsatisfied-blockers cell SHALL still be rendered, the `backlog`
capability's clause requiring them being untouched, but under this backend they SHALL read as **not tracked on
this backend** rather than as an empty dependency list, because an empty cell asserts that the entry has no
dependencies and this backend cannot support that claim — and the field is not materialized here, so there is
no empty value to render. That SHALL be a presentation of the same cells, and SHALL clear two boundaries. It
SHALL NOT be read as widening the one `backlog` requirement modified below: that requirement names which cells
the table carries and says nothing about how an untracked field is displayed. And it SHALL NOT be read as
adding to the core's closed enumeration of `dependencyTracking: false` consequences: **that** the fields are
untracked is enumerated there and cited here, whereas **how** an untracked cell is displayed in this view is a
rendering rule of the view this capability wires. The ready-set section SHALL
render normally over the set the core operation returns, and SHALL NOT describe it as dependency-filtered.

Everything else about the view SHALL be unchanged: its output sections and its shorter rendering under a
fatal problem, its attention section distinguishing all three `attribution` values, its ready-set
suppression rule, its starvation classification, its conditionally-worded stale-`in-progress` flag, and
its exemption from the branch guard, from `ptp-run-at-model`, and from any argument or reconciliation
affordance.

The view SHALL create nothing on the board — no project, no missing custom field, no item, and no version
marker — and a missing required field SHALL be reported rather than created.

#### Scenario: A missing required field is reported, not created

- **WHEN** the view runs against a board with no `Backlog ID` field
- **THEN** it reports a fatal `malformed-file` problem, renders the shorter fatal output, and creates no
  field, item, or project

#### Scenario: The empty board does not name the backlog file

- **WHEN** the view runs against a Projects-backed board holding no entries
- **THEN** it reports that the board holds no entries yet, names the board, and does not name
  `openspec/backlog.json`

### Requirement: Registering the read backend does not weaken any writer's refusal

Registering this backend SHALL NOT enable any write. `/ptp:backlog-add`, `/ptp:backlog-edit`,
`/ptp:backlog-run`, and `/ptp:backlog-continue` SHALL continue to refuse under a GitHub Projects system
while the write path is unshipped, stating the reason and naming the write path as not yet shipped.

That obligation SHALL be **this capability's own**, not a restatement of another's. `github-projects-mcp`
installs the up-front refusal and SHALL remain the owner of its **placement and message shape**, cited here
and never duplicated — but its requirement is guarded on the GitHub **read and write** paths both being
absent, and this capability ships the read path. So the guard SHALL NOT be relied on to keep the writers
refusing: the refusal obligation above SHALL hold on the write path's absence alone, whatever that guard's
antecedent. This capability SHALL NOT assert that the installed refusal names the write path alone — while
that transport contract's wording still names the GitHub read **and** write paths as unimplemented, the
refusal SHALL be read as satisfying this requirement, the discrepancy being that contract's wording to
narrow rather than a missing refusal. This capability SHALL NOT install a
second refusal, and SHALL supply **no** `write-document` primitive. Under `ptp-backlog`'s read-only-backend
clause — cited, not restated — a `commit` against a backend supplying no `write-document` SHALL therefore
refuse **non-silently**, naming this backend and the unshipped primitive, and SHALL NOT fall back to another
store, so no write can reach a board even if a writer's own refusal were bypassed.

No such command SHALL fall back to `openspec/backlog.json`, create it, or write to it, because a fallback
would split one backlog across two stores.

#### Scenario: An add against a Projects-backed backlog refuses rather than writing a file

- **WHEN** `/ptp:backlog-add` runs in a repository whose resolved backlog system is
  `global-github-projects`
- **THEN** it refuses with a stated reason that names the write path among the unshipped GitHub paths — the
  installed wording naming the read path alongside it SHALL NOT be read as failing this scenario — writes
  nothing to the board, and neither creates nor modifies `openspec/backlog.json`

#### Scenario: The writers keep refusing once the read path ships

- **WHEN** the read path is shipped and registered, so the transport contract's guard on both GitHub paths
  being absent no longer holds, and `/ptp:backlog-edit` runs under a GitHub Projects system
- **THEN** it still refuses on the write path's absence alone, the refusal is not treated as missing merely
  because its wording still names the read path as unimplemented, and no second refusal is installed to
  correct that wording

#### Scenario: A read-capable registration supplies no write primitive

- **WHEN** the backend registry resolves a GitHub Projects system to this store
- **THEN** `read-document` is available and `write-document` is absent, so a `commit` refuses non-silently
  naming this backend and the unshipped primitive, falls back to no other store, and cannot reach the board
  even if a writer's own refusal were bypassed

### Requirement: A body that announces a metadata block and fails to deliver one is a defect

The system SHALL resolve every malformed sentinel boundary explicitly rather than by fallthrough. A body
carrying no `begin` sentinel SHALL read entirely as `description` with every block-carried field at its
empty value, and a stray `end` sentinel with no preceding `begin` SHALL likewise be ordinary prose raising
no problem, since neither announces metadata.

Within a well-formed sentinel region, **exactly one** fenced code block SHALL be accepted, its language tag
SHALL be `json` or empty, and prose surrounding that fence inside the region SHALL be permitted, SHALL NOT form
part of `description`, and SHALL be preserved verbatim for the write path.

A `begin` sentinel with **no matching `end`**, a sentinel region containing **no fenced code block** or whose
only fence carries any other language tag, a region containing **two or more** fenced code blocks, a
fence whose contents are **not valid JSON**, a fence holding valid JSON that is **not an object**, and a fence
holding a JSON object carrying a **duplicate member name** — at its top level or inside a `changeEpics`
element — SHALL
each be reported as a `malformed-entry` problem on `description`. A multi-fence region SHALL NOT be resolved by
parsing the first fence, since re-emitting one fence would silently delete the others. A duplicate member name
SHALL NOT be resolved by selecting a member — neither the last nor the first — because a duplicate member is
**valid** JSON and so is reached by neither the invalid-JSON nor the not-an-object case, because selecting one
silently discards the other's data, and because the canonical key order cannot represent two members of one
name. In each of those cases `description` SHALL
be the text preceding the `begin` sentinel, the block-carried fields SHALL be reported as **unavailable**
rather than taking their empty values, and the offending region SHALL be preserved byte-for-byte for the
write path. One broken body SHALL raise exactly one problem rather than one per block-carried field.

#### Scenario: An unterminated block is reported rather than swallowed as prose

- **WHEN** a board item's body carries a `begin` sentinel with no matching `end` sentinel
- **THEN** a `malformed-entry` problem is reported on `description`, `description` is the text before the
  sentinel, the block-carried fields are unavailable rather than empty, and everything from the sentinel
  onward is preserved verbatim

#### Scenario: A JSON array in the fence does not read as no metadata

- **WHEN** the fenced block between the sentinels holds `[1, 2]`
- **THEN** a `malformed-entry` problem is reported on `description` and `changeEpics` is unavailable rather
  than `[]`

#### Scenario: A duplicate member name is a defect rather than a silent selection

- **WHEN** the fenced block between the sentinels holds an object carrying `notes` twice with different
  values
- **THEN** a `malformed-entry` problem is reported on `description`, neither occurrence is selected, the
  block-carried fields are unavailable rather than taking either value, and the region is preserved
  byte-for-byte

#### Scenario: A stray end sentinel is harmless prose

- **WHEN** a body contains an `end` sentinel and no `begin` sentinel
- **THEN** the whole body including that line is `description`, every block-carried field takes its empty
  value, and no problem is reported

### Requirement: The backend reports structural findings and an unavailable state through named channels

`read-document` SHALL return, alongside the produced document and the data captured for preservation, a
list of **backend-discovered problems** drawn from `ptp-backlog`'s nine codes — the three fatal codes plus
`malformed-entry` for an unparseable metadata block — and the core SHALL merge them into its own problem
list, ordering the merged list by the core's sort key. Every naming, classification, and ordering rule SHALL
remain the core's; the backend SHALL only report.

That channel SHALL be **additive**, and SHALL NOT be read as absorbing the result that carries a fatal problem
with **no** document. A fatal finding that *precludes* a document — `unparseable-file` over a board that was
obtained but could not be turned into the core's in-memory shape, or a `malformed-file` leaving no entry able
to carry a required field — has no document to ride alongside, so a document-less fatal result SHALL remain
available and SHALL be propagated to the caller rather than being representable only as problems attached to a
document that does not exist.

The **unavailable** field state SHALL arise only as a consequence of a backend-reported `malformed-entry` on
an entry's `description`, and SHALL be carried as a **mask naming the affected entries and fields** rather
than as a substituted value in the entry model — so the produced document stays identical, over the field
slots this backend materializes, to what the `local-files` backend produces, and the unchanged-core-validator
guarantee holds.

A masked field SHALL be **rendered** as unavailable rather than as its schema empty value — in the entries
table and in the attention section alike — and SHALL NOT be defaulted to that empty value, a defaulted `[]`
asserting an absence the card does not support.

**No core derivation SHALL read a masked field, and on this backend that holds by construction rather than by
an exclusion rule.** The maskable fields are `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`;
`dependsOn` is carried nowhere here and therefore SHALL never be masked; and the core derives nothing from any
maskable field, the id-graph codes being vacuous. This capability SHALL therefore require **no** core-side
exclusion of a masked entry from any derivation, and the absence of such a clause SHALL NOT be read as
permitting a masked field to be defaulted or substituted.

This SHALL NOT be conflated with the degraded-scope requirement below. Degraded scope removes an **entry**,
leaving the `pending` set incomplete so that the ready set's **head** may be wrong, which is why it withholds
the ready set. A mask removes **no entry**: every entry retains a well-formed id and a read `status`, so the
`pending` set and its order stay complete, and the ready set is withheld under a mask only because
`malformed-entry` is **structural** and the existing *view withholds the ready set* requirement already
withholds it.

#### Scenario: A mask governs rendering and never defaults the field

- **WHEN** one entry's metadata block fails to parse, masking its `changeEpics` and `attributionWarnings`
- **THEN** those cells and the attention section report them as unavailable rather than as an empty list, no
  substituted value is placed in the entry model, every other entry still renders, and the masked entry's
  `status` is still read so the document's ordering is unaffected

This capability SHALL introduce no tenth problem code and SHALL NOT default a broken block's fields as an
alternative to these channels.

#### Scenario: An unparseable block reaches the problem list without a new code

- **WHEN** `read-document` discovers that one item's metadata block is not valid JSON
- **THEN** it reports a `malformed-entry` problem for that entry, the core merges it into the problem list
  in the core's specified order, and no code outside the nine is used

### Requirement: Unreachable archived items degrade scope without manufacturing defects

When the resolved namespace can enumerate board items but **cannot return archived ones**, the read SHALL
proceed and SHALL report the condition as a transport capability limit rather than as a validation problem
of any kind.

Archive reachability SHALL be established from `github-projects-mcp`'s **preflight record** and SHALL NOT be
inferred from the returned item set, since a complete fetch of a board holding no archived cards is
indistinguishable from an archive-limited transport. Where that capability fact is unavailable, the read
SHALL NOT claim full scope it cannot establish: it SHALL enter degraded scope and say so, the safe direction
being to withhold a ready set rather than to allocate over a partial id space.

Under that degraded scope the next backlog id SHALL be rendered as **unavailable** and **no id SHALL be
allocated**, because a partial id space is exactly the reuse hazard the complete-fetch precondition exists to
prevent; the write path SHALL treat the state as writer-ineligible.

Under that degraded scope the **ready set** SHALL be **withheld**, and the scope note SHALL state that it was
withheld and why: an unreachable archived tier leaves the `pending` set **incomplete**, so a `pending` archived
entry bearing a lower id would have been the **head** of the order a runner consumes.

The dependency-derived codes SHALL NOT be described as withheld here: `unknown-id`, `cycle`,
`depends-and-rejected`, and `self-edge` are **vacuous** on this backend, so there is nothing to withhold, and
calling them withheld would imply that a dependency graph existed and was set aside.

The codes that SHALL still be reported under degraded scope SHALL be named exactly rather than by a
"judgeable from one entry" paraphrase: `malformed-entry`, `unsupported-version`,
`unparseable-file`, `malformed-file`, and `duplicate-id` among the visible entries. The dividing criterion
SHALL be **soundness over a subset** and not entry arity — `duplicate-id` is pairwise yet stays reportable —
because each of these can only be **missed** when an entry is unreturnable, never manufactured. The resulting
false negative — an archived entry sharing an id with a visible one raising no `duplicate-id` — SHALL be
accepted and stated, being harmless while the state is already writer-ineligible and no id is allocated.

#### Scenario: An incomplete pending set withholds the ready set rather than presenting a wrong head

- **WHEN** archived items cannot be returned and the visible entries include `pending` ones
- **THEN** the ready set is withheld with the reason stated, no validation problem is raised for the transport
  limit itself, and no dependency-derived code is described as withheld

#### Scenario: Degraded scope allocates nothing

- **WHEN** the view runs while archived items cannot be returned
- **THEN** the next backlog id renders as unavailable, no id is allocated, and the store is
  writer-ineligible
