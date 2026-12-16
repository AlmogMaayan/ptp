# Design — `0042_03_github-projects-read-path`

The substance behind `proposal.md > Design`. Four things are settled here and nowhere else: the
**field-mapping contract** (ten entry field slots onto six board carriers, two of which must
pre-exist), the **`BK-NNNN` allocation algorithm over board items with no persisted counter** and its
complete-fetch precondition, **timestamp reconciliation** against the board's own stamps, and the
**problem-code table restated over board-shaped defects** plus the distinct `unreachable-store`
outcome. The read protocol and `/ptp:backlog`'s rendering follow from them.

Source: `openspec/changes/0042_03_github-projects-read-path/brainstorm.md`, and — carried forward and
de-abstracted — `openspec/superseded/0041_04_github-projects-read-path/design.md`.

## 0. Where this lands, and why

### 0.1 One store, so one skill

`skills/ptp-backlog/SKILL.md` stays the single source of truth for the backlog. It keeps the entry
model, the status enum and its transition table, the problem codes with their fatal/structural split
and writer eligibility, the ready set, and the recovery machinery. This slice **replaces its store
half**: the section describing a JSON file at `openspec/backlog.json`, its serialization, its version
key, its whole-file read-modify-write IO protocol, and its file-derived allocation input become the
board mapping, the board's version marker, a read protocol, and a board-derived allocation input.

There is **no** second skill. The superseded attempt put the mapping in a
`ptp-backlog-store-github-projects` backend skill because a registry mapped a `backlog.system` value to
one of two implementations. With one store there is no registry, no resolution, no capability
declaration and no second implementation, so a separate file would add a hop and a
naming convention for a set of exactly one. Transport stays where `0042_02` puts it (namespace
derivation, the tool set, the preflight, the verdict record); `ptp-backlog` **cites** it and restates
none of it — the same relationship `ptp-backlog` already has with `ptp-change-selector`.

### 0.2 Spec placement: a narrow `backlog` edit, one new capability, two retirements

The delta is in four parts — two substantive, two retirements of sibling claims this slice falsifies.

**`specs/backlog/spec.md`** loses the file-shaped requirements and gains store-agnostic replacements.
The replacement is done as **REMOVED + ADDED under a new name**, not as MODIFIED, for two reasons that
are both about correctness rather than taste. First, a MODIFIED block replaces the requirement
wholesale at archive time, so a MODIFIED written now — against a spec that still carries `dependsOn`,
`dependencyEvidence`, `dependencyRejected` and four graph problem codes — would **silently reintroduce
everything `0042_01` deletes**. Every one of the requirements this slice must change is one `0042_01`
also edits, so the hazard is not hypothetical. Second, a requirement titled *"The backlog **file** has a
versioned v1 schema"* cannot be repaired by editing its body; the title is the thing that is wrong, and
OpenSpec matches a MODIFIED block by its header. REMOVED + ADDED is order-independent given the declared
dependency (`0042_01` archives first, its MODIFIED applies, then this slice removes the requirement
outright) and says plainly what happened.

**`specs/backlog-github-projects/spec.md`** is a new capability carrying everything board-shaped. The
split is real rather than administrative: the entry model, the status enum, the ready set and the
view's six sections would survive a change of store; the field mapping, the version marker, the option
table, the fetch precondition and the `unreachable-store` outcome would not. It also keeps this slice's
additions structurally unable to overwrite a sibling's edit to the epic's most contended capability —
`0042_01`, `0042_02` and `0042_04` all touch `backlog`, and two changes each emitting a MODIFIED copy
of one requirement validate individually and then silently overwrite each other at archive time.

Sharing a capability **file** with `0042_02` is safe if it happens: ADDED requirements from different
changes merge per requirement, so the only rule is that requirement **names** must not collide. Task
1.2 checks the landed names.

**`specs/config/spec.md` and `specs/github-projects-mcp/spec.md`** each retire exactly one `0042_02`
requirement. `0042_02` shipped deliberately inert and said so **in its published requirements**, not
only in its prose: `config`'s *"backlog.\* completeness is a verdict, and the keys are resolve-only"*
states that no consumer reads a resolved value and that *"the epic backlog SHALL remain the local
`openspec/backlog.json` file"*; `github-projects-mcp`'s *"The transport contract is defined but consumed
by nothing in this change"* states that nothing runs the preflight. This slice is the first consumer of
both and deletes the local file as the store, so both requirements become **false on the day this slice
archives**, and a published spec asserting the backlog is a local file next to one asserting it is a
board is not a contract anyone can read.

The criterion is this slice's own, already applied inside `backlog` to *This change ships the backlog
contract without a writer*: a requirement making a **forward-looking claim this change falsifies** is
retired rather than left to contradict the store contract. Applying it to one capability and not to two
others would have been arbitrary.

Both are done as **REMOVED + ADDED under a new name**, for the same reason as in `backlog`: each
requirement's *title* names the property that is now wrong (`resolve-only`, `consumed by nothing`), and
OpenSpec matches a MODIFIED block by its header. Every surviving clause — the completeness rule, its two
prohibitions, the never-silently-proceed absolute, the namespace-from-the-record rule, the per-verdict
stop scoping — is carried into the replacement verbatim in substance. Nothing about the three
`backlog.*` keys themselves, the namespace rule, the tool set, the preflight or the STOP message is
touched: this slice **consumes** them and redefines none of them, exactly as its non-goals say.

`0042_04` inherits the same obligation for the *write* half of those claims and is told so in §7.

### 0.3 What this slice deliberately does not touch

The ready set's **definition** (`0042_01`'s, unchanged: the `pending` entries in ascending numeric
`BK-NNNN` order — its requirement is retired and re-added only to narrow the determinism clause from a
"saved file" to the produced document, per §7.10), the
ready-set suppression requirement, the stale-`in-progress` flag, the status transition table and its
guards, the recovery machinery, `ptp-change-selector`, and the four writer commands beyond **installing**
their up-front refusal (§5.2) and removing surviving claims that a local file is read or written. Their
step order, their mutation vocabulary and their recovery machinery are untouched.

## 1. The field-mapping contract

### 1.1 Membership — decided before any field is read

**A board item is a backlog entry if and only if its `Backlog ID` field carries a non-empty value
after trimming surrounding whitespace.**

The trim is part of the membership test, and the boundary is worth stating because the two readings
differ sharply. A field holding `"   "` is non-empty raw and empty trimmed. Read as an entry it is a
`malformed-entry` on `id`, which under writer eligibility makes the whole store **writer-ineligible** —
a full lockout produced by someone typing a space. Read as unmanaged it is a harmless reported card. So
membership tests the **trimmed** value, and `""`-after-trimming is **not** in the malformed-id set: a
malformed id is a **non-empty trimmed** value that is not a well-formed `BK-NNNN`.

Consequences:

- An item with **no** `Backlog ID` is an **unmanaged item**: not an entry, excluded from `epics`,
  excluded from allocation, **reported** by the view, and **not a defect**. A human dragging a card onto
  the board, or an ordinary issue tracked there, produces exactly this.
- An item **with** one is an entry, whatever its content type (**draft issue, issue, or pull request** —
  all three expose a title and a body) and whether or not it is **archived**.
- An entry whose id is non-empty-after-trimming but **malformed** (`bk-1`, `BK-x`, `BK-123`) is a
  `malformed-entry` on `id`.

This ordering is what keeps the mapping consistent with *an absent required field is a `malformed-entry`
and is never defaulted*: an unmanaged item never became an entry, so no required field of it was absent.

**Field-name matching** is case-insensitive with surrounding whitespace trimmed (`Backlog ID`,
`backlog id`, `  Status  `). Nothing further is inferred — a differently-named field is a *missing* field.
A **normalized-name collision** on either required carrier is `malformed-file` and **fatal**, naming both
colliding field names, because every available tie-break (first-declared, last-declared, the non-empty
one) is a silent guess at which value is the entry's — the coercion this whole section forbids.

### 1.2 The item body: prose, then a sentinel block

````text
<free prose — this is `description`>

<!-- ptp-backlog:begin -->
```json
{ "changeEpics": [{ "id": "0042", "attribution": "terminal-report" }], "notes": "…" }
```
<!-- ptp-backlog:end -->
````

- `description` is the body **before** the `begin` sentinel, trailing blank lines trimmed. **A body with
  no sentinel is entirely `description`**, under the same trim, and every block-carried field reads as
  its empty value.
- HTML comments render invisibly on GitHub, so the card stays readable.
- **Region grammar.** Exactly **one** fenced code block is accepted inside the region; its language tag
  must be `json` or empty; prose around the fence **inside** the region is allowed, is **not** part of
  `description`, and is preserved verbatim for a future writer.
- Only the **first** sentinel pair is the block. A second `begin` is ordinary text. Text **after** the
  `end` sentinel is preserved verbatim and is **not** part of `description`.

**The malformed boundaries, decided rather than left to the implementer.** Every row is a body a human
can produce by hand, and in each the wrong answer is a *silent* one — metadata quietly becoming prose,
or a broken block quietly reading as "no metadata". The rule throughout: **a body that announces
metadata and fails to deliver it is a defect, never a default.**

| Body shape | `description` | Block-carried fields | Problem | Preserved |
|---|---|---|---|---|
| no `begin` sentinel anywhere | the whole body | their **empty values** | none — a card with no metadata is ordinary | the whole body |
| `begin` … `end`, fence holds a JSON **object** | text before `begin` | read from the object | none | text after `end`, unknown keys |
| `begin` with **no matching `end`** | text before `begin` | **unavailable** | `malformed-entry` on `description` | everything from `begin` onward, verbatim |
| an `end` with **no preceding `begin`** | the whole body, `end` line included | their **empty values** | none — a stray line announces nothing | the whole body |
| region holds **no fenced block**, or its only fence carries a tag other than `json`/empty | text before `begin` | **unavailable** | `malformed-entry` on `description` | the region verbatim |
| region holds **two or more** fences | text before `begin` | **unavailable** | `malformed-entry` on `description` — never "take the first" | the region verbatim |
| fence contents **not valid JSON** | text before `begin` | **unavailable** | `malformed-entry` on `description` | the region verbatim |
| valid JSON that is **not an object** (`[…]`, `"s"`, `7`, `null`) | text before `begin` | **unavailable** | `malformed-entry` on `description` | the region verbatim |
| object with a **duplicate member name**, top level or inside a `changeEpics` element | text before `begin` | **unavailable** | `malformed-entry` on `description` — never "last member wins" | the region verbatim |

Two notes on the choices. **`description` carries the problem** because the body is the offending
carrier, so one broken body yields **one** problem rather than four. **A stray `end` is deliberately
benign** — unlike a `begin`, it announces nothing, and failing a card over one pasted line would be
over-strictness. A **duplicate member name** is decided here rather than deferred to the parser: it is
*valid* JSON (RFC 8259 leaves the behavior to the implementation), so it reaches neither the
not-valid-JSON row nor the not-an-object row, and leaving it to the parser is exactly the "silently
picks a value" outcome §1.1 refuses for a field-name collision.

In every unavailable row the region is preserved **byte-for-byte**, which is what makes `0042_04`'s
never-destroy-the-user's-text obligation satisfiable.

### 1.3 The ten field slots — six carriers

| # | Entry field | Required on read | Carrier on a Projects v2 board | Value when an optional carrier is absent |
|---|---|---|---|---|
| 1 | `id` | **yes** | the **`Backlog ID`** TEXT custom field — its presence is what makes the item an entry | n/a (no value ⇒ not an entry) |
| 2 | `title` | **yes** | the item content's **title** | n/a (empty title ⇒ `malformed-entry`) |
| 3 | `description` | no | the item **body**, everything before the `begin` sentinel | `""` (empty body) |
| 4 | `status` | **yes** | the board's **`Status`** SINGLE_SELECT, through §1.4 | n/a (no option set ⇒ `malformed-entry`) |
| 5 | `changeEpics` | no | block key `changeEpics` (array of `{ id, attribution }`) | `[]` |
| 6 | `attributionWarnings` | no | block key `attributionWarnings` | `[]` |
| 7 | `runBaseline` | no | block key `runBaseline` | `null` |
| 8 | `createdAt` | no | the **board item's own `createdAt`**, normalized (§3) | `null` |
| 9 | `updatedAt` | no | the **board item's own `updatedAt`**, normalized (§3) | `null` |
| 10 | `notes` | no | block key `notes` | `""` |

**Six carriers in three groups:** two **required custom fields** (`Backlog ID`, `Status`); two
**positional carriers on the item itself** (its title, and its body — whose prose is `description` and
whose sentinel block carries the four block keys); and two **board stamps**.

Top level:

| Document key | Carrier |
|---|---|
| `version` | the marker line in the project's `shortDescription`, else its `readme`; **no candidate ⇒ `1`** (§2) |
| `epics` | the board's **entries** (§1.1), sorted **ascending numeric id** — never board or column order. A malformed id orders after every well-formed one; two entries sharing an id (a `duplicate-id` board, which still renders) are ordered between themselves by their **board item node ids**, the same total key §4.3 uses |

**Only two custom fields must exist** for a board to be usable — *must exist*, not *may exist*: a board
carrying `Priority`, `Iteration`, `Assignees` and a team's own field alongside them is fully usable, the
extras being preserved by construction (§1.5). The requirement is a floor of two, never a cap of two.
A missing **required** carrier — or one present with the **wrong type** (`Backlog ID` not TEXT, `Status` not SINGLE_SELECT) — is
`malformed-file` and **fatal**: no item on that board can yield a required field, and guessing a value
out of a differently-typed field would be the coercion this mapping forbids. A missing **optional**
carrier is **not a defect** — the tolerant read supplies the empty value **in memory only**.

**A board with both required fields and zero items carrying a `Backlog ID`** is a successfully-read,
genuinely **empty** backlog. It is the **only** state that may render as "no entries yet" (§4.2).

### 1.4 The `status` option table

Matched on the selected option's **name**, case-insensitively, whitespace-trimmed:

| Entry `status` | Accepted option names |
|---|---|
| `pending` | `pending`, `Todo` |
| `in-progress` | `in-progress`, `In Progress` |
| `done` | `done`, `Done` |
| `blocked` | `blocked`, `Blocked` |
| `cancelled` | `cancelled`, `Cancelled`, `Canceled` |

Four situations, deliberately landing in four different places:

| Situation | Outcome |
|---|---|
| the selected option's name is **outside the table** (`Needs review`) | `malformed-entry` on `status`, **never coerced** to a nearby value |
| the item has **no `Status` value set** (a real Projects state) | `malformed-entry` on `status` — `status` is required-on-read and is never invented |
| the board **has no `Status` field**, or it is not a SINGLE_SELECT | `malformed-file`, **fatal** |
| the board's `Status` field **lacks an option** for some enum value | **not a read defect at all** — no item can carry an option that does not exist. It becomes `0042_04`'s problem when it needs to *write* that value (seam 2) |

Because `status` is now the **whole** of the readiness predicate, this refusal-to-coerce carries weight
it did not carry when a dependency graph shared the load: misreading `status` is the only way a board
defect could widen the ready set.

### 1.5 Preservation, in two scopes, and the block's canonical form

1. **Inside the block** — at its top level **and inside a `changeEpics` element** — an unrecognized key
   survives with its name and its **complete nested value**. It is **not** a validation problem and is
   **reported as ignored**.
2. **Board custom fields the mapping does not recognize** (`Priority`, `Iteration`, `Assignees`, a
   team's own field) are preserved **by construction**: never read into the entry model, never written,
   never removed.

**The block's recognized keys are exactly four.** A name outside that set is unrecognized whatever the
entry model calls it — so a hand-written `createdAt`, `updatedAt`, `dependsOn`, `dependencyEvidence`, or
`dependencyRejected` block key is retained, reported as ignored, and read into nothing. They are
deliberately **not** `malformed-entry`: refusing a card over a harmless key would break a board over a
hand edit.

**The block's canonical form is defined here and performed by `0042_04`:** the four recognized keys in
the entry model's order (`changeEpics`, `attributionWarnings`, `runBaseline`, `notes`), then
unrecognized keys ascending lexicographically by key name; within a `changeEpics` element, `id` then
`attribution` then its unrecognized keys under the same rule; `changeEpics` elements keep their **array
order as read**, array position being data; inside an **unknown** value the structure is emitted exactly
as read and never re-sorted.

**The sentinel pair is written when at least one block-carried field is non-empty, or an unknown key
exists, or the region has preserved text bound to it.** The third condition is necessary rather than a
hedge: in-region prose and post-`end` text are anchored by the sentinels and by nothing else, so
dropping the pair and re-emitting a trailing note leaves it **indistinguishable from `description`** and
the next read swallows it — a silent change to the user's text.

### 1.6 What a read returns

Two things, deliberately separate:

1. the **document** `{ version, epics }` in the in-memory shape the validator and the ready set already
   consume unchanged, plus the ordered problem list and an **unavailable mask**;
2. a **handle table keyed by the board item's node id** — `nodeId → { itemId, backlogId, contentType,
   isArchived }`, where `backlogId` is the **raw** value as read (possibly malformed, possibly shared
   with another row).

**The mask** names the affected entries and fields; it is never a substituted value in the document.
An entry field is masked `unavailable` **only** as a consequence of a `malformed-entry` on that entry's
`description` (§1.2), and it governs **rendering**: the view shows those cells as `unavailable` rather
than as their empty values, and the **attention section** reports the entry's warnings and epic links as
unavailable rather than as absent. Nothing the validator computes reads one of the four block-carried
fields, so nothing has to be excluded from a derivation.

**Why the node id keys the handle table, not `BK-NNNN`.** Keying by backlog id looks natural and is
wrong in two cases this design admits. A **duplicated** valid id is a supported structural read
(`duplicate-id` leaves both entries renderable), so a `BK-NNNN`-keyed table would silently lose one
item's handle — a silent drop, in the one design that forbids them. And a **malformed** id is still an
entry (§1.1), so it has no well-formed key at all, while §4.3 needs exactly that entry's node id to
order its problem. The node id is present, unique and total over every item.

The `BK-NNNN` → handle lookup `0042_04` needs is a **derived** view, well-defined precisely when the
store is **writer-eligible** — no `duplicate-id`, no `malformed-entry` on an `id` — which is exactly the
condition under which a write may proceed at all. The handles stay **outside** the entry objects, so the
entry model gains no ptp-invented field for unknown-key preservation to reason about.

## 2. The version gate on a store with no `version` key

**Candidate detection and value parsing are two steps, deliberately separated.** A single regex
conflating them leaves a silent hole: `^\s*ptp-backlog-version:\s*(\S+)\s*$` does not match
`ptp-backlog-version:` with nothing after it, so such a line would fall through to "absent" and read as
v1 — a silent coercion in the one section written to forbid them.

1. A **marker candidate** is any line matching `^\s*ptp-backlog-version:` — the key present, whatever
   follows.
2. The **value** is whatever follows the colon, trimmed. An **empty** value is a present-but-invalid
   marker — `malformed-file`, exactly like `abc` or `0` — never "absent".

**Precedence.** The **first candidate in `shortDescription`** wins; `readme` is consulted **only when
`shortDescription` carries no candidate at all**. A malformed candidate in `shortDescription` is
therefore fatal even if `readme` holds a well-formed one — the alternative lets a stale description be
quietly overridden, and "search on until something parses" is how a version gate stops gating.

| Marker | Read | Write (`0042_04`) |
|---|---|---|
| integer `1` | read normally | write normally |
| integer **> 1** | **refuse** — `unsupported-version`, naming found and supported | **refuse** |
| present, non-integer, **empty**, or **< 1** | **refuse** — `malformed-file` | **refuse** |
| **no candidate in either string** | **read as `version: 1`** (synthesized in memory) | permitted |

The last row is the **one deliberate divergence** from the file gate, where an absent `version` was
`malformed-file`. Recorded so a later maintainer does not "fix" it: on a board the marker is a
convention on a **human-edited description string**, not a document key a writer controls, so its
absence cannot distinguish "written by ptp" from "a board a human made" — and `1` is the only version
that exists. Treating it as fatal would make **every pre-existing board unviewable**, which is this
slice's goal negated. The header renders it honestly as `1 (assumed — no version marker on the board)`.

Rejected: strict parity (unviewable boards); a sentinel *item* carrying the version (a fake card needing
exclusion from the entry set, from allocation, and from the view — three special cases for one integer).

## 3. Timestamp reconciliation

| Question | Answer |
|---|---|
| Where do `createdAt` / `updatedAt` come from? | **the board item's own stamps**, normalized to an ISO-8601 **UTC instant** (any offset converted) |
| What if a stamp will not normalize? | `malformed-entry` on that field, **never coerced** |
| What if the transport omits one? | the field reads `null` — its empty value; both are optional-on-read, so this is **not** a defect |
| What about `createdAt` / `updatedAt` keys **inside the block**? | **not recognized carriers.** Retained as unknown keys with their complete value, reported as ignored, playing **no** part in the entry model. Refusing them as `malformed-entry` was rejected: it would let a harmless hand edit break the board |
| What happens to "bump `updatedAt` only on entries the operation changed"? | The stamps are **board-maintained**: Projects v2 exposes **no setter** for them, so ptp sends no value. A future writer's in-memory bump is therefore **not persisted**, the board's own stamp is authoritative again on the very next read, and the rule is impossible to violate — no bump reaches the board at all. The consequence is stated rather than hidden: a caller must not treat a post-write in-memory `updatedAt` as the stored value. A human's UI edit moving a stamp is a third party touching the store, and the read reports it as exactly that |

**Why the churn is harmless where it matters:** nothing computed reads a timestamp. The ready set reads
`status` alone, the canonical order reads `id`, and the problem sort key reads id / field / value. A card
touched in the UI changes what the view *displays* about it and nothing about what the view *computes*.

The obvious alternative — mapping `updatedAt` to a writable carrier so a committed value persists — is
**not available**: the API exposes no setter, and inventing a second, ptp-owned `updatedAt` custom field
would give the board two disagreeing timestamps for one entry and put the read back in the business of
choosing between them.

## 4. Allocation, the problem codes, and failing to reach the board

### 4.1 `BK-NNNN` allocation over board items, with no persisted counter

The formula, the zero-padding, the every-status-counted rule and the no-persisted-counter posture are
**unchanged**. What changes is the *input* the formula runs over, and the precondition without which it
is unsafe. There is no manifest and no sentinel item on a board.

```
PREPARE-FOR-ALLOCATE(board):
  1. Require a COMPLETE item fetch — every page retrieved, the cursor exhausted.
     Incomplete → the `unreachable-store` outcome (§4.2). NO id is allocated.
  2. entries := items carrying a non-empty trimmed `Backlog ID`
                -- archived items INCLUDED, unmanaged items EXCLUDED
  3. If any entry's id is malformed, or two entries share an id
       → writer-ineligible (`malformed-entry` on `id` / `duplicate-id`). NO allocation.
  4. next := max(numeric part over that set) + 1, formatted to at least four digits.
     An empty entry set allocates BK-0001.
```

Four properties worth stating, because each is a way to get this wrong:

- **Step 1 is why a partial fetch is fatal rather than a warning.** `max+1` over a partially-fetched
  board silently reuses a live id and collides two epics. The read path had to be specified before the
  write path for exactly this reason.
- **Archived items count.** They are ordinary entries — in `epics`, in the max scan, flagged in the view
  as board-archived. This mirrors the rule that `done` entries keep counting forever. Excluding them
  would reallocate their ids.
- **Unmanaged items contribute nothing**, having no id to contribute.
- **Allocation is never derived from the item count.** Deleting a card would then collide immediately.

**Accepted limitation, worse here than in a file:** deleting a card is one click and leaves no trace ptp
can read, so hand-deleting the highest-numbered entry makes the next allocation reuse its number.
Accepted for the same reason v1 accepted it for the file — a persisted counter reintroduces exactly the
persisted state this rule avoids — and mitigated by `done`, `cancelled` and archived cards all
continuing to count. This slice allocates nothing; the rule is defined here and first consumed by
`0042_04`.

### 4.2 The five problem codes over board-shaped defects

**No sixth code.** The vocabulary is `ptp-backlog`'s and is fixed; a consumer must classify a defect the
same way whatever produced it. After `0042_01` it is five codes, and the two file-shaped spellings are
**kept** — they are opaque identifiers reused verbatim by four commands, renaming them would touch every
site for zero behavior change and would collide with `0042_01`'s own edit of the same table, and report
*prose* is free to say "board".

| Code | Class | Board-shaped condition |
|---|---|---|
| `unparseable-file` | **fatal** | the board **was obtained** and its content could not be turned into the in-memory document — a field response of an unexpected shape, an item payload not interpretable at all. It is **not** the code for failing to *reach* the board — that is the `unreachable-store` outcome below |
| `unsupported-version` | **fatal** | the version marker parses to an integer greater than the supported version (§2) |
| `malformed-file` | **fatal** | a **required carrier is missing** (`Backlog ID`, `Status`); a required carrier is present with the **wrong type**; two board fields **normalize to the same** required carrier name; or a **present** version marker is non-integer, empty, or < 1 |
| `duplicate-id` | structural | the same `id` appears on more than one entry — a pure function of the produced document |
| `malformed-entry` | structural | everything the entry model already lists, **plus**: a `Backlog ID` present and non-empty-trimmed but malformed; a `Status` unset or outside §1.4's table; a **sentinel block that does not parse** (§1.2); a board timestamp that will not normalize to a UTC instant |

Three Projects-only situations, each landed:

| Situation | Outcome |
|---|---|
| a **missing custom field** | `malformed-file` when the missing carrier is **required**; **no problem at all** when it is optional |
| an **unreadable board**, the preflight having admitted the read | the **`unreachable-store` outcome** — *not* a problem code |
| a **partial / paginated fetch** | the **`unreachable-store` outcome** — *not* a problem code |
| a board unreachable because the **preflight failed** | **no code and no outcome of ours** — `0042_02`'s non-silent STOP owns this exit |

**The `unreachable-store` outcome.** A validation problem is by definition a statement about a document
that was read, so a failure to obtain the board is not one. The read returns `unreachable-store` in place
of a document when — and only once the preflight has already admitted the read — the board could not be
obtained: the resolved tool call failed; the project does not exist or is not visible; authentication or
authorization failed; or **the paged fetch did not complete**. It carries the **tool name and the
transport error** in place of a parser message and is **distinct from "no entries yet"** at the level of
the value returned, which is what makes the honest-failure rule structurally true rather than merely
worded. It is **fatal-equivalent**: nothing is computed, no entries, no ready set, no id allocated, and
the view renders the short fatal form with `version` and the entry count `unavailable`.

**The honest-failure rule.** An unreadable board may **never** render as "no entries yet". A user acts on
an empty backlog, and a quietly-empty view is worse than no view — and with the local file deleted there
is no second store whose emptiness could be the honest answer. Three **read** exits, **two** rendering
shapes — the incomplete-configuration refusal (§5) is not one of them, being a refusal that happens
before a read is attempted rather than a read that failed:

| Exit | Rendering |
|---|---|
| the preflight did not admit the read | the **full STOP message** in `0042_02`'s specified shape — its seven labels in order — **alongside** (never instead of) the header verdict line. `0042_02` specifies the shape; this slice renders it (§5.2) |
| post-preflight failure to obtain the board | the **short fatal form** naming the `unreachable-store` outcome and its transport detail |
| obtained but uninterpretable | the **same short fatal form**, naming an `unparseable-file` problem row instead |

The second and third differ only in what the validation section *names*. Conflating the first with either
is the error to avoid, and "alongside, never instead of" is the wording that prevents it.

**An entry's unparseable block is per-entry and structural, not fatal.** One malformed card must not
blank the view. But its four block-carried fields are then **unavailable**, not empty: an empty
`attributionWarnings` asserts that the entry has no undispositioned warning and an empty `changeEpics`
asserts that it links to no change epic — two claims a card whose block failed to parse does not support,
and the attention section exists precisely so a provisional or unvouched link is never presented as
absent.

### 4.3 Emission order and purity

The sort key's first component falls back to ascending entry **index** when an id is unusable, and a
board has no array index. The replacement is the **board item's node id**, ascending by Unicode code
point of its canonical JSON serialization — stable, opaque and total. Everything else about the key
(table order across codes, then id, then field name, then offending value) is unchanged, so a given
fetched board state yields a byte-identical problem list.

**Purity, narrowed honestly.** The file contract guaranteed determinism "for any given saved file". A
board is not a snapshot: the read is not transactional and two reads may legitimately differ. The
guarantee is therefore that **the validator, the entry order, the ready set and the problem list are pure
functions of the produced document** — not of the board over time.

## 5. Consumer wiring — `/ptp:backlog`

- **The configuration-completeness verdict runs first**, before the preflight and before any board
  call. `0042_02` is explicit that a `ready` preflight verdict means *the tools are callable* and
  deliberately says nothing about whether a board was named — board identity is "the separate
  completeness verdict of the configuration contract". So an unset `projectOwner` / `projectNumber`
  passes the preflight untouched, reaches the transport, and comes back as project-not-found: an
  `unreachable-store` transport error standing in for a one-line config fix the user could make in
  seconds. The read therefore refuses on an incomplete verdict, names the missing keys, and calls
  nothing. This is the consumer obligation `0042_02`'s completeness rule creates and cannot itself
  discharge, since a resolver that never stops cannot refuse.
- **Header** names the **board** (owner, project number, project title, URL) and the version per §2 —
  **alongside**, not instead of, a **preflight verdict line** carrying `0042_02`'s verdict. `0042_02`
  installs no rendering of its own (§5.2), so that line — and the failed-preflight STOP block in §4.2 —
  are rendered by **this** slice, out of the preflight record. Under a fatal problem or
  `unreachable-store` the board identity is always shown and every uncomputable value renders
  `unavailable` rather than guessed.
- **A scope note** lists, when non-empty: unmanaged items (count and titles), stated as not a defect;
  entries that are board-archived; block keys ignored (`createdAt`/`updatedAt` and any dependency-named
  key found in a block); the degraded-scope state and what it withholds; and the legacy-file line (§6).
- **Empty state** reads "no entries yet", names the board and how entries are added, and **never** names
  `openspec/backlog.json`. It is reachable **only** from a successfully-read board.
- **Creates nothing, board-shaped:** no project, no custom field, no `Status` option, no item, no version
  marker. A missing required field is **reported**, never created.
- **Unchanged, and required to be:** the six output sections and the short fatal rendering; the attention
  section with its three-way `attribution` distinction; the ready-set suppression rule; the conditional
  stale-`in-progress` wording; no branch guard; no `ptp-run-at-model`; no argument; no reconciliation
  affordance.

### 5.1 Degraded scope: when archived items are unreachable

The state: the resolved namespace can enumerate items but **cannot return archived ones**. This is a
**transport capability limit**, not a document defect, so it raises **no problem code** — and the read
still proceeds, because a view that refuses over a limit it can describe is useless. Two things are
withheld, and the view says why:

1. **Allocation is `unavailable`, not "computed over the non-archived items".** §4.1 step 1 requires a
   complete fetch precisely because `max+1` over a partial id space reuses a live id. An unreachable
   archived tier **is** a partial id space, so the next id renders as `unavailable (archived items
   unreachable)` — the same *withholding* as a partial page fetch, reached without calling it a
   document defect. **It is not the same outcome, and the spec says so explicitly:** "complete fetch"
   in §4.1 means **pagination-complete** — every page retrieved, the cursor exhausted, no page erroring
   — and only a fetch failing *that* test produces `unreachable-store`. A pagination-complete fetch
   whose archive coverage is merely unestablished produces a document and degrades. Without the
   distinction the two rules collide: an archive-limited board satisfies "partial id space" and would
   be claimed by both, one rendering nothing and the other rendering everything.
2. **The ready set is withheld** — an *additional* withholding condition, not a re-derivation of the
   existing one. The inherited suppression rule is one-directional ("display a ready set **only when**
   free of fatal and structural problems"), so it bounds when a ready set may be shown and never
   obliges showing one; a clean-but-archive-uncertain board withholds without any problem code being
   invented to license it. The runner-side counterpart — whether a runner must refuse a ready set
   computed under unestablished archive coverage — is `0042_04`'s (§7.3), the runner being unable to
   act at all while every writer refuses. Until then the view is not described as withholding "exactly
   when a runner would refuse", a symmetry this state does not establish. The ready set is the
   `pending` entries in ascending id order, and an
   unreachable archived tier means the **pending set is incomplete** — a `pending` archived entry with a
   lower number would have come first, so the **head** of the order, which is exactly what a runner
   consumes, may be wrong.

Everything else is still reported. The criterion is **soundness over a subset**: each surviving code can
only ever be *missed* when an entry is unreturnable, never manufactured. The one residual false negative
is accepted and stated — an archived entry sharing an id with a visible one yields no `duplicate-id`
under degraded scope — and what makes it harmless is **allocation being unavailable**, which is
established by §4.1 rather than assumed: the missed `duplicate-id`'s only consequence is on the id
space, and nothing may derive an id from a degraded read.

**Deliberately not claimed: that degraded scope makes the store writer-ineligible.** An earlier draft
asserted it. It is not established — degraded scope raises no problem code at all, and the inherited
writer-eligibility rule refuses only past a fatal problem, a `duplicate-id`, or a `malformed-entry` on
an `id`, none of which this state produces. Asserting eligibility either way here would be this slice
deciding a **write** question it ships nothing to test. What *is* established is narrower and
sufficient for a read-only slice: no id may be allocated, so any write needing one cannot proceed.
Whether a write that needs **no** new id (a status edit on a visible entry, say) may proceed under
degraded scope is left open and recorded as seam §7.3 — the one place it is decided.

**How the read knows** is `0042_02`'s preflight record, **never** an inference from the result set: a
complete fetch of a board with no archived cards returns exactly what an archive-limited transport
returns, so "zero archived items came back" establishes nothing. If the record does not publish archive
reachability, the read degrades rather than claiming a scope it cannot establish — withholding costs a
user a ready set, whereas wrongly assuming full scope costs them a reused id.

**It was not published as of this slice's own review, and now is.** `0042_02`'s record requirement
originally fixed the field set at six — *"the resolved server name, the derived namespace, the
verdict, the present bare tool names, the missing bare tool names, and the likely cause"*. **This was
amended** to add a seventh field, `archiveReachable: true | false | "unknown"`, established once
during preflight from the resolved tool's schema (fail-closed: `false` is the default; `true` only
where an explicit include-archived affordance is present; `unknown` when nothing was established).
Re-verify `0042_02`'s current record shape at apply time. The consequences for a `false` or `unknown`
resolution are unchanged from before the amendment:

- Degraded scope remains the read's behavior whenever the fact resolves to anything other than `true`.
  `/ptp:backlog` withholds the ready set and renders the next id as
  `unavailable (archived items unreachable)`.
- That is a real reduction in what this milestone delivers on a transport that cannot see archived
  items, and it is the honest reduction: the alternative is assuming full scope and reusing a live id.
- This slice's own logic required no change — it was written to consume "unknown" defensively and
  simply resolves to a known value (`true` or `false`) in the common case now that `0042_02` supplies
  one.

The rule is therefore "established **only** from the record": the record is the only admissible source,
whether or not it has anything to say. Re-verified at apply time (§8.1) — it now has, so the read reads
`archiveReachable` and degrades on anything other than `true`, treating `false` and `"unknown"`
identically as *not established* exactly as `0042_02` requires.

The alternative — treating an unreachable archived tier as `unreachable-store` and rendering nothing —
was rejected as over-strict for a read-only view whose entire purpose is to make a board visible: a user
with no archived cards would be locked out by a capability they never used.

### 5.2 Every writer refuses — and **this** slice installs the refusal

`/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run` and `/ptp:backlog-continue` refuse with a
stated reason, naming the write path as not yet shipped, and **never** fall back to a local file. A
fallback would split one backlog across two stores, which is the unrecoverable outcome this migration
exists to prevent.

**Corrected against what `0042_02` actually landed.** The draft of this design assumed `0042_02`
installed the refusal and that this slice only had to verify it. It does not. `0042_02` is inert by its
own published contract: *"The transport contract SHALL be **inert** in this change: no command, skill,
agent, or workflow SHALL run the preflight… No `/ptp:backlog*` command file and no backlog skill SHALL
be modified"*, and its proposal says outright that *"the superseded `0041_03` added refusal preambles to
five of them; this slice adds none, because that is the consumer slices' obligation"*. Its `config`
delta goes further and requires that, in `0042_02`, *"the epic backlog SHALL remain the local
`openspec/backlog.json` file"*.

So the refusal has no installer until a consumer slice installs it, and this slice is the first
consumer. **This slice installs it**, in the four command files, worded over the **write path alone**
being unshipped. Guarding it on the read and write paths *both* being absent is specifically forbidden:
this slice ships the read half, so such a guard's antecedent lapses the moment it lands.

The failure mode this replaces — a second, divergently-worded refusal — still applies in the other
direction: exactly one refusal exists per command, and `0042_04` amends this one rather than adding its
own.

Without this correction the slice would delete the file store out from under four writers that still
believe in it and install nothing in its place — precisely the split-store hazard the proposal claims
to prevent.

**The header verdict line is the same case.** `0042_02` defines the preflight record but installs no
rendering of it, so the header's preflight verdict line is likewise **installed by this slice**, taking
the verdict and the namespace from the record rather than composing either.

### 5.3 The surviving writer and runner contracts, and why they are left standing

Deleting the file contract leaves a real, stated residue: the published `/ptp:backlog-add` and
`/ptp:backlog-edit` requirements in `backlog`, and the `backlog-run` / `backlog-continue` capabilities,
still describe reading and writing `openspec/backlog.json` — a whole-file read-modify-write, an
on-demand creation, a single write carrying every mutation. Sixteen `backlog-run` requirements and four
`backlog-continue` ones are built on it.

**They are not rewritten here, and that is a decision rather than an oversight.** Rewriting them means
writing the board **write** contract — which entry a write targets, what a partial write does, what a
board-shaped single-write guarantee even is — and that contract is exactly what `0042_04` exists to
decide and what this slice exists not to pre-empt. Retiring them without a replacement would be worse
still: it deletes the transition table, the recovery machinery and the runner's whole protocol from the
published spec for the duration of one slice, and 0042_04 would have to re-add them verbatim to get
back to where it started.

**What makes the residue safe is a precedence rule, not silence.** This slice's own requirement states
that the installed refusal **governs over** every surviving clause describing a local-file write, and
that none of those clauses is reachable while every writer refuses — no writer runs far enough to reach
the write it describes. So the published spec is temporarily redundant, not temporarily wrong in a way
anything can act on.

The residue is named in three places so it cannot be mistaken for a miss: this section, seam §7.11, and
success criterion 8, which is scoped to what this slice actually achieves rather than overclaiming a
spec-wide sweep.

## 6. The legacy `openspec/backlog.json`

The **contract** is deleted: the location, the file schema, the version key, the whole-file
read-modify-write IO protocol, the on-demand creation rule and the never-repair-by-rewrite rule all go,
and nothing in ptp reads or writes that path again. A **file** at that path in a host repository is left
exactly as found — not read, not parsed, not validated, not migrated, not deleted, not moved. ptp does
not delete a user's data, and the contract has never assumed the path is under version control.

`/ptp:backlog` performs a **presence check only** and, when the path exists, emits **one** scope-note
line: the file is legacy, is no longer read, has not been migrated, and its entries must be re-created on
the board. The bounds are stated in the command file so it cannot grow back into a store: zero bytes are
read, there is no parse, no entry count, no schema, no version gate, no validation problem, no effect on
any computation and no blocking. A `stat` is not a read of a contract that no longer exists, and it is
the cheapest way to not orphan a user's backlog silently.

**No importer.** An importer is a *writer* — it creates items, sets field values and writes bodies, every
one of the operations this slice exists to not do, against a write contract that does not exist yet. The
migration recipe is manual and documented: re-create each entry with `/ptp:backlog-add` once `0042_04`
ships, or create the cards by hand. If a one-shot import is later wanted, the right shape is a separate,
explicit `/ptp:backlog-import` command — not a quiet read of a deleted contract.

## 7. Named seams for `0042_04`

Recorded so the write path inherits them deliberately rather than rediscovering them.

1. **An unparseable block on an entry a write would touch.** Writer eligibility permits proceeding past a
   non-`id` `malformed-entry`, but rewriting that block destroys the user's text. Preserve it verbatim or
   refuse that one entry.
2. **A `Status` option that does not exist on the board** for a value the write needs (§1.4, row 4).
3. **Writer eligibility under degraded scope and under an incomplete fetch** (§5.1, §4.1). Settled
   here: no id may be allocated in either state. **Open here, deliberately:** whether a write needing
   no newly allocated id may proceed under degraded scope. Degraded scope raises no problem code, so
   the inherited eligibility rule does not reach it, and this slice ships no write to test either
   answer against.
4. **The board stamps `updatedAt` itself** (§3): do not send it, do not read a UI-driven stamp move as
   ptp's own bump, and do not report the discarded in-memory bump as the stored value.
5. **The block's canonical form** is defined in §1.5 and performed by `0042_04`, including the
   three-condition rule for when the sentinel pair is written at all.
6. **Whether a writer may create a missing required custom field, or a missing `Status` option, on
   demand.** This slice creates nothing and deliberately leaves the question open.
7. **Never writing `dependsOn` / `dependencyEvidence` / `dependencyRejected`** into the block, while
   **preserving** any a human put there as unrecognized keys (§1.5).
8. **The published `backlog-run` and `backlog-continue` specs** still name `openspec/backlog.json`.
   Correcting them is `0042_04`'s, which owns the runner wiring; this slice records it rather than
   emitting a delta on a capability it does not own.
9. **Amending the writers' refusal rather than adding a second one.** This slice installs it (§5.2);
   `0042_04` removes it as the write path lands, and must edit that one refusal in place.
10. **Two `backlog` requirements keep file-shaped prose this slice leaves standing**, deliberately and
    with the reason recorded here rather than discovered later. *The view withholds the ready set
    exactly when a runner would refuse to act* says "one condition of an otherwise valid **file**", and
    *A stale in-progress entry is flagged without asserting a crash* says "a **file** read cannot
    distinguish a running epic from a crashed one". Neither is a rule that made the backlog a file —
    both are store-agnostic rules with one store-flavored noun — and neither contradicts anything this
    slice states, so neither meets the bar that retired the nine. They are left as a wording correction
    `0042_04` folds into its own edit of the same requirements. The third, *The ready set and its
    deterministic order are defined once*, **is** retired here, because its determinism clause
    contradicts §4.3's narrowed purity claim outright rather than merely reading oddly.
11. **Retiring the *write* half of the surviving writer and runner contracts.** The published
    `/ptp:backlog-add` and `/ptp:backlog-edit` requirements, and the `backlog-run` / `backlog-continue`
    capabilities, still describe a whole-file read-modify-write. This slice does **not** rewrite them
    (see §5.3) — `0042_04` does, in the change that ships the board write path they will describe.

## 8. The sibling surfaces this slice binds to

| Sibling | Surface consumed | This slice's dependence |
|---|---|---|
| `0042_01_drop-dependency-graph` | the ten-field entry model; the five problem codes with the structural class restated over the id space and an entry's own data; writer eligibility unchanged in shape; the ready set as the `pending` entries in ascending numeric `BK-NNNN` order | maps ten field slots, not thirteen; supplies board-shaped conditions for five codes, not nine; carries **no** dependency carrier, cell, or code, and adds none back. Task 1.1 verifies what actually landed and rebases rather than re-deciding |
| `0042_02_github-projects-config-preflight` | the resolved board coordinates, the tool-namespace derivation, the capability preflight, its verdict record, and the non-silent STOP — **all of it inert**, consumed by nothing until this slice | calls the preflight and reads the namespace from its record; defines **no** config key and **no** verdict; refers to verdicts **functionally** ("a verdict that admits the read") so a changed enumeration does not falsify this slice. **Two corrections against what actually landed, one now resolved by amendment:** `0042_02` installs **no** writer refusal and **no** header verdict line (this slice installs both — §5.2); two of its requirements assert an inertness this slice ends (retired in §0.2). **Resolved**: its record was amended to publish an `archiveReachable` fact (§5.1), so degraded scope now resolves to a known value in the common case rather than being the unconditional standing state |
| `0042_04_github-projects-write-path-and-wiring` | — | leaves every writer refusing, ships **no** write of any kind, and hands over the seams in §7 |

### 8.1 The landed sibling names, recorded at apply time (task 1.2)

Checked against what `0042_01` and `0042_02` actually landed in `skills/` and `commands/` — both are
implemented but neither has archived, so `openspec/specs/` still carries their pre-change text and the
REMOVED headers in §12 are taken from the current published spec (`backlog`) and from `0042_02`'s own
delta (`config`, `github-projects-mcp`), which is exactly what task 1.4 prescribes.

| Thing this slice cites | The name that landed |
|---|---|
| the skill owning the preflight | `ptp-github-projects-mcp` |
| the config keys resolving the board | `backlog.mcpServer`, `backlog.projectOwner`, `backlog.projectNumber` |
| the configuration verdict's shape | `{ mcpServer, projectOwner, projectNumber, complete, missing, mcpServerInvalid }` |
| the preflight record's fields | `serverName`, `namespace`, `verdict`, `present`, `missing`, `cause`, `archiveReachable` |
| the verdicts | `ready`, `read-only`, `unavailable` |
| the verdicts that admit a **read** | `ready` and `read-only` — `read-only` stops writers only, the read tier having fully resolved; `unavailable` stops every operation reaching the store |
| the STOP message | seven labels in order — `server:`, `namespace:`, `required:`, `found:`, `missing:`, `likely cause:`, `repair:` — plus an unlabelled no-fallback statement |

**`0042_01` (task 1.1).** Landed as assumed: nothing under `skills/` or `commands/` names `dependsOn`,
`dependencyEvidence`, or `dependencyRejected`; the problem vocabulary is five codes; the ready set is
the `pending` entries in ascending numeric `BK-NNNN` order. No rebase of this slice's deltas or skill
text was needed.

**`0042_02` (tasks 1.2, 1.3).** Two of the three baked-in facts re-verified unchanged: it installs
**no** writer refusal and **no** header verdict line, so this slice installs both (§5.2); and two of its
requirements assert an inertness this slice ends, retired in §0.2. **The third has changed and this
slice follows the change:** the preflight record now publishes `archiveReachable` as a seventh field
with the three literal values `true` / `false` / `"unknown"`, so §5.1's degraded scope is no longer the
unconditional standing state — the read reads the fact and degrades whenever it is anything other than
`true`. The consumer rule is `0042_02`'s own: `false` and `unknown` are treated **identically** as *not
established*, and are distinguished only so the reported reason is honest. Because the fetched schema of
a Projects v2 item-listing surface exposes no include-archived affordance, `false` remains the expected
resolution in practice, so degraded scope is still the common path — but it is now read, not assumed.
The non-blocking note task 1.3 would have filed against `0042_02` is therefore closed by the amendment
rather than raised.
