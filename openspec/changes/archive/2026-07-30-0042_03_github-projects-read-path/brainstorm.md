# Brainstorm — `0042_03_github-projects-read-path`

*Autonomous run: no clarifying questions were asked. Every question that would have been asked is
answered below with its options, its trade-offs, and the decision taken; every unverifiable premise is
recorded under **Assumptions**.*

## The idea in one line

Make a GitHub Projects v2 board **the** epic backlog — no local JSON file, no second store, no
fallback — and ship the **read** half first, so a real board is fully viewable through `/ptp:backlog`
before any write risk is taken.

## Project context explored

- `openspec/specs/backlog/spec.md` (1468 lines) — the published `backlog` capability: the file at
  `openspec/backlog.json`, the v1 schema, the tolerant read / canonical write, the version gate, the
  whole-file read-modify-write IO protocol, `BK-NNNN` allocation, the problem vocabulary, the ready
  set, and `/ptp:backlog`'s six-section read-only view.
- `skills/ptp-backlog/SKILL.md` (the installed 0.2.18 copy, 1167 lines) — the prose contract behind
  all of it.
- `commands/backlog.md` — the thin front door this slice re-wires.
- `openspec/superseded/0041_04_github-projects-read-path/design.md` — **the primary input.** A fully
  reviewed read-path design from the superseded 6-slice dual-backend attempt. Its field mapping,
  membership rule, body-block grammar, version marker, allocation precondition, timestamp
  reconciliation, honest-failure rule and degraded-scope handling are all valid and are carried
  forward here. Everything it says about a *store abstraction* — `read-document` / `write-document`
  primitives, a backend registry, `dependencyTracking` / `atomic` capability flags, `local-files`
  behavior preservation, the four-part `0041_02` interface amendment — is **dead** and is dropped.
- `openspec/superseded/0041_03_github-projects-mcp-dispatch/design.md` §5–§6 — the preflight verdict
  record and the STOP message shape, consumed here, owned by sibling `0042_02`.
- Sibling `0042_01_drop-dependency-graph`'s in-flight `brainstorm.md` — confirms the post-`0042_01`
  world this slice builds on: **ten** entry fields, **five** problem codes, the structural class
  restated as *"the id space or an individual entry's own data is untrustworthy"*, writer eligibility
  unchanged in shape, the ready set = *the `pending` entries in ascending numeric `BK-NNNN` order*,
  and `version` staying `1`.

## The core question

The board is not a file. Every rule in the current contract that says *file* has to become either a
rule about a board, or nothing at all. Three of those rewrites are genuinely undecided, and the rest
follow from the superseded design:

1. **Which custom fields must pre-exist on the board, and which values ride the item body?**
2. **What happens on a board that has never been used as a ptp backlog** — no `Backlog ID` field at
   all?
3. **What is the migration story for a repository that already holds an `openspec/backlog.json`?**

---

## Question 1 — Required custom fields vs. the body block

A Projects v2 board can carry arbitrary custom fields. The temptation is to give every entry field its
own field. Three shapes were weighed.

**(A) Two required custom fields (`Backlog ID`, `Status`); everything else rides the item title, the
item body, and the board's own stamps.** *Chosen.*

| Slot | Carrier |
|---|---|
| `id` | `Backlog ID` — a TEXT custom field |
| `status` | `Status` — a SINGLE_SELECT custom field |
| `title` | the item content's title |
| `description` | the item body, everything before the sentinel |
| `changeEpics`, `attributionWarnings`, `runBaseline`, `notes` | a sentinel-fenced JSON block in the item body |
| `createdAt`, `updatedAt` | the board item's own stamps |

Ten slots, six carriers, two of which must be created by hand before the board is usable.

**(B) A custom field per entry field (ten fields).** Rejected, for three compounding reasons. First,
**truncation**: `changeEpics` is a list of objects and `attributionWarnings` and `runBaseline` are
lists; a Projects TEXT field is a single-line control, so representing a list means encoding JSON into
a text field that the UI truncates in every view a human actually looks at — the data would be there
and unreadable. Second, **setup cost**: every required field is another way for a board to be
unusable, and each one turns a five-second board into a ten-field checklist. Third, **noise**: a
board's field row is the thing a human scans; four ptp bookkeeping fields in it make the board worse
at the job a board is for.

**(C) One custom field (`Backlog ID`) with `status` in the body block too.** Rejected, and this is the
sharpest of the three. `Status` is the *reason a board is a board*: it is what the kanban columns are,
what a human drags a card between, and what every board view groups by. Putting `status` in the body
would produce a board on which moving a card between columns means nothing — the single most
confusing possible outcome, and the exact opposite of the migration's goal ("see and manipulate the
backlog in a real UI"). `status` is also the whole of the readiness predicate after `0042_01`, so
burying it would bury the one field the runner reads.

**Decision: exactly two required custom fields — `Backlog ID` (TEXT) and `Status` (SINGLE_SELECT).**
Every other value rides a carrier that already exists on every board item. The rule that makes this
safe is stated once and then relied on everywhere: **a missing *required* carrier is fatal; a missing
*optional* carrier is not a defect at all** (the tolerant read supplies the schema's empty value in
memory, coercing nothing and writing nothing back).

Field-name matching is case-insensitive with surrounding whitespace trimmed, and nothing further is
inferred — a differently-named field is a *missing* field. A **normalized-name collision** on either
required carrier (a board carrying both `Status` and `status`, or both `Backlog ID` and
`backlog id`) is fatal rather than resolved by picking one, because every
tie-break available (first-declared, last-declared, the non-empty one) is a silent guess at which
value is the entry's.

---

## Question 2 — A board that has never been used as a ptp backlog

The state: a real project board, reachable, with items, and no `Backlog ID` field anywhere on it. Two
readings are available and they differ sharply.

**(A) Fatal — `malformed-file`, naming the missing required carrier, with the exact field names and
types to create.** *Chosen.*

**(B) An empty backlog — "no entries yet".** Rejected, and it is worth being explicit about why,
because (B) is what a naive implementation does *by accident*. With no `Backlog ID` field, no item can
pass the membership test, so the entry set is trivially empty and the view would render "no entries
yet on <board>". That is indistinguishable from a correctly-configured board a user simply has not
filled in — and it is a view a **user acts on**: they run `/ptp:backlog-add`, which allocates
`BK-0001` over an id space it could not read, onto a board with nowhere to put it. This is the same
honest-failure rule that makes an unreachable board fatal, reached one step earlier. With the local
file deleted there is no second store to fall back to, so a misread board is the *only* backlog the
user has, and the cost of guessing wrong went up rather than down.

**What the fatal rendering owes the user.** A fatal problem means nothing further is computed, so the
view renders the short form (header, validation, recommendation) — and the validation row must be
*actionable*: it names each missing required carrier, its required type, and the fact that creating it
is a one-time manual setup step on the board. The read path **creates nothing**: not the project, not
a missing custom field, not a missing `Status` option, not an item, not the version marker. "A missing
required field is reported, never created" is the board analog of "no read ever creates the file", and
it is a hard rule of this slice rather than a default. Whether a *writer* may create the two fields on
demand is a named seam for `0042_04`, deliberately left open here.

A related case that is **not** a defect and must not be confused with it: a board that has both
required fields and **zero items carrying a `Backlog ID`**. That board was read successfully and is
genuinely empty — it renders as "no entries yet", names the board, and names how entries are added.
The distinction between the two is exactly the distinction between a store that could not be read and
a store that was read and is empty, which is the slice's central anti-footgun.

---

## Question 3 — The migration story for an existing `openspec/backlog.json`

This repository has no `openspec/backlog.json`. But `/ptp:backlog-add` has shipped since v0.2.14, so a
published-plugin user may hold a file with real entries in it. Four options.

**(A) Ship an importer that reads the file and creates one board item per entry.** Rejected for this
slice, on scope grounds that are not merely bureaucratic: an importer is a **writer**. It creates
items, sets custom-field values, and writes bodies — every one of the operations this slice exists to
*not* do, and every one of them against a contract (`0042_04`'s) that does not exist yet. Building an
importer here would mean building the write path here, badly and untested, inside the slice whose
whole value is that the read path is proven before anything is written.

**(B) Silently ignore the file.** Rejected. The file stops being read the moment this slice lands. A
user with fifteen backlog entries would open `/ptp:backlog`, see an empty board, and have no
indication that their backlog still exists on disk. Silent orphaning of the user's data is precisely
the failure class the whole contract is written to prevent.

**(C) Delete the file as part of the migration.** Rejected outright. ptp does not delete a user's
data. The file may be the only copy of fifteen epics, and the contract has never assumed the path is
under version control (the host repo's `.gitignore` decides that, and ptp is forbidden from touching
it). Deleting it to tidy the schema is the worst available trade.

**(D) No import path; a **presence-only** legacy notice, plus a documented manual recipe.** *Chosen.*

Concretely:

- The **contract** for `openspec/backlog.json` is deleted — the location, the schema-as-file-format,
  the version gate over a JSON document key, the whole-file read-modify-write IO protocol, the
  on-demand creation rule, and the never-repair-by-rewrite rule all go. Nothing in ptp reads or writes
  that path again.
- Any **file** at that path in a host repository is left exactly as it is: not read, not parsed, not
  validated, not migrated, not deleted, not moved.
- `/ptp:backlog` performs a **presence check only** — does the path exist — and, when it does, emits
  **one line** in its scope note: the file is legacy, is no longer read, has not been migrated, and
  its entries must be re-created on the board. No parse, no entry count, no schema, no validation
  problem, no effect on any computation, and no blocking. A `stat` is not a read of a contract that no
  longer exists, and it is the cheapest possible way to not orphan a user silently.
- The **manual recipe** — re-create each entry with `/ptp:backlog-add` once `0042_04` ships the write
  path, or create the cards by hand — is documented in the proposal and belongs in the README's
  version-history entry for the release that lands the epic.

The presence check is deliberately bounded so it can never grow back into the file store: it reads
zero bytes of the file, so there is no schema to maintain, no version gate to apply, and nothing that
could ever be mistaken for a second backlog source. If the notice is ever felt to be too little, the
right answer is a *separate, explicit* `/ptp:backlog-import` command in a later change — not a quiet
read of a file this contract has deleted.

---

## Question 4 — Do the problem codes keep their file-shaped names?

Two of the five surviving codes are named for a file: `unparseable-file` and `malformed-file`.

**(A) Keep the spellings; restate their conditions over board-shaped defects.** *Chosen.* The five
codes are a **fixed shared vocabulary** that four commands and three skills reuse verbatim; the
spellings are opaque identifiers whose job is that a consumer classifies the same defect the same way.
Renaming them would touch every one of those sites for zero behavior change, and would collide head-on
with `0042_01`'s own edit of the same table — the one requirement both slices most want to rewrite.
Report *prose* is free to say "board" wherever it helps; the code is an identifier, not a sentence.

**(B) Rename to `unparseable-store` / `malformed-store`.** Rejected *for now*, on cost rather than on
principle — it is a defensible cosmetic follow-up once the epic has landed, and it is recorded here so
the option is not lost.

**No sixth code.** Every board-shaped defect maps onto one of the five. The one thing that does **not**
is failing to *reach* the board at all, and that is deliberately not a code — see Question 5.

---

## Question 5 — Failing to reach the board

A validation problem is by definition a statement about a document that was read. A network failure, an
expired token, a project that is not visible, or a paged fetch that did not complete produce **no
document at all**, so calling any of them `unparseable-file` would be a category error that also
destroys the distinction the next paragraph depends on.

**Decision: a distinct `unreachable-store` outcome** — not a problem code, not a member of the five,
never emitted as a problem row. It carries the tool name and the transport error in place of a parser
message. It is **fatal-equivalent** in every consequence that matters: nothing is computed, no entries,
no ready set, no id allocated; the view renders the short form with `version` and the entry count shown
as `unavailable` rather than guessed.

**The honest-failure rule, which is this slice's central anti-footgun:** an unreadable board may
**never** render as "no entries yet". It holds on all three exits, and there are exactly three exits
with exactly **two** rendering shapes:

| Exit | Rendering |
|---|---|
| the preflight did not admit the read | `0042_02`'s full STOP message, **alongside** (never instead of) the header verdict line |
| post-preflight failure to obtain the board (transport, auth, incomplete paged fetch) | the short fatal form naming the `unreachable-store` outcome and its transport detail |
| the board was obtained but its content cannot be turned into the in-memory document | the short fatal form naming an `unparseable-file` problem row |

The second and third differ only in what the validation section *names*. Conflating the first with
either is the error to avoid.

---

## Question 6 — The version marker on a store with no `version` key

Carried from the superseded design, which settled it well.

A **marker candidate** is any line matching `^\s*ptp-backlog-version:` — the key present, whatever
follows. The **value** is what follows the colon, trimmed. Detection and parsing are two steps
deliberately, because a single regex requiring a value would let `ptp-backlog-version:` with nothing
after it fall through to "absent", which is a silent coercion in the one section written to forbid
them. The first candidate in the project's `shortDescription` wins; its `readme` is consulted only when
`shortDescription` carries **no candidate at all**, so a malformed candidate can never be silently
superseded by a well-formed one further down.

| Marker | Read |
|---|---|
| integer `1` | read normally |
| integer > 1 | refuse — `unsupported-version` |
| present but non-integer, empty, or < 1 | refuse — `malformed-file` |
| **no candidate anywhere** | **read as version 1**, synthesized in memory |

The last row is a **deliberate divergence** from the file gate, where an absent `version` was
`malformed-file`. On a board the marker is a convention on a human-edited description string rather
than a document key a writer controls, so its absence cannot distinguish "written by ptp" from "a
board a human made" — and `1` is the only version that exists. Treating it as fatal would make every
pre-existing board unviewable, which is this slice's goal negated. The header renders it honestly as
`1 (assumed — no version marker on the board)`. Rejected alternatives: strict parity (unviewable
boards) and a sentinel *item* carrying the version (a fake card needing exclusion from the entry set,
from allocation, and from the view — three special cases for one integer).

---

## Question 7 — Membership, and why a hand-dragged card is never a defect

**An item is a backlog entry if and only if its `Backlog ID` field carries a non-empty value after
trimming surrounding whitespace.** Membership is decided *before* any required-field check runs.

The trim is part of the test, and the boundary matters: a field holding `"   "` is non-empty raw and
empty trimmed. Read as an entry it is a `malformed-entry` on `id`, which under writer eligibility makes
the whole store writer-ineligible — a full writer lockout produced by someone typing a space. Read as
unmanaged it is a harmless reported card. So a whitespace-only `Backlog ID` is an **unmanaged item**,
exactly like an absent one, and `""`-after-trimming is *not* in the malformed-id set: a malformed id is
a **non-empty trimmed** value that is not a well-formed `BK-NNNN`.

Consequences: an item with no id is unmanaged — excluded from the entries, excluded from allocation,
**reported** by the view, and **not a defect**; an item with an id is an entry whatever its content
type (draft issue, issue, pull request) and whether or not it is archived; an item whose id is
non-empty-trimmed but malformed (`bk-1`, `BK-x`) is a `malformed-entry` on `id`.

This ordering is what keeps the mapping consistent with *an absent required field is never defaulted*:
an unmanaged item never became an entry, so no required field of it was absent.

---

## Question 8 — The item body, and what "unavailable" means

The body is prose (which is `description`) followed by an optional sentinel-fenced JSON block:

````text
<free prose — this is `description`>

<!-- ptp-backlog:begin -->
```json
{ "changeEpics": [{ "id": "0042", "attribution": "terminal-report" }], "notes": "…" }
```
<!-- ptp-backlog:end -->
````

HTML comments render invisibly on GitHub, so the card stays readable. `description` is everything
before the `begin` sentinel, trailing blank lines trimmed; a body with no sentinel is entirely
`description` under the same trim.

**The boundary cases are decided rather than left to the implementer**, because in each one the wrong
answer is a *silent* one — metadata quietly becoming prose, or a broken block quietly reading as "no
metadata". The governing rule: **a body that announces metadata and fails to deliver it is a defect,
never a default.** A `begin` with no matching `end`, a region with no fenced code block (or a fence
tagged something other than `json`/empty), two or more fences in the region, a fence whose contents are
not valid JSON, valid JSON that is not an object, and an object with a duplicate member name are each a
`malformed-entry` on `description` — one problem for one broken body — with the region preserved
**byte-for-byte** so a future writer can never destroy the user's text. A stray `end` with no preceding
`begin` is deliberately **benign**: it announces nothing.

**Unavailable, not empty.** When the block fails to parse, its four fields are reported **unavailable**
rather than defaulted. This is not fastidiousness: an empty `attributionWarnings` *asserts* that the
entry has no undispositioned warning, and an empty `changeEpics` *asserts* that it links to no change
epic — two claims a card whose block failed to parse does not support, and the attention section exists
precisely so a provisional or unvouched link is never presented as absent. `unavailable` is a
**rendering** state, not a new field value: nothing is substituted into the document, and nothing the
validator computes reads one of those four fields.

---

## Question 9 — Allocation, timestamps, and degraded scope

**Allocation.** `max(numeric part of every entry's id) + 1`, every status counted, archived items
included, **no persisted counter** — the existing rule, unchanged, over a board-shaped input. What the
board adds is a **precondition**: a **complete** item fetch, every page retrieved and the cursor
exhausted. An incomplete fetch is the `unreachable-store` outcome and allocates nothing, because
`max+1` over a partially-fetched board silently reuses a live id and collides two epics. Unmanaged
items contribute nothing (they have no id to contribute), and allocation is never derived from the item
count (deleting a card would collide immediately). The accepted limitation is the file contract's,
slightly worse here: deleting a card is one click and leaves no trace, so hand-deleting the
highest-numbered entry makes the next allocation reuse its number — accepted for the same reason v1
accepted it, and mitigated by `done` / `cancelled` / archived cards all continuing to count.

**Timestamps.** `createdAt` and `updatedAt` come from the **board item's own stamps**, normalized to an
ISO-8601 UTC instant; a stamp that will not normalize is a `malformed-entry` on that field and is never
coerced; an omitted stamp reads as `null`, which is its empty value and not a defect. `createdAt` /
`updatedAt` keys found *inside* the block are **unrecognized keys** — retained with their complete
value, reported as ignored, and playing no part in the entry model. Refusing them as `malformed-entry`
was rejected: it would let a harmless hand edit break the board. The stamps are **board-maintained**:
ptp sends no value for either, so the in-memory bump that a future writer performs is not persisted and
a caller must not read a post-write in-memory `updatedAt` as the stored value. A human's UI edit moving
a stamp is a third party touching the store, not ptp violating a rule — and the churn is harmless where
it matters, because neither the ready set (which reads `status` alone) nor the canonical order (which
reads `id`) nor the problem sort key reads a timestamp.

**Degraded scope.** When the resolved namespace can enumerate items but **cannot return archived
ones**, that is a transport capability limit, not a document defect: it raises **no problem code**, and
the read still proceeds, because a view that refuses over a limit it can describe is useless. But it
withholds exactly the two computations a partial id space makes wrong, and says why:

1. **Allocation is `unavailable`** — an unreachable archived tier *is* a partial id space, so no id is
   allocated, the same outcome as a partial page fetch reached without calling it a document defect.
2. **The ready set is withheld** — the ready set is the `pending` entries in ascending id order, and an
   incomplete pending set can put the wrong entry at its **head**, which is exactly what a runner
   consumes.

Everything else is still reported, because each surviving code can only ever be *missed* under a
subset, never manufactured. The one accepted false negative is stated: an archived entry sharing an id
with a visible one yields no `duplicate-id` under degraded scope — harmless, because the state is
already writer-ineligible and allocation is already unavailable, so nothing acts on the incomplete
judgement.

**How the read knows** is read from `0042_02`'s preflight record and is **never inferred from the
result set**: a complete fetch of a board with no archived cards returns exactly what an
archive-limited transport returns, so "zero archived items came back" establishes nothing. If the
record does not publish archive reachability, that is a **non-blocking note back to `0042_02`** and the
read degrades rather than guessing — withholding costs a user a ready set, whereas wrongly assuming
full scope costs them a reused id.

---

## Question 10 — Where the spec deltas land

`backlog` is the epic's most contended capability: all four slices want to touch it. Two shapes were
weighed.

**(A) Everything in `backlog`.** Rejected. It would put this slice's ~13 board requirements into the
same capability as three siblings' edits, and it would mix store-agnostic rules (the entry model, the
statuses, the ready set, the six view sections) with rules that are true only of a Projects board.

**(B) A split: store-agnostic rules stay in `backlog`; board-shaped rules land in a new
`backlog-github-projects` capability.** *Chosen.* The split is real rather than administrative — the
entry model and the view's shape would survive a change of store, while the field mapping, the version
marker, the option table, and the fetch precondition would not — and it keeps this slice's additions
structurally unable to overwrite a sibling's edit.

**Within `backlog`, replacement is done as REMOVED + ADDED rather than MODIFIED**, wherever a
requirement is file-shaped through and through. Two reasons. A MODIFIED block replaces the requirement
wholesale at archive time, so writing one now against the *pre-*`0042_01` text would silently
reintroduce the dependency fields `0042_01` deletes — a rebase hazard on every one of them. And a
requirement titled *"The backlog **file** has a versioned v1 schema"* cannot be repaired by editing its
body; the title is the thing that is wrong. REMOVED + ADDED-under-a-new-name is order-independent and
says plainly what happened.

---

## Assumptions

Recorded because this run asked no questions. Each is either checked against a sibling's in-flight
artifacts or is a bounded, stated risk.

1. **`0042_01` lands the reduced model exactly as its brainstorm describes**: ten entry fields, five
   problem codes, the structural class restated over the id space and an entry's own data, writer
   eligibility unchanged in shape, and the ready set as *the `pending` entries in ascending numeric
   `BK-NNNN` order*. Checked against its in-flight `brainstorm.md`. If any of it lands differently,
   this slice's spec deltas and skill text are rebased at apply time rather than re-decided.
2. **`0042_02` publishes a preflight verdict record** carrying at minimum the resolved tool namespace,
   a verdict, and the failure cause. This slice **consumes** it and redefines nothing. It is
   referred to functionally ("a verdict that admits the read"), not by a hard-coded verdict-name list,
   so a changed enumeration does not falsify this slice.
   **Corrected after checking what `0042_02` actually specifies:** this assumption originally also said
   `0042_02` installs the header verdict line and all four writers' up-front refusal, "the shape
   `0041_03` had". It does **not**. `0042_02` is inert by its own requirement — it modifies no
   `/ptp:backlog*` command file — and its proposal states that, unlike `0041_03`, it adds no refusal
   preambles because that is the consumer slices' obligation. This slice is the first consumer and
   therefore **installs** both the refusal and the verdict line (proposal, design §5.2, tasks §10, §9.1).
3. **Archive reachability is not a published capability fact** of that record — checked, not assumed:
   the record's field set is fixed at six and carries no such fact. So the degrade is the standing
   state, not a contingency: the ready set is always withheld and the next id always `unavailable`,
   with the non-blocking note filed against `0042_02`.
4. **`backlog.system` no longer exists** as a config key, there being one store. Anywhere the
   superseded design branches on a `backlog.system` value, this slice states the rule unconditionally.
5. **The board coordinates** (server / owner / project number) are `0042_02`'s to resolve. This slice
   names the board in its header from whatever that resolution produces and defines no config key.
6. **Projects v2 exposes an item's `createdAt` / `updatedAt` and a project's `shortDescription` /
   `readme`**, and exposes **no setter** for an item's stamps. If a transport cannot return a stamp the
   field reads `null`, which the design already treats as a non-defect, so a wrong assumption here
   degrades gracefully rather than breaking the contract.
7. **A board's `Status` field may lack an option** for one of the five values. That is **not a read
   defect** — no item can carry an option that does not exist — and becomes `0042_04`'s problem when it
   needs to *write* that value. Recorded as a seam.
8. **This repository has no `openspec/backlog.json`** (verified), so "deleting the file" is deleting a
   *contract*, not a file. The legacy notice exists for published-plugin users who do hold one.
9. **The two required custom fields are created by a human**, once, per board. No ptp step creates
   them in this slice; whether a writer may is `0042_04`'s to decide.

## Success criteria

1. `/ptp:backlog` renders a real GitHub Projects board: header naming the board, the version, the
   entry count and the preflight verdict line; the entries table in ascending numeric id order; the
   ready set or a stated reason it is withheld; the attention section; the validation section; a
   recommendation.
2. A board that cannot be read **never** renders as an empty backlog — on any of the three exits.
3. A hand-dragged card is reported as unmanaged and is never a defect, and never locks a writer out.
4. A board missing a required custom field is reported fatally, actionably, and is never created,
   repaired, or guessed past.
5. Nothing in the repository reads or writes `openspec/backlog.json`, and no ptp step creates, edits,
   or deletes one.
6. All four writers still refuse under the board store, loudly, with no fallback to any local file.
7. `npx -y openspec validate 0042_03_github-projects-read-path --strict` passes.

## Out of scope

- **Any write to the board** — no item creation, no field update, no body write, no ordered-write or
  partial-failure contract, no `Status`-option creation, no custom-field creation. All `0042_04`.
- **An importer** for `openspec/backlog.json`, and any read of its contents (Question 3).
- **The runner** (`/ptp:backlog-run`, `/ptp:backlog-continue`) beyond confirming that it refuses.
- **The config keys, the namespace derivation, and the preflight** — `0042_02` owns them.
- **The dependency model** — already deleted by `0042_01`; this slice adds nothing back and carries no
  dependency carrier, cell, or code.
- **Renaming the file-shaped problem codes** (Question 4B), recorded as a possible later cosmetic
  change.

## Named seams for `0042_04`

1. An unparseable block on an entry a write would touch — preserve it verbatim or refuse that one
   entry; never rewrite it.
2. A `Status` option that does not exist on the board for a value the write needs.
3. Writer-ineligibility under degraded scope (archived items unreachable) and under an incomplete
   fetch.
4. The board stamps `updatedAt` itself: the write must not send it, must not read a UI-driven stamp
   move as its own bump, and must not report the discarded in-memory bump as the stored value.
5. The metadata block's canonical emission order — defined by this slice, performed by `0042_04`.
6. Whether a writer may create a missing required custom field, or a missing `Status` option, on
   demand.
7. Never writing `dependsOn` / `dependencyEvidence` / `dependencyRejected` into the block, while
   preserving any a human put there as unrecognized keys.
