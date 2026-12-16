# backlog-github-projects — delta for `0046_01_status-enum-and-default-columns`

The board-shaped half: what the default column names are, and which five of them are the recommended
layout.

**Why REMOVED + ADDED for the option table.** The requirement's **header** counts the statuses — *"The
**five** status values map to Status option names…"* — and OpenSpec matches a MODIFIED block by its
header. The replacement carries forward every mechanism `0045_02` established (the resolved table, the
merge, replace-not-extend, the never-coerce rule, both `malformed-entry` cases, the advisory and its
bounds) and changes only the default table's contents and the count.

## MODIFIED Requirements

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

- **WHEN** an item carries a title, body prose, a `Status` of `Ready`, and a well-formed metadata block
- **THEN** the produced entry carries the item's node id as `id`, that title, the body prose before the
  sentinel as `description`, `status` `ready`, the block's four fields, and the item's own stamps as
  `createdAt` and `updatedAt`

#### Scenario: The identifier is never written

- **WHEN** any backlog writer plans its journal rows
- **THEN** `id` is never a planned row, sharing the never-written bucket with `createdAt` and `updatedAt`

## REMOVED Requirements

### Requirement: The five status values map to Status option names through a configurable table with a built-in default

**Reason**: The requirement is written over **five** status values and over a default table whose first
row accepts `Todo`. The enum is now **seven** values, and the default table names the five pipeline
columns ptp recommends — `Backlog`, `Ready`, `In Progress`, `In Review`, `Done` — plus two auxiliary
rows. Both the header's count and the table's contents are wrong, and the header is what OpenSpec matches
on.

**Migration**: Replaced by *The seven status values map to Status option names through a configurable
table with a built-in default* below. Every mechanism is carried forward unchanged: matching stays
case-insensitive with surrounding whitespace trimmed; the resolved table is still the default table with
each status's row replaced by its validated override; a configured row still replaces rather than extends
its default; an option name outside the resolved table is still `malformed-entry` on `status` and still
never coerced; an item with no `Status` set is still `malformed-entry` on `status`; a missing or
mistyped `Status` field is still `malformed-file` and fatal; and the missing-option advisory keeps every
one of its bounds. **The one behavioral change is the default table's contents**, and it is breaking: a
board still carrying a `Todo` column reads `malformed-entry` on `status` for every card in it. The
recovery paths are the existing `backlog.statusOptions` key — which re-admits `Todo` on whichever row the
column meant, with no board rename — and the existing unset/out-of-enum repair through
`/ptp:backlog-edit`.

## ADDED Requirements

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
