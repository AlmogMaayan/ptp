## ADDED Requirements

### Requirement: A single canonical skill owns the backlog file contract

The system SHALL provide a single canonical skill (`ptp-backlog`) that owns the epic backlog's file
location, schema and schema version, whole-file read-modify-write IO protocol, `BK-NNNN` id
allocation, validation vocabulary, and ready-set definition — the same single-source-of-truth pattern
as `ptp-branch-guard` (branch safety), `ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role
resolution), and `ptp-parallel-fanout` (fan-out safety). Commands SHALL reference this skill rather
than restating any part of the contract.

The backlog file SHALL live at `openspec/backlog.json`, project-scoped. It SHALL be a plain data
file: the OpenSpec CLI SHALL NOT read, validate, list, or archive it, and it SHALL NOT be treated as
an OpenSpec artifact.

Whether the backlog file is tracked by version control SHALL remain the host repository's decision.
ptp SHALL NOT add, modify, or remove any `.gitignore` or `.gitattributes` rule covering the backlog
file, in either direction. Consequently no part of the backlog contract SHALL rely on version control
as a recovery mechanism for a lost or overwritten backlog write.

The skill SHALL NOT modify `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`,
`ptp-codex-mode`, `ptp-parallel-fanout`, or `ptp-config`, and SHALL add no configuration parameter
and no per-invocation token.

#### Scenario: A command needs the schema or the validation rules

- **WHEN** a ptp command needs the backlog file's location, field set, IO protocol, id-allocation
  rule, validation problem codes, or ready-set definition
- **THEN** it references the `ptp-backlog` skill for them, rather than restating any of them

#### Scenario: Ignore rules are left to the host repository

- **WHEN** a repository's `.gitignore` causes `openspec/backlog.json` to be untracked
- **THEN** ptp neither edits that rule nor warns the backlog is unsafe, and no backlog operation
  depends on version control to recover a lost write

#### Scenario: The backlog file is not an OpenSpec artifact

- **WHEN** `openspec list`, `openspec list --specs`, `openspec validate`, or `openspec archive` runs
  in a repository containing `openspec/backlog.json`
- **THEN** the backlog file is neither read, reported, validated, nor archived by the OpenSpec CLI,
  and no ptp command treats it as a change artifact

### Requirement: The backlog file has a versioned v1 schema

The backlog document SHALL be a JSON object with exactly two recognized top-level keys: `version`
(an integer, `1` in this version) and `epics` (an array of entry objects, possibly empty).

Each entry object SHALL support exactly these thirteen recognized fields, in this canonical key
order: `id`, `title`, `description`, `status`, `dependsOn`, `dependencyEvidence`,
`dependencyRejected`, `changeEpics`, `attributionWarnings`, `runBaseline`, `createdAt`, `updatedAt`,
`notes`.

- `id` SHALL be a `BK-NNNN` backlog id.
- `title` SHALL be a non-empty string; `description` and `notes` SHALL be strings.
- `status` SHALL be one of `pending`, `in-progress`, `done`, `blocked`, `cancelled`.
- `dependsOn` and `dependencyRejected` SHALL be arrays of `BK-NNNN` ids.
- `dependencyEvidence` SHALL be an object mapping a `BK-NNNN` id to a one-line rationale string —
  one-line meaning it contains no carriage return and no line feed.
- `changeEpics` SHALL be an array of objects `{ id, attribution }`, where `id` is a 4-digit ptp
  change-epic prefix as a string and `attribution` is exactly one of `terminal-report` (authoritative,
  from a `/ptp:full` terminal report), `folder-diff-unconfirmed` (provisional, inferred from a change-folder
  diff), or `user-confirmed-reconciliation` (a human vouched for the link). Ids SHALL be unique
  within the array.
- `attributionWarnings` SHALL be an array of 4-digit change-epic prefixes as strings.
- `runBaseline` SHALL be either `null` or an array of 4-digit change-epic prefixes as strings.
- `createdAt` and `updatedAt` SHALL each be either `null` or an ISO-8601 UTC instant string — `null`
  being their empty value, so an absent timestamp is never invented.

The schema SHALL define every field in full in this change, **including fields no command in this
change writes**, so that a later change adding a writer does not have to widen the schema or teach
the validator a field it would otherwise reject.

#### Scenario: A hand-written entry carrying every field validates

- **WHEN** a user writes an `openspec/backlog.json` containing `version: 1` and one entry supplying
  all thirteen fields with values of the specified types, its `dependsOn`, `dependencyRejected`, and
  `dependencyEvidence` empty so no edge references an absent entry
- **THEN** the file is valid and no validation problem is reported

#### Scenario: A changeEpics element carries provenance rather than a bare id

- **WHEN** a `changeEpics` element is inspected
- **THEN** it is an object carrying both the change-epic `id` and an `attribution` drawn from the
  three-value set, so an inferred or human-vouched link can never be mistaken for one that came from
  a `/ptp:full` terminal report

### Requirement: Reading is tolerant and writing is canonical

Reading the backlog SHALL be tolerant so the file stays hand-editable. Exactly three entry fields —
`id`, `title`, and `status` — SHALL be required; every other recognized field MAY be absent and SHALL
be supplied **in memory only** with its empty value (`""` for strings, `[]` for arrays, `{}` for
objects, `null` for `runBaseline`, `createdAt`, and `updatedAt`). An absent required field SHALL be
reported as a validation problem and SHALL NOT be defaulted.

A present field of the wrong type, an out-of-enum `status`, or a malformed `id`, `attribution`, or
change-epic prefix SHALL be reported as a validation problem and SHALL NOT be coerced to a valid
value.

Writing SHALL be canonical, so that the same logical state always serializes to the same bytes: every
recognized field emitted in the canonical key order including empty ones; `epics` sorted by ascending
**numeric** id; `dependsOn`, `dependencyRejected`, `attributionWarnings`, and a non-null `runBaseline`
sorted ascending numerically; `changeEpics` sorted by ascending numeric change-epic `id`; `dependencyEvidence` keys
emitted in `dependsOn` order, with any remaining key (one naming a known entry that is not a
`dependsOn` target) following them in ascending numeric id order.

Because a writer may proceed past a `malformed-entry` on a non-`id` field, an identifier with no
numeric part MAY reach serialization in any identifier-bearing collection — the id arrays
(`dependsOn`, `dependencyRejected`, `attributionWarnings`, `runBaseline`), the `dependencyEvidence`
**keys**, and the `changeEpics` elements' `id`. In every one of them numeric ordering SHALL apply to
the well-formed values only; every malformed value SHALL be preserved as-is and emitted **after**
them, ordered ascending by Unicode code point, so the ordering is total and the offending value is
neither dropped nor coerced.

Serialization SHALL further use two-space indentation; a single trailing newline; LF line
endings; UTF-8 without a BOM.
`updatedAt` SHALL be bumped only on entries the operation actually changed, never on untouched
entries.

Keys the schema does not recognize — at the top level or within an entry — SHALL be **preserved**
through a read-modify-write, with their key names and their complete values (nested structure
included) intact. They SHALL be emitted after the recognized keys, ordered ascending
lexicographically by key name so the output stays byte-stable. They SHALL NOT be dropped and SHALL
NOT be reported as a validation problem. Within an unknown value the structure SHALL be emitted as
read — nested object keys SHALL retain their original order and SHALL NOT be re-sorted, since
reordering data whose semantics this version does not know is itself a mutation. The byte-identity
guarantee above SHALL therefore be understood to range over the recognized schema and the unknown
keys' **placement** — not over an unknown value's internal ordering, which is inherited from the file
rather than imposed. Preservation SHALL be
of the data, not of the file's lexical form: because the document is reserialized canonically,
original whitespace, indentation, and key placement are not retained.

#### Scenario: An entry omitting optional fields is read without complaint

- **WHEN** an entry supplies only `id`, `title`, and `status`
- **THEN** the reader supplies the remaining recognized fields' empty values in memory, reports no
  validation problem, and creates or modifies no file

#### Scenario: An entry missing a required field is reported, not defaulted

- **WHEN** an entry omits `status`
- **THEN** a validation problem naming the entry and the missing field is reported, and no default
  status is assumed for it

#### Scenario: An unrecognized key survives a read-modify-write

- **WHEN** a writer reads a backlog file containing a key the schema does not recognize, modifies an
  unrelated entry, and writes the file back
- **THEN** the unrecognized key is present in the written file with its original value

### Requirement: The schema version gate refuses in both directions

The backlog contract SHALL gate on the top-level `version`. A `version` of `1` SHALL be read and
written normally. A `version` that is an integer greater than the supported version SHALL cause both
reads and writes to **refuse**, reporting the found version and the supported one. A `version` that
is absent, non-integer, or less than 1 SHALL be reported as a malformed file, and writes SHALL
refuse.

Refusing to **write** a greater-versioned file SHALL be required rather than optional: a tolerant
read followed by a canonical write would discard every field the newer version introduced, and
unrecognized-key preservation cannot be relied upon to survive a restructured or renamed field.

#### Scenario: A file from a newer ptp is refused rather than downgraded

- **WHEN** `openspec/backlog.json` carries `version: 2` and any backlog command runs
- **THEN** the command refuses, naming the found version and the supported version, and the file is
  neither rewritten nor partially read into a downgraded form

### Requirement: Whole-file read-modify-write IO with on-demand creation and no repair-by-rewrite

Backlog IO SHALL be whole-file read-modify-write with no locking and no partial writes. A writer
SHALL read the whole file immediately before modifying it, assemble the complete serialized document
in memory, and write it in **one** operation.

An **absent** file SHALL be read as the in-memory empty backlog `{ "version": 1, "epics": [] }`
**without being created on disk**. The file SHALL be created **on demand** by the first write, in the
same write that records that write's content; an empty backlog file SHALL NOT be created as a
separate step, and no read SHALL ever create it.

A file that is present but does not parse as JSON SHALL cause the operation to STOP, reporting the
parse failure. It SHALL NOT be overwritten, truncated, repaired, or rewritten in any way.

#### Scenario: A reader finds no backlog file

- **WHEN** a backlog read runs in a repository with no `openspec/backlog.json`
- **THEN** the empty backlog is used in memory, no file is created, and the caller reports that no
  backlog exists yet

#### Scenario: An unparseable backlog file is never overwritten

- **WHEN** `openspec/backlog.json` exists but is not valid JSON
- **THEN** the operation STOPs reporting the parse failure, and the file's bytes are left unchanged

### Requirement: Backlog ids are backlog-native, file-derived, and outside the selector grammar

Backlog ids SHALL be backlog-native identifiers of the form `BK-` followed by a zero-padded decimal
integer of **minimum** width four (`BK-0001`, `BK-0042`, `BK-10000`). The prefix SHALL be fixed and
uppercase, and ids SHALL be case-sensitive.

The next id SHALL be allocated as the maximum numeric part of every id present in the file plus one,
formatted to at least four digits, counting **every** entry regardless of status — including `done`
and `cancelled` entries. An absent or empty backlog SHALL allocate `BK-0001`. Allocation SHALL be a
pure function of the file's current contents and SHALL NOT rely on any persisted counter, manifest,
or other state.

All ordering over backlog ids SHALL be **numeric**, never lexicographic.

Backlog ids SHALL NOT be added to the `ptp-change-selector` `epic:` / `story:` selector grammar, and
`ptp-change-selector` SHALL NOT be modified to read the backlog file. Backlog ids SHALL NOT reserve
ptp change-epic numbers.

#### Scenario: The next id is derived from the file including terminal entries

- **WHEN** the backlog holds `BK-0001` (status `done`), `BK-0002` (status `cancelled`), and `BK-0003`
  (status `pending`), and a new id is allocated
- **THEN** the allocated id is `BK-0004`

#### Scenario: Ids sort numerically, not lexicographically

- **WHEN** a backlog holds `BK-0002` and `BK-10000` and entries are placed in canonical order
- **THEN** `BK-0002` precedes `BK-10000`

#### Scenario: The change selector is untouched by backlog ids

- **WHEN** a user supplies `epic:BK-0001` to any ptp command that resolves a change selector
- **THEN** the selector grammar does not recognize it as a backlog reference, and
  `ptp-change-selector`'s filesystem-derived epic allocation is unaffected by the backlog file's
  contents

### Requirement: Validation reports a fixed problem vocabulary and never repairs

Backlog validation SHALL be a pure function that returns an ordered list of problems and SHALL NOT
repair, coerce, or write anything.

It SHALL report each of these problems under exactly these codes:

| Code | Class | Condition |
|---|---|---|
| `unparseable-file` | fatal | the file is not valid JSON |
| `unsupported-version` | fatal | `version` is an integer greater than the supported version |
| `malformed-file` | fatal | the document parses but is not an object, or `version` is absent / non-integer / less than 1, or `epics` is absent or not an array |
| `duplicate-id` | structural | the same `id` appears on more than one entry |
| `malformed-entry` | structural | a required field is absent, a field has the wrong type, `title` is present but empty, `status` is out of enum, an `id` / `attribution` / change-epic prefix is malformed, a `dependencyEvidence` value contains a line break, a non-null `createdAt` / `updatedAt` is not an ISO-8601 UTC instant, or a `changeEpics` `id` is duplicated within the entry |
| `unknown-id` | structural | an id in `dependsOn`, `dependencyRejected`, or a `dependencyEvidence` key names no entry in the file |
| `self-edge` | structural | an entry's `dependsOn` contains its own id |
| `cycle` | structural | the `dependsOn` graph contains a cycle |
| `depends-and-rejected` | structural | an id appears in **both** `dependsOn` and `dependencyRejected` on the same entry |

A **fatal** problem SHALL mean nothing further can be computed: no entries are rendered, no ready set
is computed, and no id is allocated. A **structural** problem SHALL leave individual entries
renderable while making the dependency graph or the id space untrustworthy.

A writer SHALL refuse to write past any **fatal** problem, and past exactly two structural problems —
a `malformed-entry` on an entry's **`id`**, and `duplicate-id` — because canonical numeric ordering
and `BK-NNNN` allocation are both undefined over an id that will not parse or that names two entries.
A writer SHALL NOT refuse over the remaining structural problems (`unknown-id`, `self-edge`, `cycle`,
`depends-and-rejected`, and a `malformed-entry` on any non-`id` field): those describe the dependency
graph, which a write neither reorders nor resolves, and refusing there would make a defective backlog
unrepairable through ptp.

Cycles SHALL be detected over the whole file's `dependsOn` edge set, reported as an ordered id path
that begins and ends at the same id, with edges pointing at unknown ids excluded from the search so
that one dangling edge cannot mask a cycle elsewhere.

`depends-and-rejected` SHALL enforce the invariant that an id may never appear in both `dependsOn`
and `dependencyRejected` on the same entry. This validator SHALL be the single place that invariant
is enforced.

#### Scenario: A dependency cycle is named rather than guessed past

- **WHEN** the backlog contains `BK-0002` depending on `BK-0004` and `BK-0004` depending on `BK-0002`
- **THEN** a `cycle` problem is reported naming the ordered path through both ids, and no ordering is
  invented for them

#### Scenario: An id in both dependsOn and dependencyRejected is a validation error

- **WHEN** an entry lists `BK-0005` in both its `dependsOn` and its `dependencyRejected`
- **THEN** a `depends-and-rejected` problem is reported naming the entry and the id, and neither
  field is treated as winning

#### Scenario: Validation never modifies the file

- **WHEN** validation runs over a backlog file containing any combination of problems
- **THEN** the file's bytes are unchanged and no problem is auto-corrected

### Requirement: The ready set and its deterministic order are defined once

The `ptp-backlog` skill SHALL define the ready set and its order, and any later backlog runner SHALL
reference that definition rather than restating it.

An entry SHALL be **ready** when its `status` is `pending` and every id in its `dependsOn` names an
entry whose status is `done` **or** `cancelled`. A `cancelled` target SHALL satisfy an edge — a
cancelled epic is a decision that the work will not happen, not an obstacle. A `blocked` or
`in-progress` target SHALL NOT satisfy an edge.

The ready set SHALL be ordered topologically over `dependsOn`, tie-broken by **ascending numeric**
backlog id. No priority field SHALL exist, and ordering SHALL read only materialized fields, so that
for any given saved file the ready set and its order are fully deterministic.

#### Scenario: A cancelled prerequisite unblocks its dependents

- **WHEN** `BK-0002` has status `cancelled` and `BK-0003` is `pending` with `dependsOn: ["BK-0002"]`
- **THEN** `BK-0003` is in the ready set

#### Scenario: A blocked prerequisite does not unblock its dependents

- **WHEN** `BK-0002` has status `blocked` and `BK-0003` is `pending` with `dependsOn: ["BK-0002"]`
- **THEN** `BK-0003` is not in the ready set, and `BK-0002` is reported as its unmet dependency

#### Scenario: Ordering is a pure function of the saved file

- **WHEN** the ready set and its order are computed twice over an unchanged backlog file
- **THEN** both computations produce the same entries in the same order

### Requirement: `/ptp:backlog` renders a read-only view of the backlog

The system SHALL provide a `/ptp:backlog` command that renders the backlog and computes nothing
beyond what the `ptp-backlog` skill defines.

The command SHALL be strictly read-only: it SHALL NOT create any file — **including
`openspec/backlog.json` itself** — SHALL NOT modify or delete any file, SHALL run no git command,
SHALL run no `openspec validate`, and SHALL run no branch guard, in the same exemption
`/ptp:status` and `/ptp:version` hold. It SHALL NOT be wrapped in a `ptp-run-at-model` main run.

The command SHALL accept **no argument and no change selector**. An argument SHALL be reported as
unsupported in a single diagnostic line preceding the header; the backlog view rendered below that
line SHALL be identical to the no-argument rendering — the argument SHALL NOT filter, reorder, or
otherwise alter it — and nothing SHALL be written.

When the backlog document carries no **fatal** validation problem, its output SHALL contain these
sections: a **header** (the file path, the `version`, and the entry
count — or, when the file is absent, a statement that no backlog exists yet naming `/ptp:backlog-add`
as the way entries are added); an **entries** table in canonical ascending-numeric-id order carrying
each entry's id, title, status, `dependsOn`, the unsatisfied subset of `dependsOn` with each
blocker's status, its `changeEpics` links counted by `attribution`, and a flags cell; a **ready set**
section (§ the suppression requirement
below); an **attention** section; a **validation** section listing one row per problem or an explicit
statement that no problems were found; and a **recommendation** line naming the next ptp command.

When a **fatal** validation problem is present, the view SHALL instead render the header, the
validation section naming that problem, and the recommendation line **only** — no entries table, no
ready set, and no attention section — because a fatal problem means nothing further can be computed.
In that header the file path SHALL always be shown, and any value that is uncomputable under the
problem (the `version` and/or the entry count — an unparseable file has neither) SHALL be rendered as
`unavailable` rather than guessed. It SHALL still write nothing.

The attention section SHALL surface every entry holding a `folder-diff-unconfirmed` `changeEpics` id
and every entry holding an undispositioned `attributionWarnings` prefix, and SHALL distinguish all
three `attribution` values, so a provisional or human-vouched link is never presented as an
authoritative one.

#### Scenario: The view runs against a repository with no backlog file

- **WHEN** `/ptp:backlog` runs and `openspec/backlog.json` does not exist
- **THEN** it reports that no backlog exists yet and names how entries are added, and it creates no
  file — the repository still contains no `openspec/backlog.json` afterwards

#### Scenario: The view surfaces provisional change-epic links

- **WHEN** an entry holds a `changeEpics` element whose `attribution` is `folder-diff-unconfirmed`
- **THEN** the attention section names that entry and that link as provisional, distinctly from links
  attributed `terminal-report` or `user-confirmed-reconciliation`

#### Scenario: The view rejects an argument without changing its output

- **WHEN** `/ptp:backlog BK-0003` is invoked
- **THEN** the argument is reported as unsupported, the full backlog view is rendered unchanged, and
  nothing is written

### Requirement: The view withholds the ready set exactly when a runner would refuse to act

`/ptp:backlog` SHALL display a ready set only when the backlog is free of both fatal and structural
validation problems. When any such problem is present, the ready set SHALL be **withheld** and the
defect named in its place, so that the view can never present a ready set that a backlog runner would
refuse to consume.

Two conditions of an otherwise valid file SHALL NOT be reported as defects:

- **An empty backlog** (no entries at all) SHALL be reported as a no-op, naming how entries are added.
- **Zero ready entries while `pending` entries remain** SHALL be reported as **blocked-predecessor
  starvation**, with the unmet dependencies and their blocking entries named: every remaining
  `pending` entry transitively depends on a `blocked` or `in-progress` target. This is the expected
  consequence of a prior halt, not a file defect, and it points the user at unblocking those entries.

Starvation arising from a *structural* cause — a residual cycle, or edges that cannot resolve under
any status assignment — SHALL NOT be reported through this path at all. Every such cause is already a
structural validation problem (`cycle`, `unknown-id`, `self-edge`, `depends-and-rejected`), so the
suppression rule above has already withheld the ready set and named the defect. Consequently, on a
file free of fatal and structural problems, all starvation is blocked-predecessor starvation, and the
two paths can never disagree about whether the file is defective.

#### Scenario: A cycle withholds the ready set

- **WHEN** `/ptp:backlog` runs against a backlog whose `dependsOn` graph contains a cycle
- **THEN** no ready set is displayed, and the cycle is named in its place

#### Scenario: Starvation is reported with its cause classified

- **WHEN** every remaining `pending` entry transitively depends on an entry whose status is `blocked`
- **THEN** the view reports zero ready entries, names the blocking entries, and classifies the cause
  as blocked-predecessor starvation rather than as a file defect

### Requirement: A stale in-progress entry is flagged without asserting a crash

`/ptp:backlog` SHALL flag every entry whose `status` is `in-progress` and whose `runBaseline` is
non-null.

The flag SHALL be worded conditionally and SHALL NOT assert that a crash occurred: a live backlog run
sets `in-progress` and `runBaseline` in a single write **before** its work begins, so a file read
cannot distinguish a running epic from a crashed one, and the command performs no process
inspection. The flag SHALL therefore state that the entry is un-reconciled from a crashed run **only
if no backlog run is currently live**.

The command SHALL NOT offer any affordance that performs, or triggers, reconciliation — doing so
would either make a read-only command write or make it invoke a write command. It SHALL name
`/ptp:backlog-edit` in its recommendation only, in the same way `/ptp:status` recommends a next
command without running it.

#### Scenario: An in-progress entry with a run baseline is flagged conditionally

- **WHEN** an entry has status `in-progress` and a non-null `runBaseline`
- **THEN** the view flags it and states it is un-reconciled from a crashed run only if no backlog run
  is currently live, without asserting that a crash occurred

#### Scenario: The view offers no reconciliation action

- **WHEN** the view flags a stale `in-progress` entry
- **THEN** it names `/ptp:backlog-edit` as the next command and performs no reconciliation, no status
  change, and no write of any kind

### Requirement: This change ships the backlog contract without a writer

This change SHALL ship the backlog schema, its owner skill, and the read-only view **only**. No
command, skill, workflow, or agent introduced or modified by this change SHALL create, modify, or
delete `openspec/backlog.json`, and the repository SHALL NOT contain an `openspec/backlog.json` file
as a result of this change.

Dependency detection, entry creation and editing, status transitions, crash recovery and its
disposition gate, the backlog runner, and the `rounds:` token SHALL NOT be introduced by this change.

#### Scenario: The change is provably writer-free

- **WHEN** the repository is searched for instructions that create, modify, or delete
  `openspec/backlog.json`
- **THEN** the only occurrences are the `ptp-backlog` skill's specification of the IO protocol and the
  on-demand creation rule for future writers — no command, workflow, or agent performs such a write

#### Scenario: No backlog file is committed by this change

- **WHEN** the repository is inspected after this change lands
- **THEN** `openspec/backlog.json` does not exist, and it is created only when a future writer first
  runs
