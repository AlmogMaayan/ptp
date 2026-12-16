# backlog — delta for 0042_03_github-projects-read-path

Deletes the rules that made the backlog a **file** and re-states, store-agnostically, the ones that
survive a change of store. Everything board-shaped — the field mapping, the version marker, the option
table, the fetch precondition, the `unreachable-store` outcome — lands in the new
`backlog-github-projects` capability instead.

**Why REMOVED + ADDED rather than MODIFIED.** A MODIFIED block replaces its requirement wholesale at
archive time, so one written against today's spec would silently reintroduce the dependency fields and
graph codes that `0042_01` deletes — and every requirement this slice must change is one `0042_01` also
edits. A requirement titled *"The backlog **file** has a versioned v1 schema"* also cannot be repaired
by editing its body: OpenSpec matches a MODIFIED block by its header, and the header is the thing that
is wrong. REMOVED + ADDED-under-a-new-name is order-independent given the declared dependency on
`0042_01`, and says plainly what happened.

## REMOVED Requirements

### Requirement: A single canonical skill owns the backlog file contract

**Reason**: Its subject is a file at `openspec/backlog.json` — its location, its status as a plain data
file the OpenSpec CLI ignores, and the ignore-rule neutrality that follows from a path in the working
tree. None of it survives a store that is a GitHub Projects board.

**Migration**: Replaced by *A single canonical skill owns the backlog board contract* below, which keeps
the single-source-of-truth obligation verbatim and re-points it at the board. The
"version control is not a recovery mechanism" consequence is carried forward as a board-shaped
statement: nothing assumes the board is backed up either.

### Requirement: The backlog file has a versioned v1 schema

**Reason**: The requirement defines the document as a JSON **file** with two top-level keys and an entry
object serialized into it. The entry model survives; the file does not.

**Migration**: Replaced by *The backlog entry model is a versioned document read tolerantly from the
store* below, which carries the same fields (as `0042_01` leaves them), the same types, the same
`status` enum, and the same "define every field now, including ones no command writes" rule. The board
carriers for each field are specified in the `backlog-github-projects` capability.

### Requirement: Reading is tolerant and writing is canonical

**Reason**: Its read half is store-agnostic and survives; its write half is entirely file-shaped —
two-space indentation, a single trailing newline, LF line endings, UTF-8 without a BOM, and a canonical
key order over a serialized JSON document. A board has no byte stream to make canonical.

**Migration**: The read half moves into *The backlog entry model is a versioned document read tolerantly
from the store* below, unknown-key preservation included. The write half is deleted: the board's
metadata-block canonical form is defined in the `backlog-github-projects` capability and performed by
`0042_04`, which owns the write path.

### Requirement: The schema version gate refuses in both directions

**Reason**: The gate reads a top-level `version` **key of the document**. A board has no such key, and
the replacement gate reads a marker line in the project's description, which changes both where the
version comes from and what an absent one means.

**Migration**: Replaced by *The version marker gates reads and writes and an absent marker reads as v1*
in the `backlog-github-projects` capability. The refusal directions are unchanged — a greater version
refuses both read and write — and the one deliberate divergence (an absent marker reads as v1 rather
than being `malformed-file`) is justified there.

### Requirement: Whole-file read-modify-write IO with on-demand creation and no repair-by-rewrite

**Reason**: Every clause is about a file: reading the whole file before modifying it, assembling the
document in memory, writing it in one operation, creating it on demand, and never overwriting an
unparseable one.

**Migration**: The read side is replaced by *The backlog store is read whole and read-only* in the
`backlog-github-projects` capability, which keeps the two absolutes in board form — a read creates
nothing, and a defect is reported rather than repaired. The write side is deliberately **not**
replaced: `0042_04` owns it, and an unshipped write path is better than a stubbed one.

### Requirement: Backlog ids are backlog-native, file-derived, and outside the selector grammar

**Reason**: The id format, the allocation formula, the every-status-counted rule, the no-persisted-counter
posture and the selector-grammar exclusion all survive unchanged. What does not is *file-derived* — the
input the formula runs over, and the requirement's title.

**Migration**: Replaced by *Backlog ids are backlog-native, store-derived, and outside the selector
grammar* below, byte-identical except for the store the ids are derived from. The board-shaped input and
its complete-fetch precondition are specified in the `backlog-github-projects` capability.

### Requirement: Validation reports a fixed problem vocabulary and never repairs

**Reason**: The code names, classes, emission order, sort key and writer-eligibility rule all survive.
What does not is the **Condition** column, every row of which describes a file, and the sort key's
fallback to an entry's array **index**, which a board does not have.

**Migration**: Replaced by *The problem vocabulary is fixed, classified, and repairs nothing* below,
which keeps the vocabulary as `0042_01` leaves it and states the conditions generically. The
board-shaped conditions, the node-id index substitute, and the `unreachable-store` outcome are specified
in the `backlog-github-projects` capability.

### Requirement: The ready set and its deterministic order are defined once

**Reason**: The definition itself survives verbatim as `0042_01` leaves it — ready is `status`
`pending`, the order is ascending numeric id, no dependency predicate, no topological pass, no
`priority` field. What does not survive is the determinism clause, which is stated **over a saved
file** (*"for any given saved file the ready set and its order are fully deterministic"*, with a
scenario computing it *"over an unchanged backlog file"*). A board is not a snapshot and the read is
not transactional, so that claim is both unsatisfiable and in direct conflict with the narrowed purity
claim this change introduces.

**Migration**: Replaced by *The ready set and its deterministic order are defined once over the
produced document* below, which carries every clause forward unchanged and narrows the determinism
claim to the **produced document** rather than a stored file. The board-shaped narrowing and its
justification are specified in the `backlog-github-projects` capability.

### Requirement: `/ptp:backlog` renders a read-only view of the backlog

**Reason**: The six sections, the fatal rendering, the argument handling, the attention rules and the
read-only posture all survive. What does not is the header, which is specified unconditionally as "the
file path" — including in the fatal clause, which says the file path is *always* shown — and the
absent-file empty state.

**Migration**: Replaced by *`/ptp:backlog` renders a read-only view of the backlog store* below, with the
store identity generalized and every other clause carried forward unchanged. The board-shaped rendering
— naming the board, the scope note, the legacy-file notice, the degraded-scope state — is specified in
the `backlog-github-projects` capability.

### Requirement: This change ships the backlog contract without a writer

**Reason**: Its subject is the historical scope of slice `0036_01`, which `0042_01` deliberately left
intact on the ground that rewriting history makes it false rather than current. This case differs in one
respect: the requirement makes a **forward-looking** claim — that `openspec/backlog.json` "is created
only when a future writer first runs" — which this change falsifies outright, no writer of that file
existing after it. A requirement no longer describing any reachable behavior is removed rather than left
to contradict the store contract.

**Migration**: None. The historical fact that `0036_01` shipped no writer is recorded in the README's
version history and in the archived change folder.

## ADDED Requirements

### Requirement: A single canonical skill owns the backlog board contract

The system SHALL provide a single canonical skill (`ptp-backlog`) that owns the epic backlog's store
identity, entry model, read protocol, `BK-NNNN` id allocation, validation vocabulary, and ready-set
definition — the same single-source-of-truth pattern as `ptp-branch-guard` (branch safety),
`ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role resolution), and `ptp-parallel-fanout`
(fan-out safety). Commands SHALL reference this skill rather than restating any part of the contract.

The backlog SHALL be stored on **one GitHub Projects v2 board per repository**, resolved through the
configuration and capability preflight that the GitHub Projects transport contract owns. There SHALL be
no local backlog file, no second store, and no fallback store of any kind. No ptp command SHALL read,
create, modify, or delete `openspec/backlog.json`.

A backlog file left on disk by an earlier ptp SHALL be treated as legacy data: it SHALL NOT be read,
parsed, validated, migrated, moved, or deleted, and ptp SHALL NOT add, modify, or remove any ignore or
attribute rule covering it.

No part of the backlog contract SHALL rely on version control, or on any other external mechanism, as a
recovery mechanism for a lost or overwritten backlog write — the board is not assumed to be backed up by
anything.

#### Scenario: A command needs the entry model or the validation rules

- **WHEN** a ptp command needs the backlog's store identity, field set, read protocol, id-allocation
  rule, validation problem codes, or ready-set definition
- **THEN** it references the `ptp-backlog` skill for them, rather than restating any of them

#### Scenario: A legacy backlog file is left untouched

- **WHEN** a repository contains an `openspec/backlog.json` written by an earlier ptp and any backlog
  command runs
- **THEN** the file is neither read nor parsed nor migrated nor deleted, and no backlog operation depends
  on it in any way

### Requirement: The backlog entry model is a versioned document read tolerantly from the store

The backlog document SHALL be, in memory, an object with exactly two recognized top-level keys:
`version` (an integer, `1` in this version) and `epics` (an array of entry objects, possibly empty).

Each entry object SHALL support exactly these ten recognized fields, in this canonical order: `id`,
`title`, `description`, `status`, `changeEpics`, `attributionWarnings`, `runBaseline`, `createdAt`,
`updatedAt`, `notes`.

- `id` SHALL be a `BK-NNNN` backlog id.
- `title` SHALL be a non-empty string; `description` and `notes` SHALL be strings.
- `status` SHALL be one of `pending`, `in-progress`, `done`, `blocked`, `cancelled`.
- `changeEpics` SHALL be an array of objects `{ id, attribution }`, where `id` is a 4-digit ptp
  change-epic prefix as a string and `attribution` is exactly one of `terminal-report`,
  `folder-diff-unconfirmed`, or `user-confirmed-reconciliation`. Ids SHALL be unique within the array.
- `attributionWarnings` SHALL be an array of 4-digit change-epic prefixes as strings.
- `runBaseline` SHALL be either `null` or an array of 4-digit change-epic prefixes as strings.
- `createdAt` and `updatedAt` SHALL each be either `null` or an ISO-8601 UTC instant string.

Reading SHALL be tolerant. Exactly three fields — `id`, `title`, and `status` — SHALL be required; every
other recognized field MAY have no value in the store and SHALL be supplied **in memory only** with its
empty value (`""` for strings, `[]` for arrays, `null` for `runBaseline`, `createdAt`, and `updatedAt`).
An absent required field SHALL be reported as a validation problem and SHALL NOT be defaulted.

A value of the wrong type, an out-of-enum `status`, or a malformed `id`, `attribution`, or change-epic
prefix SHALL be reported as a validation problem and SHALL NOT be coerced to a valid value.

The fields `dependsOn`, `dependencyEvidence`, and `dependencyRejected` SHALL NOT be recognized fields of
the entry model, in the store or anywhere else. Data carrying one of those names SHALL be handled by the
unrecognized-data rule alone — preserved with its complete value, never reported as a validation problem,
and never read by any rule of this capability.

Data the entry model does not recognize SHALL be preserved with its name and its complete value, at every
recognized object scope, SHALL NOT be dropped, and SHALL NOT be reported as a validation problem.

#### Scenario: An entry supplying only the required fields is read without complaint

- **WHEN** an entry supplies only `id`, `title`, and `status`
- **THEN** the reader supplies the remaining recognized fields' empty values in memory, reports no
  validation problem, and writes nothing to the store

#### Scenario: An entry missing a required field is reported, not defaulted

- **WHEN** an entry has no readable `status`
- **THEN** a validation problem naming the entry and the missing field is reported, and no default status
  is assumed for it

### Requirement: Backlog ids are backlog-native, store-derived, and outside the selector grammar

Backlog ids SHALL be backlog-native identifiers of the form `BK-` followed by a zero-padded decimal
integer of **minimum** width four (`BK-0001`, `BK-0042`, `BK-10000`). The prefix SHALL be fixed and
uppercase, and ids SHALL be case-sensitive.

The next id SHALL be allocated as the maximum numeric part of every id present in the store plus one,
formatted to at least four digits, counting **every** entry regardless of status — including `done` and
`cancelled` entries. An empty backlog SHALL allocate `BK-0001`. Allocation SHALL be a pure function of
the store's current contents and SHALL NOT rely on any persisted counter, manifest, or other state.

All ordering over backlog ids SHALL be **numeric**, never lexicographic.

Backlog ids SHALL NOT be added to the `ptp-change-selector` `epic:` / `story:` selector grammar, and
`ptp-change-selector` SHALL NOT be modified to read the backlog. Backlog ids SHALL NOT reserve ptp
change-epic numbers.

#### Scenario: The next id is derived from the store including terminal entries

- **WHEN** the backlog holds `BK-0001` (status `done`), `BK-0002` (status `cancelled`), and `BK-0003`
  (status `pending`), and a new id is allocated
- **THEN** the allocated id is `BK-0004`

#### Scenario: Ids sort numerically, not lexicographically

- **WHEN** a backlog holds `BK-0002` and `BK-10000` and entries are placed in canonical order
- **THEN** `BK-0002` precedes `BK-10000`

### Requirement: The problem vocabulary is fixed, classified, and repairs nothing

Backlog validation SHALL be a pure function that returns an ordered list of problems and SHALL NOT
repair, coerce, or write anything.

The problem codes SHALL be a fixed vocabulary, reused verbatim by every command rather than renamed or
extended per command, and SHALL be reported under exactly these codes with exactly these classes:
`unparseable-file` (fatal), `unsupported-version` (fatal), `malformed-file` (fatal), `duplicate-id`
(structural), `malformed-entry` (structural). No command, skill, or store SHALL add a code to this
vocabulary. The codes `unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` SHALL NOT exist, no
store state being able to raise one.

The conditions that raise each code SHALL be those the store contract states, and the two file-derived
spellings SHALL be retained as opaque identifiers rather than renamed; report prose MAY name the store in
whatever terms suit it.

A **fatal** problem SHALL mean nothing further can be computed: no entries are rendered, no ready set is
computed, and no id is allocated. A **structural** problem SHALL leave individual entries renderable
while making the id space, or an individual entry's own data, untrustworthy — so the ready set is
withheld.

A writer SHALL refuse to write past any **fatal** problem, and past exactly two structural problems — a
`malformed-entry` on an entry's **`id`**, and `duplicate-id` — because canonical numeric ordering and
`BK-NNNN` allocation are both undefined over an id that will not parse or that names two entries. A
writer SHALL NOT refuse over the one remaining structural case, a `malformed-entry` on a non-`id` field,
because `/ptp:backlog-edit` is the tool that repairs it and refusing there would make a defective backlog
unrepairable through ptp. That single case SHALL be named **the writer-eligible structural defect**, in
the singular, wherever this capability refers to it.

Problems SHALL be emitted in the code order above and, within one code, by a total key: ascending numeric
id of the entry the problem names, then the offending field name ascending lexicographically, then the
offending value ascending by Unicode code point of its canonical JSON serialization. Where an entry's id
is unusable, the store contract SHALL supply the substitute first component, and it SHALL be total.

#### Scenario: Validation never modifies the store

- **WHEN** validation runs over a backlog containing any combination of problems
- **THEN** nothing in the store is changed and no problem is auto-corrected

#### Scenario: A structural problem still renders the entries

- **WHEN** the backlog carries a `malformed-entry` on one entry's `status`
- **THEN** every entry is still rendered individually, the ready set is withheld, and the problem is named

### Requirement: The ready set and its deterministic order are defined once over the produced document

The `ptp-backlog` skill SHALL define the ready set and its order, and any backlog runner SHALL reference
that definition rather than restating it.

An entry SHALL be **ready** when its `status` is `pending`. The ready set SHALL be the `pending` entries,
ordered by **ascending numeric** backlog id. There SHALL be no dependency predicate, no satisfaction
table over another entry's status, and **no topological pass**. The definition SHALL NOT be described as
a relaxed dependency filter, and SHALL NOT be described as a dependency conjunct evaluated and vacuously
satisfied over an empty edge set.

No `priority` field SHALL exist, and ordering SHALL read only materialized fields.

Determinism SHALL be claimed over the **produced document** — the document a single read produced — and
SHALL NOT be claimed over the store over time. A store that is not a snapshot cannot guarantee that two
reads see the same state, so the guarantee SHALL be that the ready set and its order are pure functions
of the document a read produced.

#### Scenario: Every pending entry is ready

- **WHEN** the backlog holds `BK-0001` `pending`, `BK-0002` `blocked`, `BK-0003` `pending`, and `BK-0004`
  `done`
- **THEN** the ready set is exactly `BK-0001`, `BK-0003`, in that order

#### Scenario: Ordering is a pure function of the produced document

- **WHEN** the ready set and its order are computed twice over one document produced by a single read
- **THEN** both computations produce the same entries in the same order, and no guarantee is made about
  two separate reads of the store

### Requirement: `/ptp:backlog` renders a read-only view of the backlog store

The system SHALL provide a `/ptp:backlog` command that renders the backlog and computes nothing beyond
what the `ptp-backlog` skill defines.

The command SHALL be strictly read-only: it SHALL NOT create, modify, or delete any file; it SHALL NOT
create, modify, or delete anything in the backlog store; it SHALL run no git command, SHALL run no
`openspec validate`, and SHALL run no branch guard, in the same exemption `/ptp:status` and
`/ptp:version` hold. It SHALL NOT be wrapped in a `ptp-run-at-model` main run.

The command SHALL accept **no argument and no change selector**. An argument SHALL be reported as
unsupported in a single diagnostic line preceding the header; the view rendered below that line SHALL be
identical to the no-argument rendering, and nothing SHALL be written.

When the backlog carries no **fatal** problem, its output SHALL contain these sections: a **header**
identifying the resolved store, the `version`, and the entry count; an **entries** table in canonical
ascending-numeric-id order carrying each entry's id, title, status, its `changeEpics` links counted by
`attribution`, and a flags cell; a **ready set** section; an **attention** section; a **validation**
section listing one row per problem or an explicit statement that no problems were found; and a
**recommendation** line naming the next ptp command.

The entries table SHALL carry **no** `dependsOn` cell and **no** unsatisfied-blockers cell, and SHALL NOT
render an empty or placeholder cell in their place, a column implying a dependency notion the backlog no
longer has being worse than its absence.

When a **fatal** problem is present, the view SHALL instead render the header, the validation section
naming that problem, and the recommendation line **only**. In that header the store's identity SHALL
always be shown, and any value that is uncomputable under the problem SHALL be rendered as `unavailable`
rather than guessed. It SHALL still write nothing.

The store identity SHALL be the only store-dependent part of the header, and this clause SHALL NOT close
the header: another capability MAY specify an additional header line, which is governed by that
capability.

The attention section SHALL surface every entry holding a `folder-diff-unconfirmed` `changeEpics` id and
every entry holding an undispositioned `attributionWarnings` prefix, and SHALL distinguish all three
`attribution` values, so a provisional or human-vouched link is never presented as an authoritative one.

#### Scenario: The view rejects an argument without changing its output

- **WHEN** `/ptp:backlog BK-0003` is invoked
- **THEN** the argument is reported as unsupported, the full backlog view is rendered unchanged, and
  nothing is written

#### Scenario: The entries table has no dependency columns

- **WHEN** the entries table is rendered for a backlog holding several entries
- **THEN** each row carries id, title, status, `changeEpics` counted by attribution, and flags, and no
  cell names a dependency or an unsatisfied blocker

#### Scenario: The view surfaces provisional change-epic links

- **WHEN** an entry holds a `changeEpics` element whose `attribution` is `folder-diff-unconfirmed`
- **THEN** the attention section names that entry and that link as provisional, distinctly from links
  attributed `terminal-report` or `user-confirmed-reconciliation`
