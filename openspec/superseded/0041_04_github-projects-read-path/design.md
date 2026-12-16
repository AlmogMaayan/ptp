# Design — `0041_04_github-projects-read-path`

The substance behind `proposal.md > Design`. Four things are settled here and nowhere else: the
**field-mapping contract** (the thirteen field slots → a Projects v2 board, **ten of them mapped and three
deliberately unmapped**), this backend's **capability declaration `dependencyTracking: false`** with the
ready-set computation that follows from it, the **`BK-NNNN` allocation algorithm over board items with no
persisted counter**, and **timestamp reconciliation** against the board's own stamps. The read
implementation and the nine problem codes' board-shaped conditions follow from them.

Source: `openspec/changes/0041_04_github-projects-read-path/brainstorm.md`.

## 0. Where this lands, and why

`ptp-backlog` (`skills/ptp-backlog/SKILL.md`) stays the owner of the entry model, the nine problem
codes, the fatal/structural split, writer eligibility, the transition table, and the ready set. **This
slice amends none of them.** It adds a *mapping* from that contract onto a store that is not a file,
plus the board-shaped *conditions* under which the existing codes fire.

The mapping lands in a **new `0041_02` backend store skill**,
`skills/ptp-backlog-store-github-projects/SKILL.md` — the sibling file `0041_02` says `0041_03`–`0041_05`
add next to `ptp-backlog-store-local-files`, named for the same `ptp-backlog-store-<backend>` convention.
It is **not** `0041_03`'s `ptp-github-projects-mcp`, which is deliberately transport-only (see §7).
`0041_05` adds the write half — the `write-document` primitive — to the same file, which is why this slice
ships `read-document` and no `write-document` at all: an unshipped write path is then a *missing
primitive*, not merely a refusal that could be bypassed.

The edit to `ptp-backlog` itself is exactly **one**, additive and restating no rule: **two rows** in
`0041_02`'s backend registry (`global-github-projects` and `custom-github-projects`, both → this store skill).

**And the confinement rule cuts the other way too, which is easy to miss.** `0041_02` does not only say the
registry is the one mapping site — it says *"no skill SHALL name a backend except `ptp-backlog` in that
registry table and a backend skill identifying **itself**… Naming a backend anywhere else, **including one
skill naming another**, SHALL NOT occur."* A `backlog.system` value names the backend the registry maps it to,
so **the new store skill may not mention `local-files` either** — not as a contrast, not as a "only that one
keeps dependencies" aside. Every contrast this design draws against `local-files` (§1.3a, §1.6, §1.7's
ready-set table) is therefore drawn **against the capability** if it reaches the skill at all: *"a backend
declaring `dependencyTracking: true`"*, *"the core's other `ready-set` definition"*. §1.7's contrast table does
**not** reach it — for a second and independent reason, `0041_02` reserving the ready-set definition to the core
(task 2.6) — so it stays a design artifact. The comparison stays intact; only
the sibling's name is dropped. This design, `proposal.md`, the spec deltas, and `tasks.md` are change
artifacts rather than skills and name `local-files` freely; `tasks.md`'s confinement invariant and its task
11.2b grep are what hold the line in the file that ships.

**An earlier draft also added a named cross-reference line** in `ptp-backlog`'s *Problem codes* section
pointing at this backend's *Fatal-condition mapping*. It is **dropped**, for a reason worth recording so it is
not reintroduced: `0041_02`'s task 7.4 verifies that `ptp-backlog-store` hits appear only in
`ptp-backlog`'s **registry table**, the backend skill itself, and `README.md`'s skills table — the *table*,
not the file — so a backend name elsewhere in `ptp-backlog` fails that check, and the generous "anywhere in
`ptp-backlog`" reading an earlier draft asserted is not what the source says. The line is also **redundant**:
`0041_02` already points the three fatal rows' `Condition` cells at *the resolved backend's*
*Fatal-condition mapping* generically, with no backend name, so a reader is already routed there. Dropping it
costs nothing and needs no fifth amendment.

### Why a new spec capability, plus one narrow modification

The delta is in two parts: `specs/backlog-github-projects/spec.md`, an ADDED capability carrying
everything backend-scoped, and `specs/backlog/spec.md`, a **single MODIFIED requirement** —
*"`/ptp:backlog` renders a read-only view of the backlog"*.

**Why the modification is unavoidable.** That requirement is unconditional today: the header carries "the
file path", and its fatal-rendering clause says "In that header the file path SHALL always be shown". A new
capability cannot override an existing SHALL — requirements are conjunctive, so an ADDED requirement saying
the header names a board and an existing one saying it always names a file path are simply in conflict, and
the conflict would survive archiving. So the header's **store identity** is generalized in place, in the one
capability that owns the view, and the board's *particular* identity stays in the new capability. Nothing
else in that requirement changes: same six sections, same fatal rendering, same argument handling, same
attention rules, same read-only posture (extended to say the same posture holds against a non-file store).

**The four consequential edits, named exhaustively**, so "nothing else changes" is checkable rather than
asserted — the count is stated because the list is the checkable artifact, and (c) and (d) are consequences
of (a) rather than independent rule changes, which is why an earlier draft counted only two: (a) every
occurrence of the header's *file path* becomes the **resolved store's identity** — in
the normal rendering, in the "no backlog yet" clause, and in the fatal rendering's "always shown" clause —
plus the one new paragraph stating that store identity is the only backend-dependent part of the header;
(b) the read-only posture gains one sentence extending it to a non-file store; (c) one **explanatory**
phrase in the fatal-rendering clause is generalized with it — "an unparseable **file** has neither" becomes
"an unparseable **store** has neither" — a terminology consequence of (a) rather than a rule change, since
leaving it would have the same clause name a file in the very sentence whose subject is now the resolved
store; and (d) that same new paragraph carries **one further sentence**, disclosed here rather than slipped
in: it says the clause does **not** close the header, so another capability may specify an additional header
line of its own and that line is governed by *that* capability. Without it, "store identity is the only
backend-dependent part of the header" would flatly contradict `0041_03`'s **preflight verdict line** — a
GitHub-only, therefore backend-dependent, line that `0041_03` already places in this very header. Two
conjunctive SHALLs would then conflict, which is the exact hazard this whole section exists to avoid, so the
sentence is a **necessary** part of the same narrow edit rather than an extra rule. Alongside those, **one
existing scenario is re-scoped and one is added**: *The view runs against a repository with no backlog file*
has its `WHEN` narrowed to "under the `local-files` backend", because the clause it exercises
(`openspec/backlog.json` being absent) is only meaningful on that backend once the header is
backend-dependent; and a new scenario covers a non-file store's header. Every other clause and every other
existing scenario stays byte-identical.

**Why that does not reintroduce the overwrite hazard.** It was checked rather than assumed: no sibling
slice's delta touches that requirement — `0041_02` MODIFIES seven *other* `backlog` requirements and
`0041_05`'s `backlog` delta is **ADDED-only** — so this slice is the uncontested owner of this one edit.

Everything else stays in the new capability, for two reasons, the second decisive:

1. Every requirement here is conditional on `backlog.system` resolving to **either GitHub value**
   (`global-github-projects` or `custom-github-projects`); under the default `local-files` system they say
   nothing. Folding them into `backlog` would make that capability's requirements true only sometimes.
   (Note the value names: there is no bare `github-projects` and no `file` value — `0041_01`'s domain is
   `local-files` / `global-github-projects` / `custom-github-projects`, which is what task 11.7 greps for.)
2. `backlog` is already the most contended capability in this epic. `0041_02`'s delta MODIFIES **seven** of
   its requirements (*A single canonical skill owns the backlog file contract*, *Reading is tolerant and
   writing is canonical*, *The schema version gate refuses in both directions*, *Whole-file
   read-modify-write IO…*, *Backlog ids are backlog-native, file-derived…*, *Validation reports a fixed
   problem vocabulary and never repairs*, and — added by its amendment — *The ready set and its deterministic
   order are defined once*) and ADDS four more, while `0041_05` adds a further **thirteen**. The counts are
   re-read from the siblings' current deltas rather than carried from an earlier draft, which had six and
   nine. Two concurrent slices
   each emitting a MODIFIED version of one requirement validate individually and then silently overwrite
   each other at archive time. Adding a separate, backend-scoped capability is the only shape that cannot
   lose a sibling's edit — and it is why the modification above is held to the **one** clause that is in
   genuine conflict (header store identity) instead of restating the board's view rules inside `backlog`.

The same reasoning decides where the **registry rows** are specified. Adding two rows to the table
`0041_02` introduces could be written as a MODIFIED version of its *"The backlog backend is resolved once
per invocation from a single registry"* requirement — and that is exactly the overwrite hazard above, on
the one requirement `0041_05` and `0041_06` will also want to touch. So the rows are stated as an ADDED
requirement **of this capability** ("a GitHub Projects backlog store is registered and reached through the
store seam"), which leaves `0041_02`'s requirement untouched and still true: resolution happens once, via
one registry. The registry table is a list this capability contributes a row to, not a rule it rewrites.

## 1. The field-mapping contract

### 1.1 What a board item is, and when it is an entry

**Membership is decided before any field is read.** A board item is a backlog **entry** if and only if
its **`Backlog ID` custom field carries a non-empty value after trimming surrounding whitespace**.

**The trim is part of the membership test, stated because the boundary is otherwise ambiguous and the two
readings differ sharply.** A field holding `"   "` is non-empty raw and empty trimmed. Read as an entry it
is a `malformed-entry` on `id`, which makes the whole store **writer-ineligible** — a full writer lockout
produced by someone typing a space. Read as unmanaged it is a harmless reported card. **Membership
therefore tests the trimmed value**, so a whitespace-only `Backlog ID` is an **unmanaged item**, exactly
like an absent one. This is the same choice the membership rule exists to make (§1.1's whole purpose is
that a hand-touched card never locks writers out), and it is why `""`-after-trimming is **not** in the
malformed-id list below: a malformed id is a **non-empty trimmed** value that is not a well-formed
`BK-NNNN`.

Consequences:

- An item with **no** `Backlog ID` is an **unmanaged item**: not an entry, excluded from `epics`,
  excluded from id allocation, **reported** by the view, and **not a defect**. A human dragging a card
  onto the board, or an ordinary issue tracked there, produces exactly this.
- An item **with** a `Backlog ID` is an entry, whatever its content type (**draft issue, issue, or pull
  request** — all three expose a title and a body) and whether or not it is **archived**.
- An entry whose `Backlog ID` is **non-empty after trimming but malformed** (`bk-1`, `BK-x`, `BK-12345`) is
  a `malformed-entry` on `id` — which, per `ptp-backlog`'s *Writer eligibility*, makes the whole store
  **writer-ineligible**. A **whitespace-only** value is not this case; it is an unmanaged item, per the
  trim rule above.

This ordering is what keeps the mapping consistent with `ptp-backlog`'s "an absent required field is a
`malformed-entry` and is never defaulted": an unmanaged item never became an entry, so no required field
of it was absent.

**Field-name matching** is case-insensitive with surrounding whitespace trimmed (`Backlog ID`,
`backlog id`, ` Status `). Nothing further is inferred — a differently-named field is a *missing* field.

**A normalized-name collision is fatal, never resolved by picking one.** Because matching normalizes, two
distinct board fields can normalize to the same carrier name (`Status` and ` Status `, or `Backlog ID` and
`backlog id`). The carrier is then **ambiguous**, and every way of choosing — first-declared, last-declared,
the non-empty one — is a guess that silently picks a value, which is the coercion this whole section forbids.
So a normalized-name collision on **either** required carrier is `malformed-file` and **fatal**, naming both
colliding field names. Note the two custom-field carriers (`Backlog ID`, `Status`) are the only board fields
the mapping reads at all, so this rule is complete: every other entry field rides in the body, where names are
JSON keys — and a **duplicate JSON key** gets the same answer for the same reason. An earlier draft dismissed it
as "a JSON-level concern already covered by §1.2's parse"; it is not (a duplicate member is *valid* JSON, so it
reaches neither the not-valid-JSON row nor the not-an-object row), and deferring it to the parser would be the
silent selection this very paragraph refuses. It is `malformed-entry` on `description`, decided in §1.5.

### 1.2 The item body: prose then a sentinel block

```
<free prose — this is `description`>

<!-- ptp-backlog:begin -->
```json
{ "changeEpics": [{ "id": "0041_04", "attribution": "terminal-report" }], "notes": "…" }
```
<!-- ptp-backlog:end -->
```

- `description` = the body **before** the `<!-- ptp-backlog:begin -->` sentinel, with trailing blank
  lines trimmed. **A body with no sentinel is entirely `description`** — under the **same** trailing-blank-line
  trim, which applies in both cases — and every block-carried field reads as its empty value.
- The block is the **fenced JSON** between the sentinels. HTML comments render invisibly on GitHub, so
  the card stays readable.
- **The region grammar, pinned so "the fence" is unambiguous.** Within the sentinel region:
  - **Exactly one** fenced code block is accepted. **Two or more** is a `malformed-entry` on `description` —
    never "take the first", because a writer re-emitting one fence would silently delete the other.
  - The fence's **language tag** must be `json` or **empty**. Any other tag (` ```yaml `, ` ```text `) means
    the region carries no JSON fence — the *no fenced code block* row — rather than being parsed anyway.
  - **Prose around the fence, inside the region, is allowed** and is **not** part of `description`: it is
    region text, preserved verbatim for the writer alongside the fence, exactly like text after the `end`
    sentinel. It is not a defect, because a human annotating their own card is the expected case.
  - The fence's **contents** are then parsed per the table below.
  Every one of these is a rule about the *region*, so each malformed shape lands on `description` and yields
  **one** problem, consistent with the note under the table.
- Only the **first** sentinel pair is the block. A second `begin` sentinel is ordinary text inside the
  block or after the `end` sentinel and is preserved as-is; the read never merges two blocks.
- Text **after** the `end` sentinel is **preserved verbatim** (it is part of the item body a writer must
  re-emit) and is **not** part of `description`.

**The malformed boundaries, decided rather than left to the implementer.** Every row below is a body a
human can produce by hand, and in each the wrong answer is a *silent* one — metadata quietly becoming
prose, or a broken block quietly reading as "no metadata". The rule throughout: **a body that announces
metadata and fails to deliver it is a defect, never a default.**

| Body shape | `description` | Block-carried fields | Problem | Preserved for the writer |
|---|---|---|---|---|
| no `begin` sentinel anywhere | the whole body | their **empty values** | none — a card with no metadata is ordinary | the whole body |
| `begin` … `end`, fence holds a JSON **object** | text before `begin` | read from the object | none | text after `end`, unknown keys |
| `begin` with **no matching `end`** | text before `begin` | **unavailable** | `malformed-entry` on `description` | everything from `begin` onward, verbatim |
| an `end` sentinel with **no preceding `begin`** | the whole body, `end` line included | their **empty values** | none — a stray line is not an announcement of metadata | the whole body |
| `begin` … `end`, but the region holds **no fenced code block**, or its only fence carries a language tag other than `json`/empty | text before `begin` | **unavailable** | `malformed-entry` on `description` | the region verbatim |
| `begin` … `end`, region holds **two or more** fenced code blocks | text before `begin` | **unavailable** | `malformed-entry` on `description` — never "take the first" | the region verbatim |
| fence present, contents **not valid JSON** | text before `begin` | **unavailable** | `malformed-entry` on `description` | the region verbatim |
| fence present, valid JSON that is **not an object** (`[…]`, `"s"`, `7`, `null`) | text before `begin` | **unavailable** | `malformed-entry` on `description` | the region verbatim |
| fence present, a JSON **object with a duplicate member name** — at its top level or inside a `changeEpics` element | text before `begin` | **unavailable** | `malformed-entry` on `description` — never "last member wins" (§1.5) | the region verbatim |

Two notes on the choices. **The `description` field carries the problem** because the body is the offending
carrier and `ptp-backlog`'s problem detail names a field; the fields that *would* have come from the block
are reported unavailable rather than each raising its own problem, so one broken body yields one problem.
**A stray `end` is deliberately benign** — unlike a `begin`, it announces nothing, and failing a card over
one pasted line would be the over-strictness §2 rejects. In every unavailable row the region is preserved
byte-for-byte, which is what makes `0041_05`'s seam 1 (never destroy the user's text) satisfiable.

### 1.3 The thirteen field slots — ten carriers, three unmapped

The shared thirteen-field schema is `0041_02`'s and is **not** amended — there is no second schema variant
and no field is removed from the model. What this backend decides is which slots have a **carrier on the
board**. **Ten do; three — `dependsOn`, `dependencyEvidence`, and `dependencyRejected` — have none**, because
this backend declares `dependencyTracking: false` (§1.7). The ten mapped slots are produced exactly as
`ptp-backlog-store-local-files` produces them, empty values included (§1.6).

| # | Entry field | Required on read | Carrier on a Projects v2 board | Value in the produced entry when the carrier is absent |
|---|---|---|---|---|
| 1 | `id` | **yes** | the **`Backlog ID`** TEXT custom field — and its presence is what makes the item an entry | n/a (no value ⇒ not an entry) |
| 2 | `title` | **yes** | the item content's **title** | n/a (empty title ⇒ `malformed-entry`) |
| 3 | `description` | no | the item **body**, everything before the `begin` sentinel | `""` (empty body) |
| 4 | `status` | **yes** | the board's **`Status`** SINGLE_SELECT, through the option table in §1.4 | n/a (no option set ⇒ `malformed-entry`) |
| 5 | `dependsOn` | no | **none — not mapped** (`dependencyTracking: false`, §1.7) | **not materialized** — no empty value is supplied (§1.3a) |
| 6 | `dependencyEvidence` | no | **none — not mapped** (§1.7) | **not materialized** (§1.3a) |
| 7 | `dependencyRejected` | no | **none — not mapped** (§1.7) | **not materialized** (§1.3a) |
| 8 | `changeEpics` | no | block key `changeEpics` (array of `{ id, attribution }`) | `[]` |
| 9 | `attributionWarnings` | no | block key `attributionWarnings` | `[]` |
| 10 | `runBaseline` | no | block key `runBaseline` | `null` |
| 11 | `createdAt` | no | the **board item's own `createdAt`**, normalized (§3) | `null` |
| 12 | `updatedAt` | no | the **board item's own `updatedAt`**, normalized (§3) | `null` |
| 13 | `notes` | no | block key `notes` | `""` |

**The carrier count, recounted.** Six carriers in total, in three groups: **two required custom fields**
(`Backlog ID`, `Status`); **two positional carriers on the item itself** (its title, and its body — whose
prose is `description` and whose sentinel block carries the **four** remaining block keys `changeEpics`,
`attributionWarnings`, `runBaseline`, `notes`); and **two board stamps** (`createdAt`, `updatedAt`). Rows
5–7 belong to no group: they are read from nothing and written to nothing.

#### 1.3a Rows 5–7 are not materialized at all — not defaulted, and not a tolerant-read case

A missing *optional carrier* yields its empty value because the carrier was absent from a board that might
have had one — the tolerant read at work. Rows 5–7 have **no carrier at all**, on any board, ever, so nothing
is ever absent and the never-coerce rule is **not engaged**.

**They are also not supplied with their empty values**, and that is `0041_02`'s call rather than this
slice's. Its *Reading is tolerant and writing is canonical* requirement scopes the empty-value
materialization rule explicitly: *"on a backend declaring `dependencyTracking: false` the three dependency
fields … are neither read nor written at all, so the empty-value materialization above SHALL NOT apply to
them and their absence SHALL NOT be reported"*, and its scenario states the outcome as the three fields
being *"not materialized at all"*. Its §3.4.1 gives the reason: *"absent from, or ignored on, that backend's
entries — **not** defaulted to their empty values and then enforced as empty"*, because defaulting them would
make the fields part of this backend's contract and give a validator something to complain about, whereas
absence makes them a concern the backend does not have.

**So the produced entry carries the ten mapped fields and no dependency field**, their absence is no
validation problem, and nothing on this backend ever reads one. **An earlier draft of this slice materialized
them as `[]` / `{}` / `[]` "by declaration"** to keep the document byte-comparable to the `local-files`
backend's; it is corrected here rather than silently dropped, because that framing contradicts the clause
just quoted and because the guarantee it was protecting does not need it — see §1.6.

Consequently no board state can make one of them non-empty, and a hand-written block key of one of those
names is an **unrecognized key** — retained, reported, and ignored (§1.5), exactly as a hand-written
`createdAt` key is (§3). It is emphatically **not** read into the field of that name, and it does not
materialize a field the declaration says this backend does not carry.

Top level:

| Document key | Carrier |
|---|---|
| `version` | the version marker line in the project's `shortDescription`, else its `readme`; **absent ⇒ `1`** (§2) |
| `epics` | the board's **entries** (§1.1), sorted **ascending numeric id** — never board/column order. The order is **total**, by the core's own rule plus one board-shaped tie-break: `ptp-backlog` already orders a **malformed** id after every well-formed one, ascending by Unicode code point of its canonical JSON serialization — cited, not restated — and this backend adds only the tie-break the core cannot have, since a file cannot hold two entries at one key: two entries sharing an id (a `duplicate-id` store, which still renders) are ordered between themselves by their **board item node ids**, the same total key §5.2 uses |

**Only two custom fields must exist** for a board to be usable: `Backlog ID` and `Status`. Every other
field rides in the body. A missing **required** carrier is `malformed-file` (fatal); a missing
**optional** carrier is **not a defect** — the tolerant read supplies the empty value **in memory only**,
coercing nothing and writing nothing back.

### 1.4 The `status` option table

Matched on the selected option's **name**, case-insensitively, whitespace-trimmed:

| Entry `status` | Accepted option names |
|---|---|
| `pending` | `pending`, `Todo` |
| `in-progress` | `in-progress`, `In Progress` |
| `done` | `done`, `Done` |
| `blocked` | `blocked`, `Blocked` |
| `cancelled` | `cancelled`, `Cancelled`, `Canceled` |

Three failure shapes, deliberately in three different places:

| Situation | Outcome |
|---|---|
| the selected option's name is **outside the table** (`Needs review`) | `malformed-entry` on `status`, **never coerced** to a nearby value |
| the item has **no `Status` value set** (a real Projects state) | `malformed-entry` on `status` — `status` is required-on-read and is never invented |
| the board **has no `Status` field**, or it is not a SINGLE_SELECT | `malformed-file`, **fatal** — no item on that board can yield a required field |
| the board **has no `Backlog ID` field**, or it is **not a TEXT field** | `malformed-file`, **fatal** — the same rule, stated for the other required carrier so neither is left to inference: a required carrier of the wrong **type** cannot yield its field any more than an absent one can, and guessing a value out of a differently-typed field would be the coercion §1.3 forbids |
| the board's `Status` field **lacks an option** for some enum value | **not a read defect at all**; no item can carry an option that does not exist. It becomes `0041_05`'s problem when it needs to *write* that value, and is named as a seam in §6 |

### 1.5 Unknown-field preservation, in two scopes

1. **Inside the block** — at its top level **and inside a `changeEpics` element** — an unrecognized key
   survives with its name and its **complete nested value**, per `ptp-backlog`'s rule that preservation
   applies at *every* recognized object scope. The read keeps them in the in-memory document so
   `0041_05` can re-emit them.
2. **Board custom fields the mapping does not recognize** (`Priority`, `Iteration`, `Assignees`, a
   team's own field) are **preserved by construction**: never read into the entry model, never written,
   never removed. The write path touches only its own carriers.

**The block's recognized keys are exactly four**, and a name outside that set is unrecognized whatever the
core schema calls it. So `dependsOn`, `dependencyEvidence`, and `dependencyRejected` appearing as block keys
— a hand edit, or a card copied from some other tool — are **unrecognized keys**: retained with their
complete value, **reported as ignored**, and playing no part in the entry model, on exactly the footing §3
gives a block-carried `createdAt`. They are deliberately **not** `malformed-entry`: refusing a card over a
harmless key would be the over-strictness §2 and §3 both reject, and reading one would contradict
`dependencyTracking: false` (§1.7).

**The block's canonical serialization** is part of the mapping and is defined here, **performed** by
`0041_05`: the block-carried recognized keys in the entry model's canonical order —
`changeEpics`, `attributionWarnings`, `runBaseline`, `notes` — then unrecognized keys **ascending
lexicographically by key name**, two-space indent, LF. A retained `dependsOn` key therefore emits in the
unrecognized group, in lexicographic position, rather than in the schema position it holds on the
`local-files` backend.

**The same two-part order applies at the second preservation scope**, stated because "in full" is otherwise
false for exactly the scope scope 1 above singles out: within each **`changeEpics` element** — a *recognized*
object, so the "unknown value" clause below does not reach it — the element's recognized keys come first in
the entry model's order for that object (`id`, then `attribution`), then its unrecognized keys **ascending
lexicographically by key name**, under the same indent and line ending. `changeEpics` elements themselves keep
their **array order as read** and are never re-sorted, array position being data.

Inside an **unknown** value the structure is emitted exactly as read, never re-sorted — a rule about values
the mapping does not recognize, and therefore not the rule that governs a `changeEpics` element.
**The block is present only when at least one block-carried field is non-empty or an unknown key
exists** — **or when the region has preserved text bound to it**; otherwise no sentinel pair is written, so a
hand-made card stays clean.

**Why that third condition is necessary, and not a hedge.** §1.2 makes two kinds of text the writer must
re-emit *positionally*: prose **inside** the region around the fence, and text **after** the `end` sentinel.
Both are anchored by the sentinel pair and by nothing else. So a body whose block holds `{}` (every
block-carried field empty, no unknown key) but which carries a trailing note after `end` has no safe rendering
under a bare write-only-when-non-empty rule: dropping the sentinels and re-emitting the note leaves it
**indistinguishable from `description`**, so the very next read swallows it into `description` — a silent
semantic change to the user's text; and dropping the note instead violates the preserve-verbatim rule outright.
Retaining the sentinel pair costs an empty block on a card that already had one, and keeps the "clean hand-made
card" case intact, since a card with no `end` sentinel has no post-`end` text to anchor. `0041_05` performs
this; the condition is defined here with the rest of the serialization.

**Duplicate keys in the block object, decided here rather than deferred to the parser.** §1.1 dismissed this as
"a JSON-level concern already covered by §1.2's parse". That was wrong on both halves and is corrected: a
duplicate member name is **valid** JSON (RFC 8259 leaves the behavior to the implementation), so it reaches
neither §1.2's *not valid JSON* row nor its *not an object* row; and leaving it to the parser is exactly the
"silently picks a value" outcome §1.1 refuses one paragraph earlier for a normalized board-field-name
collision. The same answer therefore applies for the same reason: **a duplicate key is `malformed-entry` on
`description`**, at the block's top level **or** inside a `changeEpics` element, the block-carried fields read
**unavailable**, and the region preserved **byte-for-byte** — never "last member wins", never "first member
wins". It is also what keeps the canonical serialization well-defined, since §1.5's key order cannot represent
two members of one name.

### 1.6 What the read returns

Two things, deliberately separate:

1. the **backend-agnostic document** `{ version, epics }`, in the core's in-memory shape — so the core
   validator invoked by `load` and the core `ready-set` operation run over it unchanged. **The shape claim,
   stated exactly:** over the **ten mapped slots** the document is identical to what
   `ptp-backlog-store-local-files` produces, empty values and canonical key order included; the **three
   dependency slots are not materialized** (§1.3a), which is not a divergence this slice invents but the shape
   `0041_02` specifies for a `dependencyTracking: false` backend. **Nothing that runs over the document reads
   one of the three**, which is why "runs unchanged" survives their absence rather than depending on their
   presence: `0041_02` makes `unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` **unreachable**
   under the declaration, makes dependency detection **never invoked**, and **redefines** `ready-set` to the
   `pending` entries in ascending `BK-NNNN` order — so the three fields have no core reader left to
   special-case a missing key. An earlier draft asserted full shape identity including the three slots; that is
   corrected in §1.3a;
2. a **handle table keyed by the board item's node id** — one row per entry,
   `nodeId → { itemId, backlogId, contentType, isArchived }`, where `backlogId` is the **raw** `Backlog ID`
   value as read (possibly malformed, possibly shared with another row) — carried as part of
   `read-document`'s "data captured for preservation" rather than as document content.

**Why the node id is the key, not `BK-NNNN`.** Keying by backlog id looks natural and is wrong, in two
cases this design explicitly admits. A **duplicated** valid id is a supported structural read
(`duplicate-id` leaves both entries renderable), so a `BK-NNNN`-keyed table would silently lose one item's
handle — a silent drop, in the one design that forbids them. And a **malformed** `Backlog ID` (`bk-1`) is
still an entry per §1.1, so it has no well-formed key at all — while §5.2 requires exactly that entry's
**board item node id** to order its problem, which a table it cannot appear in could not supply. The node
id is present, unique, and total over every item, so the table is total over every entry in both cases.

**The `BK-NNNN` → handle lookup `0041_05` needs** is then a *derived* view of this table, and it is
well-defined precisely when the store is **writer-eligible** — no `duplicate-id` and no `malformed-entry` on
an `id` — which is exactly the condition under which a write may proceed at all. So the ambiguity is
unreachable from the write path by construction rather than by convention, and the read still reports every
entry with a handle.

The handles stay **outside** the entry objects. Injecting `itemId` into an entry would make
"backend-agnostic entry model" false, would appear as a field the `local-files` backend never has, and
would force unknown-key preservation to reason about a key ptp itself invented. `0041_05` reads the derived
lookup to know which item to update.

This is the whole of `read-document` for this backend. `load`, `allocate-id`, `ready-set`, and `commit`
stay core operations; this slice supplies no second primitive, and specifically **no `write-document`**.

### 1.7 `dependencyTracking: false`, and the ready set that follows from it

**The declaration, and where `0041_02` puts it.** `0041_02` defines two backend capabilities
(`dependencyTracking`, `atomic`) and is explicit about the **mechanism**: *"a backend declares them in its
own skill; there is no config key, no override, and no per-invocation token for either"* — the declarations
are **statements a backend skill makes about itself**, and the registry table stays exactly two columns
(resolved `backlog.system` value → backend skill), being *"the only place in the repository that maps a
`backlog.system` value to an implementation"* and nothing more. So this backend declares
**`dependencyTracking: false`** **in its own store skill**
(`skills/ptp-backlog-store-github-projects/SKILL.md`, task 1.4a), applying to **both** `backlog.system`
values that resolve to it (`global-github-projects`, `custom-github-projects`) — the resolved backend being
the same skill either way, so one declaration covers both. The two registry rows this slice adds (task 1.3)
carry **no capability cell**; adding one would invent a per-row mechanism `0041_02` does not have and would
put the capability in the *configuration* rather than on the backend, which is the thing `0041_02` explicitly
forbids ("capabilities of the backend, not settings of the user … read off the backend that was selected,
never off the configuration").

**An earlier draft of this slice declared the flag on each registry row**, and that is recorded so it is not
reintroduced: it predates `0041_02`'s converged §3.4, was checked against it, and is wrong on the mechanism —
not merely differently worded. The flag is `0041_02`'s to define; only the **value** is this capability's to
declare. If `0041_02`'s landed flag name differs, the landed name is used; if the capability mechanism has not
landed at all, the declaration is still stated in prose in the store skill and a **non-blocking** note is
recorded against `0041_02` — nothing about this backend's behavior depends on the flag existing, only on the
declaration being discoverable in the backend's own file.

The other capability `0041_02` defines, **`atomic`**, is a property of **writing**: a board is mutated one
field-update call at a time, so no board write is atomic. This slice ships **no** `write-document`, so it
**declares no value** for it and declaring it is `0041_05`'s, recorded as seam 6 in §6.3. What that silence
means is `0041_02`'s to say, and it says so explicitly: *"an omitted declaration SHALL mean `true` … silence
SHALL never be read as claiming an exemption."* So this backend is, until `0041_05` declares otherwise, held
to `atomic: true` — which is **vacuous here rather than false**, because the guarantee `atomic` governs is
`write-document`'s and this slice ships no `write-document` for it to bind. Stating it this way matters in one
direction: the omission must **not** be read as this backend having claimed the non-atomic exemption in
advance. `0041_05` ships the write path and must declare **`atomic: false`** explicitly, carrying
`0041_02` §3.5's four-part substitute contract; a `0041_05` that ships `write-document` while still declaring
nothing would be held to a guarantee a board cannot give.

**What the declaration means here.** Rows 5–7 of §1.3 have no carrier: `dependsOn`,
`dependencyEvidence`, and `dependencyRejected` are never read from a board and never written to one. This
backend therefore stores **no dependency graph and no dependency evidence**, and consequently no dependency
*decision* either — there is nowhere to record a rejection. Only `local-files` keeps those. The trade is
deliberate and is `proposal.md`'s to justify; what follows here is the consequences.

**The ready set: `0041_02`'s own second definition, not a variant this backend invents.** `ready-set`
stays a **core** operation and this backend defines no readiness notion of its own, no second ordering, and
no suppression rule of its own. What it invokes is the definition `0041_02` itself supplies for a
`dependencyTracking: false` backend: its `ready-set` contract row carries **two** definitions selected by the
declaration, and under `false` the operation **is** *the `pending` entries in ascending `BK-NNNN` order*. So
the table below contrasts the two **core** definitions — it is not this capability narrowing one of them:

**This table is a design artifact and does not reach the store skill.** `0041_02` reserves the ready-set
definition to the core — *"no backend and no runner SHALL supply a definition of its own"* — and a
filter/order/"next" table in a backend skill reads as such a definition however it is headed. The skill states
the declaration and **cites** the core's `dependencyTracking: false` definition instead (task 2.6). The table
below is here to make the contrast legible to a reader of this design.

| | On `local-files` | On this backend |
|---|---|---|
| Filter | `pending` **and** every dependency satisfied | **`pending`** — no dependency clause, there being nothing to filter on |
| Order | ascending `BK-NNNN` | **unchanged**: ascending `BK-NNNN` |
| "Next" | the head of that order | **unchanged**: the head of that order |
| Suppression under a structural problem | withheld | **unchanged**: withheld |

So the ready set on a Projects-backed board is exactly **the `pending` entries in ascending `BK-NNNN`
order**, and a runner takes the next one with **no graph-based filtering**. **State the mechanism carefully,
because two wrong readings are both easy.** It is *not* that the filter was relaxed for this backend. It is
also *not* that a dependency conjunct is still evaluated and happens to be true over an empty `dependsOn` —
an earlier draft said exactly that, and `0041_02` rules it out twice over: the field is **not materialized**
at all here (§1.3a), and its own scenario requires that **no dependency predicate is evaluated and no
topological pass is performed** under the declaration. There is no graph to read, so the predicate has no
input and the id order becomes the whole order. Stated the other way round, so neither half is overclaimed:
the ready set's **order and its "next" are inherited from `0041_02` unchanged**, while **which of `0041_02`'s
two ready-set definitions applies** is selected by this backend's declaration.

**Where the suppression rule actually lives, stated because an earlier draft filed it under the wrong owner.**
Withholding the ready set under a fatal or structural problem is **not** part of `0041_02`'s `ready-set`
operation — that operation is a definition plus an order, and `0041_02`'s delta says nothing about
suppression. It is its own existing `backlog` requirement, *The view withholds the ready set exactly when a
runner would refuse to act*, which **no delta in this epic touches** and which therefore applies to this
backend unchanged, exactly as it applies to any other. Citing the right owner matters twice over: this slice
must not appear to inherit suppression *through* the store interface (it does not), and it must not appear to
restate it (it does not).

**Four consequences, each of which is easy to get wrong:**

1. **`unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` are *vacuous* on this backend** — see
   §5. They stay in the fixed nine and a consumer must still handle them, but no board state can raise one,
   their only inputs being the three dependency fields — `dependsOn`, `dependencyRejected`, **and
   `dependencyEvidence`**, whose *keys* are an input to `unknown-id` per the core's condition, which is why
   the input set is named as all three rather than as the two edge-shaped ones.
2. **No board defect can widen the ready set**, which is the failure mode the never-coerce rule exists to
   prevent on the file backend. The ready set reads `status` and nothing else, so the ways to get it wrong
   here reduce to exactly one: misreading `status` — which is why §1.4 refuses to coerce an unset or
   out-of-table option, and why that refusal is now carrying the whole weight.
3. **Dependency *detection* has no write target here.** `ptp-backlog`'s dependency-detection contract is a
   writer's obligation and this slice ships no writer, so nothing in it is invoked; `0041_05` inherits the
   question of what a detection-invoking writer does against a backend with nowhere to record an edge
   (§6.3 seam 7) — and inherits it as a **wiring** obligation, not an open choice: `0041_02` already requires
   that detection is *"never invoked"* under this declaration, that `/ptp:backlog-add`'s detection step is a
   **no-op**, and that `/ptp:backlog-edit`'s edge / evidence / rejection write points **do not exist**. So this
   slice neither re-decides that nor forecloses `0041_05`'s freedom over *how* it wires the gate; what it must
   not do — and what seam 7 records — is treat the disposition itself as still open.
4. **The view must say so rather than render an empty cell.** A `dependsOn` column rendered as an empty list
   reads as "this entry has no dependencies", which is a claim this backend cannot make — and with the field
   **not materialized at all** (§1.3a) there is not even an empty value to show. §6.1 renders those cells as
   *not tracked on this backend*.

   **This is a presentation rule of this capability's own view, not a fifth consequence of the declaration**,
   and the distinction is `0041_02`'s to enforce: it reserves the **complete enumeration** of
   `dependencyTracking: false` consequences to its own requirement (*"No requirement outside this one SHALL
   state such a consequence unless it is also stated here"*). Consequences 1–3 above are each stated there —
   the four codes unreachable, detection never invoked, the ready set redefined — so restating them is citing,
   not extending. Consequence 4 adds no behavior to the declaration: **that** the fields are not tracked is
   `0041_02`'s enumerated consequence; **how one untracked cell is displayed in `/ptp:backlog`'s entries
   table** is a rendering decision of the view this capability wires, which `0041_02` neither states nor needs
   to. Read as a consequence of the declaration it would be a fifth one and out of bounds; read as the
   presentation it is, it is in bounds — and §6.1 states it that way deliberately.

## 2. The version gate on a store with no `version` key

**Candidate detection and value parsing are two steps, deliberately separated.** A single regex conflating
them leaves a silent hole: `^\s*ptp-backlog-version:\s*(\S+)\s*$` does not match a line reading
`ptp-backlog-version:` with no value, so such a line would fall through to "absent" and read as **v1** — a
silent coercion in the one section written to forbid them.

1. **A marker candidate** is any line matching `^\s*ptp-backlog-version:` — the key present, whatever
   follows. Detection asks only whether the board *announces* a version.
2. **The value** is then whatever follows the colon, whitespace-trimmed. An **empty** value is a
   present-but-invalid marker — `malformed-file`, exactly like `abc` or `0` — never "absent".

**Precedence, stated so a malformed candidate cannot be silently superseded.** The **first candidate in
`shortDescription`** wins; `readme` is consulted **only when `shortDescription` carries no candidate at
all**. So a malformed candidate in `shortDescription` is fatal even if `readme` holds a well-formed one —
the alternative would let a stale description be quietly overridden, and "search on until something parses"
is how a version gate stops gating. Within whichever string is consulted, the first candidate wins and
later ones are ignored.

On that basis, the gate over the parsed value:

| Marker | Read | Write |
|---|---|---|
| integer `1` | read normally | write normally |
| integer **> 1** | **refuse** — `unsupported-version`, naming found and supported | **refuse** |
| present, non-integer, **empty**, or **< 1** | **refuse** — `malformed-file` | **refuse** |
| **no candidate in either string** | **read as `version: 1`** (synthesized in memory) | permitted |

The last row is **the one deliberate divergence** from `ptp-backlog`'s file gate, where an absent
`version` is `malformed-file`. Justification, recorded so a later maintainer does not "fix" it: on a
board the marker is a convention on a **human-edited description string**, not a document key a writer
controls, so its absence cannot distinguish "written by ptp v1" from "a board a human made" — and
`1` is the only version that exists. Treating it as fatal would make **every pre-existing board
unviewable**, which is precisely the slice's goal negated. The header renders it honestly as
`1 (assumed — no version marker on the board)`.

Rejected alternatives: strict parity (unviewable boards); a sentinel *item* carrying the version (a
fake card needing exclusion from the entry set, from allocation, and from the view — three special
cases for one integer).

## 3. Timestamp reconciliation

| Question | Answer |
|---|---|
| Where do `createdAt` / `updatedAt` come from? | **the board item's own stamps**, normalized to an ISO-8601 **UTC instant** (any offset converted to UTC) |
| What if a stamp will not normalize? | `malformed-entry` on that field, **never coerced** |
| What if the transport omits one? | the field reads `null` — its empty value; both are optional-on-read, so this is **not** a defect |
| What about `createdAt` / `updatedAt` keys **inside the block**? | **not recognized carriers.** Retained as unknown keys with their **complete value** — preservation of the **data, not the lexical form**, per `ptp-backlog`'s existing rule and §1.5's canonical reserialization, so byte-identical form is neither promised nor expected (only a **malformed** region is preserved byte-for-byte, §1.2). They play **no** part in the entry model, and the read **reports that it ignored them**. Refusing them as `malformed-entry` was rejected: it would let a harmless hand edit break the board |
| Whose rule is "bump `updatedAt` only on entries the operation changed"? | **the core's, and it stays in force.** `0041_02` deliberately keeps canonical-write rule 7 in `ptp-backlog` because *every* backend owes it, so this backend does not get to diverge from it. **How it is discharged here, stated precisely rather than as "vacuously":** core `commit` still performs its in-memory bump exactly as specified — it re-`load`s, applies the modification, and bumps `updatedAt` on the entries it changed — but `updatedAt` is **not a carrier this backend persists**, so `0041_05`'s write **drops** the bumped value rather than writing it, and the board's own stamp is authoritative again on the very next read. The rule is therefore impossible to *violate* here (a bump can never reach an entry the operation did not change, because no bump reaches the board at all), while the core's obligation is left untouched and unamended. Note the consequence rather than hiding it: the in-memory bump is a **no-op on this store**, so a caller must not treat a post-`commit` in-memory `updatedAt` as the persisted value. A human's UI edit moving the stamp is a third party touching the store, not a ptp operation violating rule 7, and the read reports it as exactly that |

**Why the churn is harmless where it matters:** neither the ready set nor any ordering rule reads a
timestamp — the ready set reads `status` alone on this backend (§1.7), the canonical order reads `id`, and the
problem sort key reads id/field/value. So a card touched in the UI changes what the view *displays*
about it and nothing about what the view *computes*.

**The discard versus `write-document`'s complete-document guarantee — an open interface question, named as
one.** `0041_02` requires `write-document` to persist a **complete** in-memory document *never partially*, and
"the write drops the bumped value" reads at first glance like a field the write skipped. The honest position is
that `0041_02` **does not address the case**: its clause is about atomicity (never *partially*), and it says
nothing about a field whose carrier the **store** owns. `updatedAt` here (§1.3 row 12) is exactly that — the
board item's own stamp, which Projects v2 maintains and accepts **no value for**: a **store-maintained
carrier**, and the only one in this mapping that is also *bumped* (`createdAt` is store-maintained but never
bumped). So the field's carrier does get written — by the store, as a consequence of the write landing — and
nothing is left unwritten; but that is a **reading** of the guarantee, and an earlier draft of this section
asserted it as though the contract already said so. It does not.

**One consequence for what this slice's delta may say.** Because the guarantee is `write-document`'s and the
reconciling clause has not landed, this slice's spec delta states the **carrier fact** and **files the gap** —
and states no `SHALL` about what a write path does with the bumped value. A normative "the write path SHALL
discard it" here would legislate for a capability this slice does not own *and* assert a conflict-free reading
of a clause that does not yet exist. An earlier draft did exactly that; the delta now leaves the disposition to
`0041_05`.

**So this is filed, not argued.** `0041_02` needs one clause: a field whose carrier the store maintains, and
for which the store accepts no value, is persisted **by the store** rather than by the writer, so a writer
that does not send it has not written partially. Two deliberate scopings. It is **non-blocking for this
slice** — unlike the four-part amendment of §5.4 — because this slice ships **no** `write-document` and so can
never perform a discard; nothing here is unimplementable while the clause is absent. And it is a
**prerequisite of `0041_05`**, which both performs the discard and owes the conformance statement, recorded in
seam 4. The obvious alternative — "map `updatedAt` to a writable carrier so the committed value persists" — is
**not available**: the API exposes no setter for an item's stamp, and inventing a *second*, ptp-owned
`updatedAt` custom field would give the board two disagreeing timestamps for one entry and put the read back in
the business of choosing between them. Until the clause lands, this design describes the discard exactly as
above and claims neither conformance nor exemption.

## 4. `BK-NNNN` allocation over board items, with no persisted counter

**`allocate-id` is `0041_02`'s core operation and is not restated here** — its formula, its zero-padding,
its every-status-counted rule, and its no-persisted-counter posture ("no persisted counter, in **any**
backend") are the core's, and this slice amends none of them. What this section settles is the
board-shaped **input** that operation runs over, and the precondition without which the operation is
unsafe. There is likewise **no manifest and no sentinel item** on a board.

```
PREPARE-FOR-ALLOCATE(board):          -- this backend's obligation; then core `allocate-id` runs
  1. Require a COMPLETE item fetch — every page retrieved, the cursor exhausted.
     Incomplete → the `unreachable-store` outcome (fatal-equivalent). NO id is allocated. (§5.0)
  2. entries := items carrying a non-empty `Backlog ID`   -- archived items INCLUDED
                                                          -- unmanaged items EXCLUDED
  3. If any entry's id is malformed, or two entries share an id
       → writer-ineligible (`malformed-entry` on `id` / `duplicate-id`). NO allocation.
  4. Hand the resulting document to the core `allocate-id` operation unchanged.
```

Four properties worth stating explicitly, because each is a way to get this wrong:

- **Step 1 is why a partial fetch is fatal rather than a warning.** `max+1` over a partially-fetched
  board silently reuses a live id and collides two epics. The read path had to be specified before the
  write path for exactly this reason.
- **Archived items count.** They are ordinary entries here — in `epics`, in the max scan, flagged in the
  view as board-archived. This mirrors the file contract, where nothing is deleted and `done` entries
  keep counting forever. Excluding them would reallocate their ids.
- **Unmanaged items contribute nothing**, having no id to contribute.
- **Allocation is never derived from the item count.** Deleting a card would then collide immediately.

**Accepted limitation, worse here than in a file:** deleting a card is one click and leaves no trace ptp
can read, so a hand-deletion of the highest-numbered entry makes the next allocation reuse its number.
Accepted for the same reason v1 accepted it for the file — a persisted counter reintroduces exactly the
persisted state this rule avoids — and mitigated by `done`/`cancelled`/archived cards all continuing to
count. This slice allocates nothing; the rule is defined here and first consumed by `0041_05`.

## 5. The nine problem codes over board-shaped defects

**No tenth code.** The vocabulary is `ptp-backlog`'s and is fixed; a consumer must classify a defect the
same way whatever store produced it. Working it through, the nine fall into **three** groups — and the
grouping changed when this backend dropped dependency tracking (§1.7), so the earlier "six are
backend-invariant" split is superseded rather than merely reworded:

- **Two are backend-invariant and reachable.** `duplicate-id` is a pure function of the produced document,
  and `unsupported-version` differs only in where the version came from (§2).
- **Four are *vacuous* on this backend:** `unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected`.
  Each is derived **solely** from the three dependency fields — `dependsOn`, `dependencyRejected`, and
  `dependencyEvidence`, whose **keys** the core's `unknown-id` condition reads as well — none of which this
  backend carries
  (§1.3, §1.7), so no entry has an edge set at all — the field is not materialized (§1.3a) — and **no board
  state can raise one of them**. They are not removed from the vocabulary, not renamed, and not reclassified — a consumer still
  handles all nine identically — but this backend supplies **no board-shaped condition** for them, and
  their absence from a board's problem list is a fact about the backend, never evidence that a graph was
  checked and found clean. Note what this rules out: there is **no** board-shaped condition for a malformed
  dependency edge, a missing or malformed `dependencyEvidence` entry, or a rejection recorded against a
  live edge, because none of those carriers exists here (an earlier draft carried such conditions and they
  are **removed**, not relocated).
- **Three carry board-shaped conditions**, below.

Two plus four plus three is nine, and the count is stated because it is the checkable artifact (task 11.4).
Board-shaped conditions:

| Code | Class | Board-shaped condition |
|---|---|---|
| `unparseable-file` | **fatal** | the board **was obtained** and its content could not be turned into the core's in-memory shape — the item set came back but its representation is unusable (a field response of an unexpected shape, an item payload not interpretable at all). It is **not** the code for failing to *reach* the board: per §5.0 that is the `unreachable-store` outcome, because `0041_02` forbids reporting a failure-to-obtain under a fatal code |
| `malformed-file` | **fatal** | a **required carrier is missing** from the board (`Backlog ID`, `Status`); a required carrier is present with the **wrong type** (`Backlog ID` not TEXT, `Status` not SINGLE_SELECT); or a **present** version marker is non-integer, empty, or < 1 |
| `malformed-entry` | structural | everything the file contract lists, **plus**: `Backlog ID` present but malformed; `Status` unset, or an option name outside §1.4's table; the **sentinel block is not valid JSON**; a board timestamp that will not normalize to a UTC instant |

The three Projects-only defects, each landed:

| Projects-only defect | Outcome | Class |
|---|---|---|
| a **missing custom field** | `malformed-file` when the missing carrier is **required**; **no problem at all** when it is optional | fatal / — |
| an **unreadable board**, the preflight having admitted the read | the **`unreachable-store` `read-document` outcome** (§5.0) — *not* a problem code | fatal-equivalent |
| a **partial / paginated fetch** | the **`unreachable-store` outcome** (§5.0) — *not* a problem code | fatal-equivalent |
| a board unreachable because the **preflight failed** (no namespace, no required read tool) | **no code and no outcome of ours** — `0041_03`'s non-silent STOP owns this exit | fatal-equivalent, different exit |

### 5.0 Failing to *reach* the board is an outcome, not a validation code

This corrects an earlier draft — and, deliberately, **supersedes `brainstorm.md`**, which reached the same
honest-failure conclusion but named `unparseable-file` as its vehicle. The rule, not the vehicle, was the
brainstorm's point, and the rule is kept in full; the vehicle changes because `0041_02` forbids that one. It
is `0041_02`'s rule, not a preference of ours — that contract states it directly:

> The three fatal codes SHALL describe a stored document that was **obtained and then found unusable**. A
> backend's failure to obtain the document at all SHALL NOT be reported as one of them, because a
> validation problem is by definition a statement about a document that was read; such a failure SHALL be
> a `read-document` / `write-document` outcome distinct from both "no backlog exists yet" and any
> validation problem. […] a backend that can fail to reach its store SHALL define one rather than
> misreport it under a fatal code.

`0041_02` **defines no conditions for that outcome** and explicitly delegates them to whichever backend has
the failure mode. Say why precisely, because the tempting shorthand is wrong: it is **not** that `local-files`
has no such mode — a filesystem read can obviously fail. It is that `0041_02` deliberately leaves
`local-files`' access failures *"exactly as unspecified as they are today"* and **does not require** it to
adopt the reserved outcome (its design leaving open that `local-files` *may* adopt it later), so no conditions
exist for it and none are owed. The delegation therefore lands on a backend for which failure-to-reach is a
**routine** mode. That is **this** backend, so **this** slice defines
the outcome. No amendment to `0041_02` is needed or requested to **define** it — the clause was written for
this case. **Carrying** it to a consumer is a separate matter and does need one: `0041_02`'s `load` has no
branch for a document-less result, so amendment part 3 (§5.4) is what keeps this outcome from being defined
and unreachable. The two SHALL NOT be collapsed into an unqualified "no amendment needed", which would read
as retiring the task 1.1a gate.

**The `unreachable-store` outcome.** `read-document` returns it in place of a document when — **and only
once the preflight has already admitted the read** — the board could not be obtained as a document:

- the resolved tool call failed;
- the project does not exist or is not visible;
- authentication or authorization failed (an expired token);
- **the paged fetch did not complete** — a page errored, or the cursor was not exhausted while items remain.

It carries the **tool name and the transport error** in place of a parser message and line, and it is
**distinct from "no backlog exists yet"** — which is what makes the honest-failure rule (§5.1)
structurally true rather than merely worded.

**Three consequences, so nothing is lost in the reclassification:**

1. **The nine-code vocabulary is untouched, and there is still no tenth *code*.** `unreachable-store` is a
   `read-document` **outcome**, not a validation problem, not a member of the nine, and never emitted as a
   problem row. The no-tenth-code rule is about problem codes and survives intact.
   **Its position in the interface, stated precisely:** against `0041_02` **as it stands today** it is the
   **fourth** result `read-document` may produce, after "the document", "no backlog exists yet", and "a fatal
   problem" — which is exactly the reserved-but-undefined slot that contract points at. It **stays** the
   fourth after amendment part 1 lands, and the count does **not** collapse to three — a correction to an
   earlier draft of this paragraph, which said it would.

   Why the collapse would be wrong, since the error is easy to re-make: part 1 lets a backend report problems
   *alongside* a document, so it is tempting to conclude that the standalone "a fatal problem" result is
   thereby absorbed and only "document (+ problems)", "no backlog yet", and this outcome remain. But
   `unparseable-file` on this backend is defined as *a board that **was obtained** and whose content could not
   be turned into the core's in-memory shape* — precisely the case in which **there is no document to accompany
   the problem**. Absorbing the standalone fatal result would leave `unparseable-file` with no representable
   result shape at all, and the same holds for a `malformed-file` that precludes a document (a board with no
   `Status` field yields no entry that can carry its required `status`). So part 1 is **additive**: it adds a
   problem list a document may carry, and it **retains** the document-less fatal result for a fatal finding
   that precludes a document. Amendment part 1 in §5.4 is worded to say so, and part 3's `load` propagation
   covers the document-less fatal result for the same reason it covers this outcome — a consumer cannot be
   handed a result it has no branch for.
2. **It is fatal-*equivalent* in every consequence that matters.** Nothing is computed: no entries, no
   ready set, no id allocated, no next id. The view renders the **shorter fatal output** — header,
   validation, recommendation — naming the outcome and its transport detail in the validation section in
   place of a problem row, with `version` and the entry count `unavailable` rather than guessed. What the
   reclassification changes is the name the user sees and the interface channel it arrives on; what it does
   not change is that a failed read can never render as an empty backlog.
3. **Allocation refuses over it** (§4 step 1), for the unchanged reason: `max+1` over an incomplete id
   space reuses a live id.

### 5.1 Two sub-rules that carry most of the weight

**An unreadable board is a fatal-equivalent failure, never an empty backlog.** This is the slice's central
anti-footgun, and it holds on all three exit paths: a network failure, an expired token, or an incomplete
paged fetch returns the `unreachable-store` outcome (§5.0); an obtained-but-uninterpretable response is
`unparseable-file`; and an absent Projects tool renders as `0041_03`'s STOP. **None** may ever render as
"no entries yet": a user acts on an empty backlog, and a quietly-empty view is worse than no view.

**The renderings, stated precisely rather than as "they all look the same".** Three causes, **two** rendering
shapes — an earlier draft of this paragraph said the shorter fatal rendering "is what all of them look like",
which is wrong for the preflight path and contradicts §6.1.0:

- **A failed preflight** renders `0041_03`'s **full STOP message**, alongside (never instead of) the header
  verdict line. It is *not* the shorter fatal rendering, and it carries no problem code and no outcome of ours.
- **A post-preflight failure to obtain the board** (network, expired token, incomplete paged fetch) and **an
  obtained-but-uninterpretable board** both render the **shorter fatal output** (header + validation +
  recommendation). They are distinguished by what the validation section *names* — the `unreachable-store`
  outcome with its tool name and transport error, versus an `unparseable-file` problem row — not by the shape.

So the trio is three distinct **exits** with two distinct **shapes**, and any claim of "three distinct
renderings" is an overcount to be avoided. The
reclassification in §5.0 *strengthens* this rule rather than weakening it — `unreachable-store` is defined
as **distinct from** "no backlog exists yet" at the interface level, so the two are no longer even
representable as the same value.

**An item's unparseable block is per-entry and structural, not fatal.** One malformed card must not
blank the view. But its block-carried fields are then **unavailable**, not empty — and the reason has
changed with `dependencyTracking: false`, so it is restated rather than inherited. The four block-carried
fields are now `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`; **none of them feeds the
ready set**, which reads `status` alone (§1.7), so a broken block can no longer *widen* the ready set at
all. What defaulting them would corrupt instead is the **attention section**: an empty `attributionWarnings`
asserts that the entry has no undispositioned warning, and an empty `changeEpics` asserts that it links to
no change epic — two claims a card whose block failed to parse does not support, and the attention section
exists precisely so a provisional or unvouched link is never presented as absent. So the never-coerce rule
holds on its own ground here: **unavailable**, not empty. Because `malformed-entry` is structural the ready
set is withheld for the whole document anyway, so "unavailable" is a rendering statement rather than a new
class.

### 5.2 The problem-emission order needs one new rule

`ptp-backlog` specifies a total sort key whose first component falls back to "ascending entry **index**"
when an id is unusable. **A board has no array index.** The replacement: the **board item's node id**,
ordered ascending by Unicode code point of its canonical JSON serialization — stable, opaque, and total.
Everything else about the key (table order across codes, then id, then field name, then offending value)
is unchanged, so a given fetched board state yields a byte-identical problem list.

### 5.3 Purity, narrowed honestly

The file contract guarantees determinism "for any given saved file". A board is not a snapshot: the read
is **not transactional** and two reads may legitimately differ. The guarantee this backend makes is
therefore narrower and stated as such — **the validator, the ready set, and the problem list are pure
functions of the produced document** — not "of the board over time".

### 5.4 The one interface extension this slice actually needs

Stating it plainly, because the rest of this design leans on it and an earlier draft assumed it silently.

`0041_02` §6.1 splits problem-code ownership like this: the **nine names, their classes, their emission
order, the sort key, and writer eligibility are the core's**, while the **conditions** that raise the
**three fatal** codes (`unparseable-file`, `unsupported-version`, `malformed-file`) are **backend-supplied**,
in the backend's *Fatal-condition mapping*. That covers most of §5. But two things this backend needs fall
**outside** that split:

1. **A backend-supplied condition on a *structural* code.** Most of §5's `malformed-entry` rows land on
   conditions the core already owns — an unset `Status` is "a required field is absent", an out-of-table
   option is "`status` is out of enum", a bad `Backlog ID` is "an `id` is malformed", an unnormalizable
   stamp is "a non-null `createdAt`/`updatedAt` is not an ISO-8601 UTC instant". **One row does not:** an
   **unparseable metadata block** (§1.2) is a serialization fact with no core analog, and the core
   validator cannot derive it from the produced document — by the time the document exists, the block has
   already failed to parse. So `read-document` must be able to hand the core a **structural** problem it
   discovered, not only a fatal one.
2. **The `unavailable` field state.** §5.1 and §1.2 report block-carried fields of a broken body as
   *unavailable* rather than empty — deliberately, because an empty `attributionWarnings` or `changeEpics`
   asserts an absence the card does not support (§5.1). The core's entry model has no such state, and the
   view's entries table has no such cell today.

**How this slice resolves it, without quietly rewriting a sibling.** Both are **narrow extensions of
`0041_02`'s interface, requested by name**, not decisions this slice makes unilaterally:

- `read-document` returns, alongside the document and the preserved unknown data, a list of
  **backend-discovered problems** drawn from the core's nine codes — today exactly the fatal three plus
  `malformed-entry` for an unparseable block — which the core merges into its own problem list and orders
  by the core's sort key (§5.2 supplies this backend's index substitute, so the merged list stays total).
  The core keeps every naming, classification, and ordering rule; the backend only reports.
- An entry field is marked `unavailable` **only** as a consequence of a `malformed-entry` the backend
  reported on that entry's `description`, and it is a **rendering** state — which is what keeps it out of the
  entry model proper.

  **"Nothing the core computes reads it" is true here by construction, and that is a consequence of
  `dependencyTracking: false` rather than an assertion.** An earlier draft had to work much harder for this:
  when `dependsOn` rode in the block, an unparseable block left the **core validator** — which derives
  `unknown-id`, `cycle`, `self-edge`, and `depends-and-rejected` from `dependsOn`, and which must run for the
  structural problems to be reported at all — with no edge list to read, and every shortcut was forbidden
  (substituting `[]` drops real edges; substituting a non-list breaks §1.6's mapped-slot identity
  guarantee). That whole hazard is **gone**: `dependsOn` is not a block key here (§1.3), so it is never
  masked, and the four codes that read it are **vacuous on this backend** anyway (§5). The masked fields are
  `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`, and the core validator derives **nothing**
  from any of them.

  So the rule is stated positively and narrowly: the mask governs **rendering** — the view shows those cells
  as `unavailable` rather than as their empty values, and the **attention section** reports the entry's
  warnings and epic links as unavailable rather than as absent. Nothing is substituted for a masked field,
  and no core derivation is excluded, because none reads one.

  Two things the mask must still be, so the simplification is not overread. It must be a **mask naming the
  affected entries and fields**, not a substituted field value in the document — otherwise §1.6's
  mapped-slot identity guarantee fails and "the core validator runs unchanged" stops being true. And it
  must be **carried out of `read-document`**, not left implicit, because the entry that owns it is
  discoverable only at parse time. What it need **not** do on this backend is instruct the core to exclude
  anything from a derivation; that clause is dropped from amendment part 2 along with the carriers that
  motivated it.

  **Do not import §6.1.1's withholding here, and do not import this section's non-withholding there.** The
  two remain different cases for a reason that survives the simplification: §6.1.1 removes an **entry** from
  the read, which makes the *pending set* incomplete and so can make the ready set's **head** wrong — the
  ready set is therefore withheld there. A mask removes no entry: every entry is still present with a
  well-formed id and a read `status`, so the pending set and its order are complete, and the ready set is
  withheld under a mask only because `malformed-entry` is **structural** and the existing *view withholds the
  ready set* requirement already withholds it — not because a mask makes it wrong.

**Where `0041_02` actually stands, checked rather than assumed.** `0041_02`'s delta as written supplies
**none** of these affordances, and that is a determined fact now rather than a contingency to discover at apply
time: its `read-document` contract row admits returning "the stored document …, or the fact that no backlog
exists yet, **or a fatal problem** from the fixed problem vocabulary" — fatal only; its own §6.1 decision
points **only the three fatal rows'** `Condition` cells at the backend, leaving every `malformed-entry`
condition core-owned; and it defines no `unavailable` field state anywhere. Its `load` contract likewise has no branch for a
result carrying no document. So the extensions above are **one amendment `0041_02` must land**, in four
parts, stated concretely:

1. `read-document`'s contract row admits a list of **backend-discovered problems** drawn from the nine
   codes — not fatal-only — which the core merges into its own problem list and orders by the core's sort
   key; and the `malformed-entry` row's `Condition` cell gains "plus any condition the resolved backend
   reports". This part is **additive and SHALL NOT absorb the standalone document-less fatal result**: a
   fatal finding that *precludes* a document (`unparseable-file` over an obtained-but-uninterpretable board,
   or a `malformed-file` that leaves no entry able to carry a required field) has no document to ride
   alongside, so the result shape that carries a fatal problem with **no** document must survive part 1 — see
   §5.0 consequence 1. Amending the row so that problems come only *with* a document would leave those two
   conditions unrepresentable, which is a strictly worse hole than the one part 1 closes.
2. The `unavailable` rendering state is named as a consequence of a backend-reported `malformed-entry` on
   `description`, explicitly outside the entry model — carried as a **mask naming the affected entries and
   fields**, not as a substituted field value, so the document stays shape-identical over its **mapped** slots
   to what `local-files` produces (§1.6) and "the core validator runs unchanged" stays true. Two obligations only: the mask travels out of
   `read-document` alongside the document, and a masked field is **rendered** as unavailable rather than as
   its schema empty value, the view's **attention section** included — so a masked `attributionWarnings` or
   `changeEpics` is never presented as an absence. What the amendment must **forbid** is the coercion: a
   masked field SHALL NOT be defaulted to its empty value, which would assert an absence the card does not
   support. **No core-derivation-exclusion clause is requested**, and this is a deliberate narrowing of an
   earlier draft rather than an omission: with `dependencyTracking: false` (§1.7) the maskable fields are
   `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`, and the core derives nothing from any of
   them — `dependsOn` is not a carrier here, so it can never be masked. A `0041_02` amendment that *does*
   specify core-side exclusion satisfies this gate too; one that omits it is sufficient.
3. **`load` must propagate *every* document-less result** — stated as the general rule rather than for the
   reachability outcome alone, because there are **two** such results and an amendment covering one leaves the
   other defined and undeliverable. `0041_02`'s **`load`** contract is still "`read-document`, then
   validation → the document plus its ordered problem list", which has no defined behavior when
   `read-document` returns **no document**, and every command reaches the store only through `load`.

   The two document-less results are (i) §5.0's `unreachable-store` outcome, defined under `0041_02`'s
   explicit delegation, and (ii) the **document-less fatal problem** that part 1 retains — `unparseable-file`
   over an obtained-but-uninterpretable board, or a `malformed-file` leaving no entry able to carry a required
   field. `0041_02` must state that for **either**, `load` **propagates it directly**, performs **no**
   validation and **no** computation, and exposes it to the caller as a result **distinct** from both
   "document + problem list" and "no backlog yet" — the two staying distinguishable **from each other** as
   well, since they render differently (the outcome carries a tool name and transport error; the fatal problem
   carries a problem code). That is what lets `/ptp:backlog` render the shorter fatal-equivalent output for the
   first and the shorter fatal output for the second. The naming and the conditions stay ours (§5.0, §5); only
   the propagation is the core's.
4. **A registered backend may supply `read-document` alone.** `0041_02` states "A **backend** SHALL supply
   exactly two primitives", and its *A backend implements two primitives* scenario says a new backend
   "supplies `read-document` and `write-document` only". Requirements are conjunctive, so that SHALL and
   this capability's "supplies `read-document` only" **cannot both hold** — the same collision §0 resolves
   for the header clause, and it cannot be resolved by an ADDED requirement here either. `0041_02` must
   therefore permit a **read-only registered backend** during this epic's staged rollout and say what
   `commit` does when `write-document` is absent: **refuse, non-silently, naming the backend and the
   unshipped primitive**, never fall back to another store. Without that clause the structural backstop
   §6.2 relies on ("with no `write-document`, a `commit` has nowhere to go") is asserted rather than
   specified, and this slice's registration would contradict the interface it registers through.

   **Part 4 must reach a *second* sentence, not only the "exactly two primitives" one.** The same collision
   recurs one paragraph away and is easy to miss: `0041_02`'s reserved-outcome clause says a backend for which
   failure to reach its store is a routine mode "SHALL report that failure as a **fourth, distinct** outcome of
   `read-document` **and `write-document`**". This backend *is* such a backend — §5.0 defines exactly that mode
   — and supplies **no `write-document`**, so it cannot discharge the `write-document` half of that positive
   obligation. Requirements being conjunctive, that SHALL and this capability's "supplies `read-document` only"
   cannot both hold, by precisely the reasoning that makes the "exactly two primitives" sentence need amending.
   So part 4 must also make the reserved outcome's reporting obligation attach **per primitive** — binding each
   primitive the backend actually supplies, and imposing nothing through a primitive it does not — with
   `commit`'s non-silent refusal being what stands in for the write direction until `0041_05` ships
   `write-document`. Amending one sentence and not the other would leave the registration contradicting the
   interface in a second place while appearing to have been checked.

This slice does **not** patch around the gap and does **not** emit its own `backlog` delta for it: the
`Validation reports a fixed problem vocabulary` and store-interface requirements are exactly the ones
`0041_02` already MODIFIES/ADDS, so a second MODIFIED copy here is the overwrite hazard §0 rejects.
Task 4.7 therefore **files the amendment above against `0041_02` and stops** — patching around it would
mean either inventing a tenth code or silently defaulting a broken block's fields, and §5 exists to forbid
both.

## 6. Consumer wiring

### 6.1 `/ptp:backlog` — the one consumer wired

The command keeps calling the core `load` operation and gains **no** backend test of its own — `0041_02`
resolves the backend once per invocation inside `ptp-backlog`. Its confinement rule, stated precisely: the
registry table is the only place that **maps** a `backlog.system` value to an implementation, and **no
command file and no other skill** may name a backend. `0041_02`'s task 7.4 pins the operative reading: a
`ptp-backlog-store` hit may appear only in `ptp-backlog`'s **registry table**, in the backend skill itself,
and in `README.md`'s skills table. This slice stays strictly inside those three sites — two registry rows, the
new backend skill, one README row — and adds a backend name **nowhere else**, which is why the named
cross-reference an earlier draft planned for `ptp-backlog`'s *Problem codes* section is dropped (§0). What
changes in `commands/backlog.md` is only
what the **rendering** must say when the loaded store was a board:

- **Header** names the **board** (owner, project number, project title, URL) instead of a file path, and
  the version per §2 — alongside, not instead of, the preflight verdict line `0041_03` already places
  there.
- **A new scope note**: unmanaged items (count and titles); entries that are board-archived; the
  block keys it ignored — `createdAt`/`updatedAt` (§3) and any `dependsOn` / `dependencyEvidence` /
  `dependencyRejected` found in a block (§1.5); the statement that **this backend does not track
  dependencies** (`dependencyTracking: false`, §1.7); and — when the resolved namespace cannot
  return archived items — the **degraded-scope** state described immediately below.
- **The dependency cells say *not tracked*, not nothing.** The entries table's `dependsOn` cell and its
  unsatisfied-blockers cell are **still rendered** — the clause requiring them is untouched — but under this
  backend they read *not tracked on this backend* rather than showing an empty dependency list, because an
  empty cell asserts "this entry has no dependencies", which is a claim the backend cannot support (§1.7
  consequence 4) — and the field is not materialized here, so there is no empty value to render (§1.3a). This
  is a presentation of the same cells, and it clears **two** boundaries rather than one. It **does not widen
  §0's one-requirement modification**: the `backlog` view requirement says which cells the table carries and
  says nothing about how an untracked field is displayed, so no second MODIFIED requirement is needed and none
  is emitted. And it **does not add to `0041_02`'s closed enumeration** of `dependencyTracking: false`
  consequences: what the declaration entails — the fields are not tracked — is enumerated there and cited here,
  while how one untracked cell is *displayed* is a rendering rule of the view this capability wires (§1.7
  consequence 4).
- **The ready-set section renders normally**, over the ready set the core `ready-set` operation returns —
  which on this backend is the `pending` entries in ascending `BK-NNNN` order (§1.7). The section's wording,
  its suppression rule, and its order are unchanged; what the view must not do is describe the set as
  dependency-filtered.
- **Unchanged, and required to be:** the six output sections and the shorter fatal rendering; the
  attention section with its three-way `attribution` distinction; the ready-set suppression rule; the
  conditional stale-`in-progress` wording; the starvation classification; no branch guard; no
  `ptp-run-at-model`; no argument; no reconciliation affordance.
- **Empty state** on a board with no entries reads "no entries yet" and names the board — **never**
  `openspec/backlog.json`, which is not this store.
- **Creates nothing, board-shaped:** no project, no missing custom field, no item, no version marker. A
  missing required field is **reported**, never created — the board analog of "no read ever creates the
  file".

### 6.1.0 Registration turns `/ptp:backlog` into a store-reading operation, which changes its failed-preflight obligation

Checked against `0041_03`'s landed text rather than assumed, because the consequence is easy to miss and it
lands on this slice's own wiring.

`0041_03` scopes its STOP by verdict **and** by store access: `misconfigured` and `unavailable` (the read
tier did not fully resolve) "SHALL stop **every** backlog operation that would reach the store, read or
write", while `read-only` (the read tier resolved, a write tool did not) "SHALL NOT stop a read operation".
So `/ptp:backlog` under a `read-only` verdict reads normally — this slice's read path proceeds — and under
`misconfigured` / `unavailable` it is stopped. That much this design already relies on correctly (§5, §5.1).

**What changes is the message it owes.** `0041_03` exempts the reader from the full STOP block on an
explicitly **conditional** ground: "`/ptp:backlog` performs no store read **under a system whose backend is
not registered** — so it does not satisfy the store-access condition above and SHALL NOT be required to emit
the full STOP message, whatever the verdict; its obligation is instead the header verdict line." That was
true when `0041_03` was authored, no GitHub backend then being registered. **This slice registers one.** So
under a GitHub system `/ptp:backlog` now *does* perform a store read, *does* satisfy the store-access
condition, and therefore is no longer covered by that exemption: on a `misconfigured` / `unavailable` verdict
it is a stopping operation and owes the **full STOP message**.

**That obligation is *additive*, and saying "rather than the header line" would be wrong.** `0041_03`'s
header verdict line comes from a **different** requirement — *The preflight verdict is surfaced read-only and
every writer refuses up front* — which is unconditional: `/ptp:backlog` "SHALL surface the preflight verdict
as a read-only line in the header of **whatever it renders**", and its position "SHALL be unchanged whether
the sections below it are populated or absent". Registration ends only the **exemption from the full STOP
block**; it does not touch that SHALL. So a read-stopping verdict renders **both** — the header verdict line
**and** the full STOP message — and an implementation that substitutes one for the other violates a
requirement that was never in question. Everywhere this design, the tasks, and the delta describe the change,
the phrasing must be *"not merely the header line"*, never *"rather than the header line"*.

Two consequences, neither of which this slice may leave implicit:

1. **This slice's own wiring must say so.** The failed-preflight exit is `0041_03`'s STOP (unchanged, cited,
   never restated) — but the rendering `commands/backlog.md` performs on that exit now carries the full STOP
   block **alongside** the header verdict line, not in place of it. That is distinct from the
   **post**-preflight `unreachable-store` exit, which
   renders the *shorter fatal output*. **Three exits, two rendering shapes** — the count stated carefully,
   since "three renderings" would be an overcount: failed preflight → the STOP block plus the header verdict
   line; post-preflight unreachable → the shorter fatal output naming the `unreachable-store` outcome;
   obtained-but-uninterpretable → the **same** shorter fatal output, differing only in naming an
   `unparseable-file` problem row. The error to avoid is conflating the first with either of the other two.
   Task 7.5a covers it.
2. **A non-blocking note back to `0041_03`.** Its scenario *The read-only view under a GitHub system with a
   failing preflight* has the reader render a header carrying the verdict on an `unavailable` verdict, and its
   *backend is not registered* scenario is the one the exemption sentence was written for. Once a backend is
   registered those read naturally as being in tension with the STOP requirement's own scoping. The
   reconciliation is `0041_03`'s — narrow the exemption sentence and re-scope that scenario to the
   not-registered case it names — and is **non-blocking** for the same reason the writer-refusal note is
   (§6.2): the safe direction is available and costs no correctness, since emitting the fuller message is
   never the unsafe error. The unsafe error would be rendering an entries view over a store that was never
   read, which neither reading permits.

### 6.1.1 Degraded scope: when archived items are unreachable

An earlier draft handled this in one bullet and got two things wrong, so it is settled here.

The state: the resolved namespace can enumerate items but **cannot return archived ones**. This is a
**transport capability limit**, not a document defect, so it raises **no problem code** — and the read
still proceeds, because a view that refuses over a limit it can describe is useless. But "proceeds" has to
be qualified in two ways an unqualified bullet got wrong:

**How the read *knows*, which must be stated because it cannot be inferred.** Archive reachability is read
from **`0041_03`'s preflight record** — the capability facts that skill already publishes about the
resolved namespace — and is **never inferred from the result set**. The inference is unsound in the
obvious direction: a complete fetch of a board that simply has no archived cards returns exactly what an
archive-limited transport returns, so "zero archived items came back" establishes nothing. If the preflight
record does **not** carry archive reachability as a capability fact, that is a **non-blocking dependency note
recorded against `0041_03`** (checked at task 1.1a alongside the `0041_02` gate), not something to guess
here. **Non-blocking, unlike the `0041_02` amendment**, precisely because a safe fallback exists: the
`0041_02` gap's only workarounds are a tenth code or a silent default, both forbidden, whereas an unknown
archive reachability has a fallback that costs a ready set rather than correctness. Until it is available the read must **not** claim a scope it cannot establish: it degrades and says
so, which is the safe direction — withholding allocation and the ready set costs a user a ready set,
whereas wrongly assuming full scope costs them a reused id.

1. **Allocation is `unavailable`, not "computed over the non-archived items".** §4 step 1 requires a
   complete fetch precisely because `max+1` over a partial id space reuses a live id. An unreachable
   archived tier **is** a partial id space, so the view renders the next id as `unavailable (archived items
   unreachable)` and **no id is allocated** — the same outcome as a partial page fetch, reached without
   calling it a document defect. `0041_05` inherits this as writer-ineligibility (§6.3 seam 3).
2. **The ready set is withheld, because an incomplete pending set can put the wrong entry at its head.**
   This is where `dependencyTracking: false` changes the reasoning but **not** the outcome, so both halves are
   stated. The **old** reason no longer applies: a visible entry whose `dependsOn` named an unreturnable
   archived entry would have been reported as pointing at a nonexistent id, fabricating an `unknown-id` — and
   that cannot happen here, because no entry carries a `dependsOn` at all (§1.7). The graph-derived codes
   `unknown-id`, `cycle`, and `depends-and-rejected` are **vacuous on this backend** (§5), so under degraded
   scope they are neither reported nor withheld: there is nothing to withhold, and saying "withheld" would
   imply a graph was checked. `self-edge` is vacuous for the same reason.

   The **ready set is still withheld**, on its own ground: the ready set is the `pending` entries in ascending
   `BK-NNNN` order, and an unreachable archived tier means the **pending set is incomplete** — a `pending`
   archived entry with a lower number would have come first, so the *head* of the order, which is exactly what
   a runner consumes, may be wrong. Withholding it costs a user a ready set; showing it risks handing a runner
   the wrong entry. The view therefore withholds the ready set and says **why** in the scope note.

   The still-reported set is named exactly, rather than by a "single entry" paraphrase: **`malformed-entry`,
   `unsupported-version`, `unparseable-file`, `malformed-file`, and `duplicate-id` among the visible
   entries.** The criterion is not "judgeable from one entry" — `duplicate-id` is pairwise — but **soundness
   over a subset**: each of these can only ever be *missed* when an entry is unreturnable, never manufactured.
   The criterion is unchanged; what changed is that the codes it excluded are now excluded by vacuity instead.

   The residual false **negative** is accepted and stated: an archived entry sharing an id with a visible one
   yields no `duplicate-id` under degraded scope. It is harmless because the state is already
   writer-ineligible (`0041_05`, §6.3 seam 3) and allocation is already `unavailable`, so nothing acts on the
   incomplete judgement — which is exactly why a *missed* code is tolerable here and a *false* one is not.

The alternative — treating an unreachable archived tier as an `unreachable-store` outcome and rendering
nothing — was rejected as over-strict for a read-only view whose entire purpose is to make a board visible: a user with
no archived cards would be locked out by a capability they never used. Withholding exactly the computations
that a partial id space makes wrong, and naming them, is the honest middle.

### 6.2 Every writer still refuses

`/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, and `/ptp:backlog-continue` refuse with a
stated reason under a GitHub Projects system, naming the write path as not yet shipped (the landed wording
names the read path alongside it — the stale-guard consequence below) — and **never
silently fall back to `openspec/backlog.json`**. A fallback would split one backlog across two stores,
which is the unrecoverable outcome this epic's contract exists to prevent.

**`0041_03` already installs that refusal** in all four command files (its Impact names each of them, and
its refusal reports both the preflight verdict and that the GitHub paths are unimplemented). So this slice
**verifies** those four refusals and installs none of its own — the failure mode to avoid here is a second,
divergently-worded refusal in the same file.

**One stale-guard consequence, checked against `0041_03`'s landed text rather than assumed.** That
requirement is guarded *"While the GitHub **read and write** paths are absent"*, its refusal reports *"that
the GitHub **read/write** paths are not yet implemented"*, and its passing-preflight scenario repeats the
same conjunction — wording that was exactly right when `0041_03` was authored, both paths then being absent.
**This slice ships the read path**, which falsifies that conjunction in two ways: the requirement's
antecedent lapses (so the SHALL stops obliging the refusal it installed), and the message becomes
self-contradicting (a user is told the read path is unimplemented in a repository where `/ptp:backlog`
renders the board). The correction belongs to `0041_03` — narrow the guard, the refusal content, and the
scenario to the **write** path alone — and is recorded as a **non-blocking dependency note against
`0041_03`** (checked at task 1.1a alongside the archive-reachability note).

**Non-blocking, and why**, on the same criterion §6.1.1 applies: a safe fallback exists and costs no
correctness. This capability's own writer-refusal requirement is therefore written to **carry the
obligation itself** — writers SHALL continue to refuse under a GitHub Projects system while the write path
is unshipped — rather than merely pointing at `0041_03`'s SHALL, so the prohibition survives its guard
lapsing. `0041_03` stays the owner of the refusal's **placement and message shape**, cited and not
duplicated, so no second refusal is installed either way; what this slice must not do is *assert* that the
landed wording names the write path alone, because it does not.

The structural belt-and-braces is that this slice registers a
backend supplying **only** `read-document`: with no `write-document`, a `commit` has nowhere to go even if
a refusal were bypassed — a backstop that **holds only once `0041_02` lands §5.4 amendment part 4**, which is
what permits a read-only registered backend and specifies `commit`'s non-silent refusal in place of an
unspecified failure. Until then the backstop is an intention, not a contract, which is why that amendment
is listed as blocking rather than advisory.

### 6.3 Named seams for `0041_05`

Recorded here so the write path inherits them deliberately rather than rediscovering them:

1. **An unparseable block on an entry a write would touch.** Writer eligibility permits proceeding past
   a non-`id` `malformed-entry`, but rewriting that block destroys the user's text. `0041_05` must either
   preserve it verbatim or refuse that one entry.
2. **A `Status` option that does not exist on the board** for a value the write needs (§1.4, row 4).
3. **Writer-ineligibility from unreachable archived items** (§6.1).
4. **The board stamps `updatedAt` itself** (§3). Core rule 7 stays in force: core `commit` still bumps
   `updatedAt` in memory, and `0041_05`'s write must **drop** that value rather than persist it — so it
   must not write the field, must not read UI-driven stamp movement as its own bump, and must not report
   the discarded in-memory bump as the stored value. `0041_05` also inherits the **open interface question**
   that §3 files: `0041_02`'s *complete document, never partially* clause does not address a field whose carrier
   the store maintains, so `0041_05` must land that one clause on `0041_02` — a store-maintained carrier is
   persisted by the store, and a writer omitting it has not written partially — **before** its write path can
   claim conformance. It is a prerequisite of `0041_05` and **not** of this slice, which ships no
   `write-document` and can never perform the discard; this slice supplies only the carrier fact the clause
   rests on.
5. **The block's canonical serialization** is defined in §1.5 and performed by `0041_05`.
6. **The `atomic` capability declaration** is a property of writing and is `0041_05`'s to make (§1.7). This
   slice ships no write primitive and declares no value, which under `0041_02`'s omission rule leaves this
   backend held to `atomic: true` — **vacuously**, there being no `write-document` for that guarantee to bind.
   `0041_05` must therefore declare **`atomic: false`** in the store skill **explicitly** and carry `0041_02`
   §3.5's four-part substitute contract (ordered write sequence with `status` dispatched last, explicit
   partial-failure report, re-read-before-write, fail-stop with no compensating writes). Shipping
   `write-document` while still declaring nothing would silently hold a board to an atomicity it cannot give.
   **One overlap to collapse, recorded rather than discovered at apply time:** `0041_05`'s delta as currently
   written declares **both** `atomic: false` **and** `dependencyTracking: false` in one requirement, and the
   second of those is **this** slice's declaration. Only **one** `dependencyTracking: false` declaration may
   exist on the backend, so at `0041_05` apply time the duplication collapses — `0041_05` declares
   `atomic: false` and **cites** rather than restates the `dependencyTracking: false` this slice already
   landed. **Non-blocking** for this slice, which lands first and so cannot yet be in conflict, and
   `0041_05`'s to resolve; recorded here so the pair is never read as two competing declarations.
7. **A detection-invoking writer against a backend with nowhere to record an edge.** `dependencyTracking:
   false` (§1.7) means a write path has no carrier for `dependsOn`, `dependencyEvidence`, or
   `dependencyRejected`, so `ptp-backlog`'s dependency-detection contract — a writer's obligation, never
   invoked by this slice — has no write target here. **The disposition is not `0041_05`'s to choose**, and an
   earlier draft of this seam wrongly said it was: `0041_02` already settles it, requiring that dependency
   detection *"SHALL be a `dependencyTracking: true`-only process"* which *"SHALL NOT be invoked"* against a
   non-tracking backend, that `/ptp:backlog-add`'s detection step is a **no-op**, and that
   `/ptp:backlog-edit`'s edge / evidence / rejection write points **do not exist**. So the seam `0041_05`
   inherits is a **wiring** obligation, not a decision: it wires those already-stated gates — detection not
   invoked, add's detection step a no-op, no edit write point created — and specifically must not run detection
   and discard the result, and must not substitute a refusal for the no-op. Also its own: **never writing**
   those three keys into the block, while **preserving** any a human put there as unrecognized keys (§1.5).

## 7. The sibling surfaces this slice binds to

The siblings were authored concurrently, but their artifacts are now readable and this slice binds to
their **actual** surfaces rather than to assumed ones:

| Sibling | Actual surface | This slice's dependence |
|---|---|---|
| `0041_01` | `backlog.system` resolving `local-files` (default) / `global-github-projects` / `custom-github-projects`, plus `backlog.mcpServer`, `backlog.projectOwner`, `backlog.projectNumber` | reads the resolved system and the board coordinates; defines no config key, and adds no fourth value. "A GitHub Projects system" throughout means either GitHub value |
| `0041_02` | `ptp-backlog` keeps the semantics and gains `## Store operations` (primitives `read-document` / `write-document`; core operations `load`, `allocate-id`, `ready-set`, `commit`) and `## Backend resolution` (a registry mapping a `backlog.system` value to a backend store skill; `local-files` → `ptp-backlog-store-local-files`), plus two backend **capability declarations** — `dependencyTracking` and `atomic` — which a backend states **in its own skill**, the registry table staying a two-column value→skill map with no capability cell, and an **omitted** declaration meaning `true`. **Verified gaps (four):** `read-document` may return only a **fatal** problem; backend-supplied conditions reach only the three fatal codes and there is no `unavailable` field state; **`load` has no branch for a result carrying no document**, so §5.0's reachability outcome could not reach a consumer; and a backend "SHALL supply exactly two primitives" — plus, one paragraph away, the reserved outcome being owed from "`read-document` **and `write-document`**" — both of which forbid the read-only registration this slice performs | supplies the **`read-document` primitive** and the *Fatal-condition mapping* for this backend, and **nothing else**; `load` / `allocate-id` / `ready-set` are core and run unchanged. **Declares `dependencyTracking: false` in its own store skill** — covering both `backlog.system` values that resolve to it — and adds **no capability cell to the registry rows** (§1.7; an earlier draft of this slice put the flag on the rows, which is the wrong mechanism, not merely different wording). Declares no value for `atomic`, so it is held to `atomic: true` **vacuously** pending `0041_05`'s explicit `atomic: false`; if the declaration name or mechanism differs at apply time, the landed name is used and the declaration is stated in prose in the store skill — a **non-blocking** note, since no behavior here depends on the mechanism existing, only on the declaration being discoverable in the backend's own file. **All four gaps are one prerequisite amendment on `0041_02`**, specified in §5.4 and **blocking** per `proposal.md > Risks` — this slice cannot be applied until `0041_02` lands it |
| `0041_03` | `skills/ptp-github-projects-mcp/SKILL.md` — a **transport-only** contract (namespace derivation, the closed eight-tool set, the capability preflight and its five verdicts, the preflight record, the non-silent STOP), plus the header verdict line and all four writers' up-front refusal, the latter guarded *"while the GitHub **read and write** paths are absent"* and reporting *"the GitHub **read/write** paths are not yet implemented"* | calls the preflight and reads `namespace` from its record. A **failed** preflight terminates through `0041_03`'s STOP, **not** as a problem code and **not** as §5.0's outcome; only a verdict that admits reading can reach §5.0's `unreachable-store` outcome or §5's codes. Also reads **archive reachability** from that record (§6.1.1); if the record does not carry it, that is a **non-blocking** dependency note and the read degrades conservatively rather than stopping. **Three non-blocking notes total**, each recorded at task 1.1a and each arising from the same root cause — registration and the read path landing — so none is a surprise: (1) archive reachability may not be a published capability fact (§6.1.1, above); (2) registration ends the reader's exemption from the **full STOP message** and puts `0041_03`'s failing-preflight reader scenario in tension with its own STOP scoping, so that exemption sentence and scenario need re-scoping to the not-registered case (§6.1.0); (3) shipping the read path lapses the **writer-refusal guard** and staleifies its message, so `0041_03` must narrow both to the **write** path — meanwhile this capability's own requirement carries the refusal obligation rather than leaning on `0041_03`'s lapsed SHALL (§6.2) |

**Two consequences worth stating, because an earlier draft of this design got both wrong.**

1. **This slice's host file is a new `0041_02` backend store skill, not `0041_03`'s transport skill.**
   `ptp-github-projects-mcp` is deliberately transport-only and its non-goals exclude any read path, while
   `0041_02` states that `0041_03`–`0041_05` "add the second row and a sibling file". So §§1–5 land in
   `skills/ptp-backlog-store-github-projects/SKILL.md`, named for `0041_02`'s
   `ptp-backlog-store-<backend>` convention, and it cites `ptp-github-projects-mcp` for transport rather
   than restating any of it.
2. **Registration is the wiring, not a command-level branch.** `0041_02` resolves the backend once per
   invocation inside `ptp-backlog`; its rule is that the registry table alone **maps** a `backlog.system`
   value to an implementation and that no **command file** and no **other skill** names a backend (§6.1
   states the precise reading, pinned by `0041_02`'s task 7.4 to the registry **table**, the backend skill, and
   README — which is why §0 drops the named cross-reference an earlier draft planned).
   So this slice adds **two registry rows** — `global-github-projects` and
   `custom-github-projects`, both → `ptp-backlog-store-github-projects` — and writes **no**
   `if system == …` step into `commands/backlog.md`. The command keeps calling `load`.
