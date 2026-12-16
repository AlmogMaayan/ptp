# backlog-github-projects — delta for 0045_02_configurable-status-options

The read-side half: the option table stops being fixed.

**Why REMOVED + ADDED.** The requirement's **header** is the thing that is wrong — *"…through a **fixed**
table"* — and OpenSpec matches a MODIFIED block by its header. The replacement carries forward every
obligation that survives, including the never-coerce rule and both `malformed-entry` cases.

This delta touches **no** requirement that `0045_01_node-id-entry-identity` touches. In particular,
`0045_01`'s ADDED *The ten entry fields map to five board carriers* is left exactly as it is written; its
clause *"`status` from the board's `Status` single-select through the option table"* now denotes the
**resolved** table defined below.

## REMOVED Requirements

### Requirement: The five status values map to Status option names through a fixed table

**Reason**: The requirement's subject is a **fixed** table. A board's `Status` column names are a
board-shaped fact, and pinning them to a ptp constant makes an ordinary Projects board — one running
`Backlog / Doing / Shipped` — unusable as a backlog store without renaming its columns, which breaks
every saved view and automation on that board. Because `status` is the whole of the readiness predicate,
the failure is total rather than cosmetic: every entry reads `malformed-entry` on `status` and the ready
set is withheld.

**Migration**: Replaced by *The five status values map to Status option names through a configurable
table with a built-in default* below. Every obligation that survives is carried forward verbatim in
substance: the table's five rows and their accepted names become the **default** table unchanged;
matching stays case-insensitive with surrounding whitespace trimmed; an option name outside the table is
still `malformed-entry` on `status` and is still **never coerced**; and an item with no `Status` value
set is still `malformed-entry` on `status`, `status` being required on read and never invented.

## ADDED Requirements

### Requirement: The five status values map to Status option names through a configurable table with a built-in default

The entry `status` SHALL be read from the selected `Status` option's **name**, matched
**case-insensitively** with surrounding whitespace **trimmed**, through the **resolved status-option
table**.

The **built-in default table** SHALL be, unchanged: `pending` from `pending` or `Todo`; `in-progress`
from `in-progress` or `In Progress`; `done` from `done` or `Done`; `blocked` from `blocked` or
`Blocked`; `cancelled` from `cancelled`, `Cancelled`, or `Canceled`.

The **resolved table** SHALL be that default table with each status's row **replaced** by the
corresponding validated override resolved from `backlog.statusOptions`, and left at its default row
where no override resolved. With `backlog.statusOptions` unset, the resolved table SHALL be the default
table in full, so every item's `status` SHALL be **interpreted** exactly as it was before the key
existed. The advisory note defined below is the one addition that is **not** gated on the key being set;
it is purely additive and withholds nothing, so a board carrying an option for every status SHALL read
exactly as it did before.

Configuration SHALL change **which names are in the table** and SHALL NOT change **how a name is
matched**: no fuzzy matching, no near-match, and no inference from option order, position, or color SHALL
be introduced. Configuration SHALL NOT add a sixth status value.

An option name outside the **resolved** table SHALL raise `malformed-entry` on `status` and SHALL NOT be
coerced to a nearby value. An item with **no `Status` value set** SHALL raise `malformed-entry` on
`status`, `status` being required on read and never invented. A board with **no `Status` field**, or one
whose `Status` field is not a SINGLE_SELECT, SHALL remain `malformed-file` and fatal.

The case in which the board's `Status` field **lacks an option** for one of the five status values SHALL
remain **not a read defect**: no item can carry an option that does not exist. It SHALL instead be
governed by the write path's refusal, and the read view SHALL emit an **advisory note** naming every
status the board can carry no option for. That note SHALL raise **no problem code**, SHALL add nothing
to the problem vocabulary, SHALL withhold **nothing** — not the ready set, not the entries table — SHALL
change no verdict, and SHALL NOT make the store writer-ineligible.

The read SHALL still create no `Status` option under any circumstance.

#### Scenario: An unconfigured board reads exactly as before

- **WHEN** `backlog.statusOptions` is unset and an item's `Status` is `Todo`
- **THEN** the entry's `status` is `pending`, exactly as it was before the key existed

#### Scenario: A renamed column reads through the configured row

- **WHEN** `backlog.statusOptions` sets `{"done": "Shipped"}` and an item's `Status` is `Shipped`
- **THEN** the entry's `status` is `done`

#### Scenario: A configured row replaces rather than extends its default

- **WHEN** `backlog.statusOptions` sets `{"pending": "Backlog"}` and an item's `Status` is `Todo`
- **THEN** `Todo` is outside the resolved table, a `malformed-entry` on `status` is raised naming the
  item, and the value is not coerced to `pending`

#### Scenario: An unconfigured status keeps its own default row

- **WHEN** `backlog.statusOptions` sets only `{"done": "Shipped"}` and an item's `Status` is `In Progress`
- **THEN** the entry's `status` is `in-progress`, the `in-progress` row having kept its default

#### Scenario: Matching stays case-insensitive and trimmed for configured names

- **WHEN** `backlog.statusOptions` sets `{"blocked": "On Hold"}` and an item's `Status` is `  on hold  `
- **THEN** the entry's `status` is `blocked`

#### Scenario: A status the board cannot carry is noted, not raised as a defect

- **WHEN** the resolved `cancelled` row is `Dropped` and the board's `Status` field offers no option
  named `Dropped`
- **THEN** the view emits an advisory naming `cancelled`, no problem code is raised, the ready set is
  not withheld on that ground, and no `Status` option is created
