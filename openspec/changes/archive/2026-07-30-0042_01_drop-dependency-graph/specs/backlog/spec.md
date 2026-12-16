# backlog — delta for 0042_01_drop-dependency-graph

Deletes the epic-dependency feature. Eleven requirements are removed outright because their whole
subject is the dependency graph; **thirteen** are modified because only part of them was.

One of those thirteen — *The backlog status transition table is enforced on every edit* — carries no
dependency prose at all and is modified for a subtractive reason: once *Reviving a cancelled entry is
refused while a dependent has already run* is REMOVED, nothing published would say that
`cancelled` → `pending` is now **unconditional**, since a REMOVED block's Reason text does not survive
into the capability. It gains that one statement, plus a note that the table keeps eight rows
(a guard was deleted, not a row) and that `done` → `cancelled` is no longer justified by what a `done`
entry unblocks.

One requirement is deliberately **not** touched: *This change ships the backlog contract without a
writer*, whose subject is the historical scope of slice `0036_01`. It records what that slice did and
did not ship, in the same way the README's version-history rows do, and rewriting history to match the
present would make it false rather than current.

## REMOVED Requirements

### Requirement: Dependency detection reads a fixed, bounded input set

**Reason**: Dependency detection is deleted in full. With `dependsOn`, `dependencyEvidence`, and
`dependencyRejected` removed from the entry schema there is nothing for a detector to write, so its
bounded input set has no purpose.

**Migration**: None. No backlog writer runs detection after this change. A `backlog.json` written by
an earlier ptp keeps its `dependencyEvidence` values verbatim under `ptp-backlog`'s unrecognized-key
preservation rule; nothing reads them.

### Requirement: Detection evaluates candidate edges in both directions on every add

**Reason**: There are no candidate edges to evaluate in either direction once `dependsOn` is removed.

**Migration**: None. `/ptp:backlog-add` creates exactly one entry and modifies no other entry.

### Requirement: Detection writes are additive only

**Reason**: The additive-only prohibitions govern detection's writes to `dependsOn`,
`dependencyEvidence`, and `dependencyRejected`. All three fields and the detector are deleted.

**Migration**: None.

### Requirement: Every edge detection writes carries evidence provenance

**Reason**: `dependencyEvidence` is removed from the schema, and there are no edges whose provenance
it could record.

**Migration**: None. Existing `dependencyEvidence` maps in a legacy file are preserved as
unrecognized keys and are never read, repaired, or reported.

### Requirement: `dependencyRejected` is consulted on the entry being written to

**Reason**: `dependencyRejected` is removed from the schema, and no automatic write has a write-target
to filter.

**Migration**: None.

### Requirement: Automatic edge writes are refused onto `done` and `in-progress` targets

**Reason**: The target-status filter governs automatic edge writes only, and no automatic edge write
exists after this change.

**Migration**: None. `/ptp:backlog-add` and `/ptp:backlog-edit` each write only the entry the
invocation targets.

### Requirement: The cycle check is evaluated atomically over the complete candidate edge set

**Reason**: There is no candidate edge set and no graph to test for cycles. The `cycle` problem code
is removed alongside it.

**Migration**: None.

### Requirement: Detection reports every entry it modified and every candidate it refused

**Reason**: Detection modifies no entry and refuses no candidate, so the report obligation and its
five refusal grounds (`unknown-id`, `self-edge`, `rejected-by-target`, `target-status`, `cycle`) have
no subject.

**Migration**: None. The report obligations that survive — every field changed, the recovery
disposition applied, the retained `changeEpics` ids — are carried by the modified
`/ptp:backlog-edit` reporting requirement below.

### Requirement: Edit-time re-detection runs after the user's own edits and only when warranted

**Reason**: `/ptp:backlog-edit` runs no detection, so it has no re-detection trigger, no suppression
rule, and no already-present-edge precedence to implement.

**Migration**: None. `/ptp:backlog-edit`'s fixed step order drops from eight steps to seven.

### Requirement: Removing and re-adding a dependency edge settles the rejection and evidence fields

**Reason**: Edge edits are removed from `/ptp:backlog-edit`'s mutation vocabulary along with the three
fields they operated on, so there is no rejection to settle and no evidence to delete.

**Migration**: None. The mutation vocabulary is now field edits (`title` / `description` / `notes`),
status transitions, and recovery dispositions.

### Requirement: Reviving a cancelled entry is refused while a dependent has already run

**Reason**: The refusal's predicate is *"any entry listing this id in `dependsOn`"*, and both of its
bypasses are edge operations. With no dependency graph, no entry can depend on a cancelled one and
there is no ordering inversion to refuse. Row 7 of the transition table (`cancelled` → `pending`)
becomes unconditional, and the guard count drops from four to three.

**Migration**: A user who previously depended on this refusal to catch an out-of-order revival has no
replacement mechanism, by design — the ordering constraint it protected no longer exists. The
permission it also carried, that explicit user edits may target an entry in **any** status including
`done` and `in-progress`, is preserved in the modified `/ptp:backlog-edit` requirement below.

## MODIFIED Requirements

### Requirement: The backlog file has a versioned v1 schema

The backlog document SHALL be a JSON object with exactly two recognized top-level keys: `version`
(an integer, `1` in this version) and `epics` (an array of entry objects, possibly empty).

Each entry object SHALL support exactly these ten recognized fields, in this canonical key
order: `id`, `title`, `description`, `status`, `changeEpics`, `attributionWarnings`, `runBaseline`,
`createdAt`, `updatedAt`, `notes`.

- `id` SHALL be a `BK-NNNN` backlog id.
- `title` SHALL be a non-empty string; `description` and `notes` SHALL be strings.
- `status` SHALL be one of `pending`, `in-progress`, `done`, `blocked`, `cancelled`.
- `changeEpics` SHALL be an array of objects `{ id, attribution }`, where `id` is a 4-digit ptp
  change-epic prefix as a string and `attribution` is exactly one of `terminal-report` (authoritative,
  from a `/ptp:full` terminal report), `folder-diff-unconfirmed` (provisional, inferred from a
  change-folder diff), or `user-confirmed-reconciliation` (a human vouched for the link). Ids SHALL be
  unique within the array.
- `attributionWarnings` SHALL be an array of 4-digit change-epic prefixes as strings.
- `runBaseline` SHALL be either `null` or an array of 4-digit change-epic prefixes as strings.
- `createdAt` and `updatedAt` SHALL each be either `null` or an ISO-8601 UTC instant string — `null`
  being their empty value, so an absent timestamp is never invented.

The fields `dependsOn`, `dependencyEvidence`, and `dependencyRejected` SHALL NOT be recognized fields
of the schema. The schema version SHALL remain `1`: this change **narrows** the recognized field set
rather than widening it, and the version gate exists to stop an older ptp mangling a newer file, so
firing it here would refuse a file every ptp can still read correctly.

An entry in an existing file that carries any of those three names SHALL be handled by the
unrecognized-key rule alone — preserved with its complete value through a read-modify-write, never
reported as a validation problem, and never read by any rule of this capability.

#### Scenario: A hand-written entry carrying every field validates

- **WHEN** a user writes an `openspec/backlog.json` containing `version: 1` and one entry supplying
  all ten recognized fields with values of the specified types
- **THEN** the file is valid and no validation problem is reported

#### Scenario: A legacy entry's dependency fields are preserved and ignored

- **WHEN** a backlog file written by an earlier ptp carries entries with populated `dependsOn`,
  `dependencyEvidence`, and `dependencyRejected`, and a writer modifies an unrelated field
- **THEN** all three keys survive the write with their complete values intact, no validation problem
  is reported for them, and no readiness, ordering, or refusal decision reads them

#### Scenario: A changeEpics element carries provenance rather than a bare id

- **WHEN** a `changeEpics` element is inspected
- **THEN** it is an object carrying both the change-epic `id` and an `attribution` drawn from the
  three-value set, so an inferred or human-vouched link can never be mistaken for one that came from
  a `/ptp:full` terminal report

### Requirement: Reading is tolerant and writing is canonical

Reading the backlog SHALL be tolerant so the file stays hand-editable. Exactly three entry fields —
`id`, `title`, and `status` — SHALL be required; every other recognized field MAY be absent and SHALL
be supplied **in memory only** with its empty value (`""` for strings, `[]` for arrays, `null` for
`runBaseline`, `createdAt`, and `updatedAt`). An absent required field SHALL be reported as a
validation problem and SHALL NOT be defaulted.

A present field of the wrong type, an out-of-enum `status`, or a malformed `id`, `attribution`, or
change-epic prefix SHALL be reported as a validation problem and SHALL NOT be coerced to a valid
value.

Writing SHALL be canonical, so that the same logical state always serializes to the same bytes: every
recognized field emitted in the canonical key order including empty ones; `epics` sorted by ascending
**numeric** id; `attributionWarnings` and a non-null `runBaseline` sorted ascending numerically;
`changeEpics` sorted by ascending numeric change-epic `id`.

Because a writer may proceed past a `malformed-entry` on a non-`id` field, an identifier with no
numeric part MAY reach serialization in any identifier-bearing collection — the id arrays
(`attributionWarnings`, `runBaseline`) and the `changeEpics` elements' `id`. In every one of them
numeric ordering SHALL apply to the well-formed values only; every malformed value SHALL be preserved
as-is and emitted **after** them, ordered ascending by Unicode code point, so the ordering is total
and the offending value is neither dropped nor coerced.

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

### Requirement: Validation reports a fixed problem vocabulary and never repairs

Backlog validation SHALL be a pure function that returns an ordered list of problems and SHALL NOT
repair, coerce, or write anything.

It SHALL report each of these problems under exactly these five codes, and SHALL define no sixth:

| Code | Class | Condition |
|---|---|---|
| `unparseable-file` | fatal | the file is not valid JSON |
| `unsupported-version` | fatal | `version` is an integer greater than the supported version |
| `malformed-file` | fatal | the document parses but is not an object, or `version` is absent / non-integer / less than 1, or `epics` is absent or not an array |
| `duplicate-id` | structural | the same `id` appears on more than one entry |
| `malformed-entry` | structural | a required field is absent, a field has the wrong type, `title` is present but empty, `status` is out of enum, an `id` / `attribution` / change-epic prefix is malformed, a non-null `createdAt` / `updatedAt` is not an ISO-8601 UTC instant, or a `changeEpics` `id` is duplicated within the entry |

The codes `unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` SHALL NOT exist. Their only
inputs were `dependsOn`, `dependencyRejected`, and the keys of `dependencyEvidence`, all three of
which the schema no longer recognizes, so no document state can raise one.

A **fatal** problem SHALL mean nothing further can be computed: no entries are rendered, no ready set
is computed, and no id is allocated. A **structural** problem SHALL leave individual entries
renderable while making the **id space** or an **individual entry's own data** untrustworthy, and
SHALL withhold the ready set. Withholding SHALL be understood as load-bearing rather than vestigial:
`duplicate-id` leaves undefined which entry heads the ascending-id order that is now the whole
ready-set order, and a `malformed-entry` on an out-of-enum `status` leaves unreadable the `status`
that is now the whole readiness predicate.

A writer SHALL refuse to write past any **fatal** problem, and past exactly two structural problems —
a `malformed-entry` on an entry's **`id`**, and `duplicate-id` — because canonical numeric ordering
and `BK-NNNN` allocation are both undefined over an id that will not parse or that names two entries.
A writer SHALL NOT refuse over the one remaining structural case, a `malformed-entry` on a non-`id`
field, because `/ptp:backlog-edit` is the tool that repairs it and refusing there would make a
defective backlog unrepairable through ptp. That single case SHALL be named **the writer-eligible
structural defect**, in the singular, wherever this capability refers to it; the phrase "the five
writer-eligible structural defects" SHALL NOT survive anywhere.

#### Scenario: The vocabulary has exactly five codes

- **WHEN** the validator's problem vocabulary is enumerated
- **THEN** it contains exactly `unparseable-file`, `unsupported-version`, `malformed-file`,
  `duplicate-id`, and `malformed-entry`, and no graph-shaped code

#### Scenario: An out-of-enum status withholds the ready set without stopping the repair

- **WHEN** one entry's `status` is out of enum and a user runs `/ptp:backlog-edit` to repair it
- **THEN** a `malformed-entry` problem is reported, the ready set is withheld, the entries still
  render individually, and the repairing write is permitted because that defect is the
  writer-eligible structural defect

#### Scenario: Validation never modifies the file

- **WHEN** validation runs over a backlog file containing any combination of problems
- **THEN** the file's bytes are unchanged and no problem is auto-corrected

### Requirement: The ready set and its deterministic order are defined once

The `ptp-backlog` skill SHALL define the ready set and its order, and any backlog runner SHALL
reference that definition rather than restating it.

An entry SHALL be **ready** when its `status` is `pending`. The ready set SHALL be the `pending`
entries, ordered by **ascending numeric** backlog id. There SHALL be no dependency predicate, no
satisfaction table over another entry's status, and **no topological pass**.

The definition SHALL NOT be described as a relaxed dependency filter, and SHALL NOT be described as a
dependency conjunct that is evaluated and vacuously satisfied over an empty edge set. The dependency
clause is deleted, and the fields it read are not materialized, so there is no graph to read and the
id order is the whole order.

No `priority` field SHALL exist, and ordering SHALL read only materialized fields, so that for any
given saved file the ready set and its order are fully deterministic. The observable order SHALL be
unchanged from the previous definition, whose topological pass never constrained the order **within**
a ready set — every member already had all predecessors satisfied — leaving the ascending-numeric-id
tie-break as the entire visible order.

#### Scenario: Every pending entry is ready

- **WHEN** the backlog holds `BK-0001` `pending`, `BK-0002` `blocked`, `BK-0003` `pending`, and
  `BK-0004` `done`
- **THEN** the ready set is exactly `BK-0001`, `BK-0003`, in that order

#### Scenario: A blocked entry blocks nothing but itself

- **WHEN** `BK-0002` has status `blocked` and `BK-0003` is `pending`
- **THEN** `BK-0003` is in the ready set, and no entry is reported as its unmet dependency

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
each entry's id, title, status, its `changeEpics` links counted by `attribution`, and a flags cell; a
**ready set** section (§ the suppression requirement
below); an **attention** section; a **validation** section listing one row per problem or an explicit
statement that no problems were found; and a **recommendation** line naming the next ptp command.

The entries table SHALL carry **no** `dependsOn` cell and **no** unsatisfied-blockers cell. It SHALL
NOT render an empty or placeholder cell in their place, since a column implying a dependency notion
the backlog no longer has would be worse than its absence.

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

#### Scenario: The entries table has no dependency columns

- **WHEN** the entries table is rendered for a backlog holding several entries
- **THEN** each row carries id, title, status, `changeEpics` counted by attribution, and flags, and
  no cell names a dependency or an unsatisfied blocker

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

One condition of an otherwise valid file SHALL NOT be reported as a defect: **an empty backlog** (no
entries at all) SHALL be reported as a no-op, naming how entries are added.

**Blocked-predecessor starvation SHALL NOT be reported, defined, or named**, and neither SHALL
structural starvation. On a file free of fatal and structural problems the ready set is exactly the
`pending` entries, so an empty ready set means no `pending` entry remains — there is no state in
which the ready set is empty while `pending` entries wait on something. Both starvation conditions
are therefore unsatisfiable rather than merely rare, and retaining either would leave the view
describing a state it can never render.

#### Scenario: A structural problem withholds the ready set

- **WHEN** `/ptp:backlog` runs against a backlog holding a duplicate id
- **THEN** no ready set is displayed, and the duplicate is named in its place

#### Scenario: An empty ready set means no pending entries remain

- **WHEN** the backlog validates cleanly and no entry has status `pending`
- **THEN** the ready set section reports zero ready entries without classifying any starvation cause,
  because no `pending` entry can be waiting on anything

#### Scenario: An empty backlog is a no-op rather than a defect

- **WHEN** `/ptp:backlog` runs against a valid backlog holding no entries
- **THEN** it reports the empty backlog as a no-op and names how entries are added

### Requirement: `/ptp:backlog-add` creates one backlog entry from a free-text request

`commands/backlog-add.md` SHALL provide a thin `/ptp:backlog-add` entry point that takes a free-text
epic request and creates exactly one new entry in the backlog file, delegating all methodology to the
`ptp-backlog` skill. The command SHALL NOT restate the schema, the file IO protocol, the id
allocation algorithm, or the validation rules — all of which the `ptp-backlog` skill owns.

The command SHALL run **no dependency detection**, SHALL propose no edge in either direction, and
SHALL modify **no entry other than the one it creates**. It SHALL carry no detection step, no
detection report section, and no statement about entries it had to compare against.

The command SHALL be **autonomous**: it SHALL NOT ask the user clarifying questions, SHALL NOT use
AskUserQuestion, and SHALL NOT pause for approval. Where the request is ambiguous the command SHALL
pick the most reasonable interpretation and proceed.

In the outer session, and in this order, the command SHALL: (1) parse and strip an optional
per-invocation `model:<model>.<effort>` override token per `ptp-run-at-model`, refusing and stopping
on an invalid or duplicated candidate **before** the branch guard is evaluated and before any main
run is started; (1a) require the request text remaining after that token is stripped to be non-empty,
and otherwise STOP in the outer session — before the branch guard and before any main run — reporting
that a free-text epic request is required, since an invocation such as `/ptp:backlog-add
model:opus.high` leaves nothing to compose an entry from and the schema requires a non-empty `title`.
The command SHALL NOT invent an epic to fill an empty request; and (2) run the `ptp-branch-guard`
preamble, deriving the feature-branch name from a
≤5-kebab-word summary of the request when HEAD is the base branch, since no change id exists for a
backlog add. The remaining work SHALL run as one `ptp-run-at-model` main run at the `opus.high`
target, or at the valid `model:` override when one was supplied.

Before allocating an id or writing anything, the command SHALL read and validate the backlog file
through the `ptp-backlog` skill. When the file is absent it SHALL be read as the in-memory empty
backlog and SHALL NOT be created at that point; it SHALL be created on demand by this operation's
single whole-file write, per the skill's creation rule.

Whether a validation problem stops the add SHALL follow the **writer-eligibility rule**, not a
stricter rule of this command's own. The command SHALL STOP — naming the defect, allocating no id, and
writing nothing to the backlog file — on any **fatal** problem and on the two id-space structural
problems (`duplicate-id`, and a `malformed-entry` on an entry's `id`). It SHALL NOT stop on **the
writer-eligible structural defect** — a `malformed-entry` on a non-`id` field — because refusing there
would make a defective backlog unrepairable through ptp. When the add proceeds over it, the command
SHALL create the entry, SHALL report the defect, and SHALL name `/ptp:backlog-edit` as the repair
path.

The STOP guarantee SHALL be scoped to the backlog file: the outer-session `ptp-branch-guard`
preamble runs before the
main run and MAY already have cut a feature branch, which is repository preparation rather than a
backlog mutation, and the command SHALL NOT be described as having left the repository untouched.

The entry SHALL be composed carrying: an id allocated by the `ptp-backlog` skill's id allocation; a
`title` that is a short derived label of **one to eight words** — non-empty, since a present-but-empty
`title` is a `malformed-entry` and the composed entry SHALL satisfy the schema it is written under; a
`description` carrying the user's request text substantively verbatim, because that text is what
`/ptp:full` later receives as its free-text request; `status` `pending`; empty `changeEpics` and
`attributionWarnings`; a null `runBaseline`; an empty `notes`; and `createdAt` and `updatedAt` set to
the same current UTC ISO-8601 instant. The command SHALL NOT paraphrase the request into its own
words in `description`. The composed entry SHALL be the entry that is persisted, in **one** whole-file
write.

After reporting, the command SHALL STOP. It SHALL NOT invoke or chain `/ptp:backlog-run`,
`/ptp:plan`, `/ptp:full`, or any implementation step, SHALL NOT commit, and SHALL NOT archive.

#### Scenario: A free-text request produces one pending entry

- **WHEN** a user runs `/ptp:backlog-add "<free-text epic request>"` against a valid backlog file
- **THEN** exactly one new entry is created with an allocated id, `status: "pending"`, and a
  `description` carrying the request text substantively verbatim, and no clarifying question is asked

#### Scenario: No other entry is touched

- **WHEN** `/ptp:backlog-add` runs against a backlog already holding several entries
- **THEN** the single whole-file write changes only the new entry, no other entry's `updatedAt` is
  bumped, and the report describes no detection, no candidate edge, and no comparison against
  existing entries

#### Scenario: An absent backlog file is created on demand

- **WHEN** `/ptp:backlog-add` runs and the backlog file does not exist
- **THEN** the file is created per the `ptp-backlog` skill's creation rule and the new entry is its
  first entry

#### Scenario: A file whose id space is undefined stops the add

- **WHEN** the backlog file is unparseable, carries an unsupported `version`, is malformed at the top
  level, holds a duplicate id, or holds an entry whose `id` itself is malformed
- **THEN** the command STOPs naming the defect, allocates no id, and writes nothing

#### Scenario: The writer-eligible structural defect does not stop the add

- **WHEN** the backlog file's id space is sound but an existing entry carries a `malformed-entry` on a
  non-`id` field — a present-but-empty `title`, a `description` that is not a string, or an
  out-of-enum `status`
- **THEN** the add is not stopped, the entry is created, the `malformed-entry` is reported, and the
  report names `/ptp:backlog-edit` as the repair path

#### Scenario: An empty request refuses before the branch guard

- **WHEN** `/ptp:backlog-add` is invoked with no argument, or with an argument that is empty once a
  valid `model:` token is stripped
- **THEN** the command STOPs in the outer session before the branch guard and before any main run,
  reporting that a free-text epic request is required, and no entry is invented

#### Scenario: An invalid model token refuses before the branch guard

- **WHEN** the argument text carries a `model:`-prefixed candidate with an invalid model or effort, or
  carries more than one candidate
- **THEN** the command refuses and stops in the outer session before the branch guard is evaluated and
  before any main run is started, reporting the offending candidates

### Requirement: README documents `/ptp:backlog-add`

The README SHALL document `/ptp:backlog-add` in both its command catalog and its Quick-reference
card, each in the format its own location already uses: the command catalog in the established
bold-command + em-dash prose format, and the Quick-reference card in that card's existing
arrow-and-comment column format. The entry
SHALL state that the command takes a free-text epic request, creates one backlog entry, and is
autonomous. It SHALL NOT state that the command runs dependency detection, writes edges, or modifies
any entry other than the one it creates.

The plugin manifests SHALL remain command-free: `/ptp:backlog-add` SHALL be discovered from
`commands/backlog-add.md` by the plugin's auto-discovery mechanism, and SHALL NOT be added to any
manifest command list.

#### Scenario: The command appears in both README locations

- **WHEN** a reader looks for `/ptp:backlog-add` in the README
- **THEN** it appears in the command catalog and in the Quick-reference card, in the same format as
  the surrounding entries, and neither mentions dependency detection

#### Scenario: The manifests gain no command entry

- **WHEN** `commands/backlog-add.md` is added
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` gain no command list
  entry for it

### Requirement: /ptp:backlog-edit edits exactly one backlog entry in exactly one write

`/ptp:backlog-edit` SHALL accept a required first positional backlog id followed by a free-text edit
instruction, and SHALL **directly target** exactly one entry per invocation. A missing positional id,
a positional id absent from the backlog file, or more than one positional id SHALL be refused. The
invocation SHALL modify **no entry other than its target**. Backlog ids SHALL NOT be routed through
`ptp-change-selector`, whose `epic:` / `story:` grammar addresses change folders only.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model` (an invalid or duplicated candidate STOPs
before the guard and before any spawn); require both a positional backlog id and a **non-empty edit
instruction** in the text remaining after that token is stripped, and otherwise STOP in the outer
session — before the branch guard and before any main run — reporting what is missing, mirroring
`/ptp:backlog-add`'s empty-request STOP; run the `ptp-branch-guard` preamble;
then start exactly one
`ptp-run-at-model` main run at the resolved target, defaulting to `opus.high`, whose prompt states
that the main run's own branch-guard check is a no-op and that it must not launch `ptp-branch-prep`.
The main run SHALL start no further main run.

The command SHALL run the following **seven** steps in this fixed order: (1) read and validate the
whole file through the `ptp-backlog` validator and STOP exactly where that validator obliges a writer
to STOP — on any **fatal** problem, on `duplicate-id`, and on a `malformed-entry` on an entry's `id` —
while **proceeding** over **the writer-eligible structural defect** (a `malformed-entry` on a
non-`id` field), which the validator explicitly declines to refuse over so that a defective backlog
stays repairable through ptp. `/ptp:backlog-edit` is the command that performs those repairs, so a
STOP there would make them unreachable. Every outstanding structural problem SHALL be named in the
report; (2) resolve the target entry; (3) classify the instruction into a mutation set drawn from
exactly **three** classes — **field edits** (`title` / `description` / `notes`), a **status
transition**, and a **recovery disposition**; (4) check any requested status change against the
transition table **first** — refusing a no-op write, a row absent from the table, and every
runner-only row there, naming the row and its performer, so that an illegal request is never instead
answered with an availability table it cannot satisfy — and then apply the recovery gate whenever the
target's status is `in-progress` and the instruction would change **its status**, reconciling first
when the entry is stale and evaluating the gate on the entry's existing holdings alone when
`runBaseline` is null; an edit touching only fields of an `in-progress` entry is not recovery-gated;
(5) apply the user's own field and status edits; (6) perform **one** whole-file read-modify-write
carrying every mutation of the invocation, including every `runBaseline` clear; (7) report.

There SHALL be no edge-edit mutation class, no dependency re-detection step, and no
already-present-edge precedence rule.

Explicit user edits SHALL be permitted against an entry in **any** status, `done` and `in-progress`
included; on a `done` target such an edit documents history rather than schedules work. This
permission SHALL be stated rather than left to be inferred from the transition table, which speaks
only to `status`.

An instruction that resolves to no recognizable mutation SHALL be refused. If any step refuses,
nothing SHALL be written to the backlog file. That guarantee SHALL be scoped to
`openspec/backlog.json`: the outer-session `ptp-branch-guard` preamble runs before the main run and
MAY already have cut a feature branch, and the command SHALL NOT be described as having left the
repository untouched. The command SHALL be autonomous — it SHALL NOT ask clarifying questions;
where an instruction is ambiguous in a way that could defeat a guard it SHALL refuse and print what
is available instead.

#### Scenario: An empty edit instruction refuses before the branch guard

- **WHEN** `/ptp:backlog-edit` is invoked with a backlog id but no edit instruction, or with an
  instruction that is empty once a valid `model:` token is stripped
- **THEN** the command STOPs in the outer session before the branch guard and before any main run,
  reporting that an edit instruction is required, and no mutation is invented

#### Scenario: An edge instruction resolves to no mutation

- **WHEN** an instruction asks to add or remove a dependency between two backlog entries
- **THEN** the command refuses it as an unrecognized mutation, because the three mutation classes are
  field edits, status transitions, and recovery dispositions, and writes nothing

#### Scenario: An unknown backlog id is refused

- **WHEN** `/ptp:backlog-edit` is invoked with an id that no entry in the backlog file carries
- **THEN** it refuses, lists the valid ids, and writes nothing

#### Scenario: Every mutation of one invocation lands in a single write

- **WHEN** one invocation changes a field, applies a disposition, and clears `runBaseline`
- **THEN** all of those changes are persisted by exactly one whole-file write, and a refusal at any
  step leaves the file byte-unchanged

#### Scenario: A writer-fatal defect stops the edit

- **WHEN** the backlog file is unparseable, carries an unsupported `version`, holds a duplicate id,
  or holds a `malformed-entry` on an entry's `id`
- **THEN** the command STOPs naming the defect and writes nothing

#### Scenario: The writer-eligible structural defect does not stop the edit that would repair it

- **WHEN** the backlog file contains a `malformed-entry` on a non-`id` field
- **THEN** the command proceeds, because the validator declines to refuse a writer over it so the file
  stays repairable, the user's edit is applied in the single write, and the report names every
  outstanding structural problem

### Requirement: The backlog status transition table is enforced on every edit

`/ptp:backlog-edit` SHALL permit only the user-performed rows of the status transition table:
`in-progress` → `blocked` | `pending` via the recovery gate, `blocked` → `pending`, any →
`cancelled`, and `cancelled` → `pending`.

`cancelled` → `pending` SHALL be **unconditional**. The revival refusal that previously gated it was
keyed on entries listing the target in `dependsOn`, and both of its bypasses were edge operations;
with no dependency graph no entry can depend on a cancelled one, so there is no ordering inversion to
refuse. This SHALL be stated rather than left to be inferred from the mere absence of a refusal
requirement, so the row's unconditionality is a published fact of this capability and not something a
reader has to reconstruct from what a previous version used to say.

It SHALL refuse every runner-only row — `pending` → `in-progress`, `in-progress` → `done`, and
`in-progress` → `blocked` other than as a recovery disposition — naming the row and its performer.
It SHALL refuse every transition absent from the table, including `done` → `pending`, `done` →
`in-progress`, `cancelled` → `done`, `cancelled` → `blocked`, and `pending` → `done`.

The table contains row 8, `blocked` → `done`, performed only by
`/ptp:backlog-continue` and only as the direct, same-invocation result of that command's own
bare-flow `/ptp:review-full` → `/ptp:archive` sequence converging for every change-epic prefix
recorded in the entry's `changeEpics`. Row 8 grants `/ptp:backlog-edit` **no new capability**:
`/ptp:backlog-edit` SHALL continue to refuse `blocked` → `done` unconditionally in every case, since
it has no review-full/archive machinery of its own capable of satisfying row 8's condition — it can
never be the performer of that row. `/ptp:backlog-edit` SHALL therefore keep `blocked` → `done` in
its own refusal enumeration above, naming it as row 8 (owned by `/ptp:backlog-continue`) rather than
as a transition absent from the table.

The table SHALL retain **eight** rows with their existing numbers: deleting the revival refusal
removes a **guard**, not a row, so no row is renumbered and every citation of "row 8" stays correct.

`done` → `cancelled` SHALL be permitted and unconditional: the table's "any → `cancelled`" row names
`blocked` and stale `in-progress` as its only gated sources. That permission SHALL NOT be justified
by any claim about what a `done` entry does or does not unblock, there being nothing to unblock.

A requested status write that would leave the status unchanged SHALL be refused as a no-op rather
than reported as success.

#### Scenario: A runner-only transition is refused

- **WHEN** an edit requests `pending` → `in-progress` or `in-progress` → `done`
- **THEN** the command refuses, naming the transition table row and stating that `/ptp:backlog-run`
  performs it

#### Scenario: Reviving a cancelled entry is never refused

- **WHEN** an edit requests `cancelled` → `pending` on an entry while other entries are `in-progress`
  or `done`
- **THEN** the transition is permitted with no refusal, no bypass, and no acknowledgement, because no
  entry can depend on a cancelled one

#### Scenario: Transition legality is checked before the recovery gate

- **WHEN** an edit asks to mark a **stale** `in-progress` entry `done`
- **THEN** the refusal names the illegal transition and the never-`done` rule, and does **not**
  instead print the availability table, because no disposition could satisfy the request

#### Scenario: A transition absent from the table is refused

- **WHEN** an edit requests `done` → `pending`
- **THEN** the command refuses, because no such row exists

#### Scenario: `/ptp:backlog-edit` still refuses `blocked → done` after row 8 lands

- **WHEN** a user instructs `/ptp:backlog-edit <id>` to set a `blocked` entry's status to `done`,
  even after `/ptp:backlog-continue` (row 8) exists
- **THEN** the command refuses, naming the transition as row 8, owned exclusively by
  `/ptp:backlog-continue` — `/ptp:backlog-edit` itself can never satisfy row 8's condition and grants
  itself no new capability from its addition

### Requirement: Cancelling a blocked or stale in-progress entry carries the same guard

Cancelling a `pending` entry, or a `done` entry, SHALL be unconditional.

Cancelling a `blocked` entry SHALL require the identical acknowledgement that a `blocked` → `pending`
reset requires, because a `blocked` entry is the residue of a halted `/ptp:full` whose slices may sit
applied but unreviewed on the branch — and its retained `changeEpics` ids are the only record of which
change folders hold that code. Abandoning the epic without acknowledging that those slices were
resolved would discard that record's only reader. The retained `changeEpics` and
`attributionWarnings` SHALL survive the cancellation unchanged, and no `runBaseline` step is
performed.

Cancelling a stale `in-progress` entry SHALL require the identical acknowledgement that a `blocked` →
`pending` reset requires, and SHALL additionally run the full recovery machinery — reconcile
against `runBaseline`, require a disposition from the availability table, and **clear `runBaseline`
in the same write**. The clear is mandatory because `cancelled` is terminal and `/ptp:backlog-run`
never takes a `cancelled` entry, so a baseline left set could never be cleared by any later writer.

When the post-reconciliation state falls on the availability table's ungated first row — no
`changeEpics` ids and no `attributionWarnings` — **no disposition SHALL be required and none SHALL be
offered**, because there is nothing to claim, disown, re-run, promote, or dismiss. The cancellation
SHALL proceed on the acknowledgement alone and SHALL still clear `runBaseline` in the same write. An
entry SHALL never be uncancellable for want of a disposition the table does not offer it.

In a cancellation edit the disposition SHALL govern the `changeEpics` outcome while the cancellation
governs the status, and **`rerun anyway` SHALL NOT be offered**, because it asserts an intent to redo
the work that the cancellation abandons.

#### Scenario: Cancelling a blocked entry without acknowledgement is refused

- **WHEN** a `blocked` entry is cancelled without the acknowledgement
- **THEN** the command refuses, on the same ground as an unacknowledged reset

#### Scenario: Cancelling a stale entry without the acknowledgement is refused

- **WHEN** a stale `in-progress` entry is cancelled with a valid disposition but no acknowledgement
- **THEN** the command refuses, on the same ground as an unacknowledged reset, and writes nothing

#### Scenario: An empty stale entry can still be cancelled

- **WHEN** a stale `in-progress` entry whose reconciliation yields no `changeEpics` ids and no
  `attributionWarnings` is cancelled with the acknowledgement
- **THEN** the cancellation succeeds without a disposition, and `runBaseline` is null in the same
  write

#### Scenario: Cancelling a stale entry clears the baseline

- **WHEN** a stale `in-progress` entry is cancelled with a valid disposition and acknowledgement
- **THEN** the entry ends `cancelled` with `runBaseline` null in the same write

### Requirement: Recovery never yields done

No recovery path, disposition, or combination of dispositions SHALL set an entry's status to `done`.
An instruction requesting it SHALL be refused with the reason, never silently downgraded.

The reason SHALL be stated: `done` means every slice landed in `processed`, which requires
code-review convergence, and `ptp-review-loop` writes review-convergence markers for
`kind ∈ {brainstorm, artifact, prd}` and none for `kind = code` — so no durable artifact can prove
convergence after a crash, and no inspection of the recovered folders can establish it. A
wrongly-`done` epic would record shipped work that was never reviewed, and `/ptp:backlog` and
`/ptp:backlog-continue` would both stop offering the entry as work a human still needs to finish.

A durable code-review-convergence marker SHALL be recorded as the v2 seam that would make an
evidence-based `accept` disposition possible.

#### Scenario: An accept-style recovery is refused

- **WHEN** an edit asks to mark a recovered stale entry `done`
- **THEN** the command refuses, citing the absence of a durable code-review marker

#### Scenario: Claim lands on blocked, not done

- **WHEN** the user claims the recovered folders as this epic's work
- **THEN** the entry's status becomes `blocked` and the user is told to re-run the epic explicitly

### Requirement: /ptp:backlog-edit reports every change and is documented in the README

The terminal report SHALL name: the entry edited and every field changed; the recovered prefixes, the
disposition applied, and the resulting attribution of each id; the retained `changeEpics` ids and the
acknowledgement recorded for the reset and cancellation guards; the duplication acknowledgement for
**rerun anyway**; and every outstanding structural problem. On any refusal it SHALL state the reason
and what is available instead. A refusal SHALL never be relayed as success.

The report SHALL NOT contain a "whether detection ran" line, a modified-other-entries section, or a
refused-candidate-edge list, none of which have a subject after dependency detection is removed.

`README.md` SHALL carry a `/ptp:backlog-edit` entry in the command catalog and a line in the
Quick-reference card, in the established bold-command + em-dash format, per the `plugin-docs`
obligation for any new command. That entry SHALL NOT describe dependency-edge editing or a revival
refusal keyed on dependents. The plugin manifests SHALL remain command-free.

#### Scenario: A refusal is not reported as success

- **WHEN** the edit refuses at the recovery gate
- **THEN** the terminal result is a refusal naming the offered dispositions, not a success report

#### Scenario: The report names only the target entry

- **WHEN** a successful edit completes
- **THEN** the report names the target entry and every field changed on it, and names no other
  modified entry, because the invocation modified none
