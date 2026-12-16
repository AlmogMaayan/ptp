# 0041_04 — GitHub Projects read path

## Why

`0041_02` makes the backlog store pluggable and `0041_03` can reach a GitHub Projects v2 board, but
nothing yet says **where on a board each of the thirteen entry fields lives, or which of them a board does
not carry at all** — and a board is not a
document: no top-level object, no list-of-refs field type, no place for a counter, plus pagination,
archived items, and cards a human dragged on. This slice settles that mapping and implements the read
half over it, so a Projects-backed backlog becomes **viewable** before anything is allowed to write to
one.

## What Changes

- Adds the **field-mapping contract** between the backend-agnostic entry model and a Projects v2 board:
  `id` → a `Backlog ID` custom field (whose presence is what makes an item an entry), `title` → the
  item title, `description` → the item body before a sentinel, `status` → the board's `Status`
  single-select through a fixed five-value option table, the **four** remaining list/prose fields
  (`changeEpics`, `attributionWarnings`, `runBaseline`, `notes`) → a fenced JSON block in the item body, and
  `createdAt`/`updatedAt` → the board item's own stamps. **Ten of the thirteen field slots get a carrier;
  three do not** — see the next bullet.
- Declares this backend's capability **`dependencyTracking: false`** — in the **backend store skill itself**,
  which is where `0041_02` puts a backend's capability declarations, the registry rows carrying no capability
  cell — so `dependsOn`, `dependencyEvidence`, and `dependencyRejected` are **mapped to nothing**: never read
  from a board, never written to one, and **not materialized at all** in the produced document, per `0041_02`'s
  tolerant-read scope for a non-tracking backend (not defaulted to their empty values either, which would make
  them part of this backend's contract). One declaration covers both `global-github-projects` and
  `custom-github-projects`, both resolving to the same skill. Of the backends this epic registers, `local-files`
  is the one that keeps dependency tracking — stated as a fact about the registry today rather than as an
  exclusivity rule, since `0041_02` lets any backend declare `dependencyTracking` explicitly or omit it and
  reads an omission as `true`. Two consequences carried through the whole slice: the **ready set on this backend is
  the `pending` entries in ascending `BK-NNNN` order** — the core `ready-set` operation with its order and
  suppression rule inherited unchanged from `0041_02`, but with **no dependency clause in its filtering
  condition**, there being nothing to filter on — and four of the nine problem codes (`unknown-id`,
  `self-edge`, `cycle`, `depends-and-rejected`) become **vacuous** here, since their only inputs are the
  three unmapped fields — all three, `dependencyEvidence`'s keys being an input to `unknown-id`. The `atomic` capability is a property of writing and is `0041_05`'s to declare; this
  slice declares no value, which under `0041_02`'s omission rule leaves this backend held to `atomic: true`
  **vacuously**, there being no `write-document` here for that guarantee to bind.
- Defines the **version gate over a board with no `version` key**: a marker line in the project's
  `shortDescription`/`readme`; `> 1` refuses in both directions; **absent reads as v1** — the one
  deliberate divergence from the file contract, stated as such.
- Defines **`BK-NNNN` allocation over board items with no persisted counter** — `max+1` over every
  entry's id including `done`, `cancelled`, and archived items — and the completeness precondition that
  makes a partial fetch fatal-*equivalent* rather than a quietly smaller backlog.
- Maps the **nine problem codes onto board-shaped defects with no tenth code**, including a **missing
  custom field** (`malformed-file` when required, no problem when optional) — and defines the one thing a
  problem code may *not* express: `0041_02` reserves its three fatal codes for a document that was
  **obtained and then found unusable** and requires a backend that can fail to *reach* its store to define
  a distinct outcome instead. So an **unreadable board** and a **partial/paginated fetch** return a named
  **`unreachable-store` `read-document` outcome** — fatal-**equivalent** in every consequence (nothing
  computed, shorter fatal rendering, no allocation) and deliberately **distinct from "no backlog exists
  yet"**, so the never-an-empty-backlog rule is structural rather than merely worded. It is an *outcome*,
  not a code: the nine-code vocabulary is untouched.
- Implements the **`read-document` primitive** of `0041_02`'s store interface — and no other: a tolerant
  read giving each absent **optional** carrier the schema's empty value **without coercion** (a missing,
  unset, or out-of-table `Status` is emphatically *not* in that set — it is a defect, never a default),
  unknown-field preservation in both board scopes, and a handle table kept outside the entry model. `load`,
  `allocate-id`, `ready-set`, and `commit` stay core operations and run **unchanged**.
- **Registers the backend** rather than branching on it: two rows in `0041_02`'s backend registry
  (`global-github-projects` and `custom-github-projects`, both → the new store skill), so no
  `/ptp:backlog*` command gains an `if system == …` test.
- Wires **only** the read-only `/ptp:backlog` view's *rendering*: board-shaped header, a scope note for
  unmanaged and archived items, and the hard rule that a post-preflight failed read renders as the
  **fatal-*equivalent* `unreachable-store` outcome — never an empty backlog**.
- **Ships no `write-document` primitive**, so every writer's existing refusal (installed by `0041_03`) is
  backed by a missing primitive rather than by wording alone — and none falls back to
  `openspec/backlog.json`.

## Context

The epic backlog's whole contract lives in `skills/ptp-backlog/SKILL.md` — the thirteen-field entry
model with its three required fields and per-field empty values, the tolerant-read never-coerce rule,
unknown-key preservation at every recognized object scope, the version gate that refuses in both
directions, `max(numeric)+1` id allocation with no persisted counter, the nine problem codes with their
fatal/structural split and specified emission order, writer eligibility, and the ready-set definition.
`commands/backlog.md` is the read-only view over it: six output sections, a shorter rendering under a
fatal problem, an attention section distinguishing all three `attribution` values, a ready-set
suppression rule, and a conditional stale-`in-progress` flag. Both are written against **one JSON file**.

The gap is not access — `0041_03` handles that — but **shape**. Projects v2 offers only TEXT, NUMBER,
DATE, SINGLE_SELECT, and ITERATION custom fields, so `changeEpics` (a list of objects) and
`attributionWarnings` (a list) have no native carrier at all; there is no top-level `version` key to gate on; item
timestamps are the board's own and move whenever anyone edits a card in the UI; the problem-emission
sort key's "entry index" fallback has no meaning without an array; and a board can carry items ptp never
created. Left unmapped, each of those becomes a silent coercion — the failure `ptp-backlog`'s
never-coerce rule exists to forbid — and the worst of them is a failed board read rendering as an empty
backlog a user then acts on.

Reading first is what makes the mapping safe to commit to: the view exposes every board-shaped defect
(a card with no `Backlog ID`, a duplicated id, an unset `Status`) while no writer can act on a
misreading, and `0041_05` builds on a contract that has already been exercised against a real board.

Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch,
0041_04_github-projects-read-path, 0041_05_github-projects-write-path,
0041_06_github-projects-runner-wiring. This slice depends on 0041_02_backlog-store-abstraction,
0041_03_github-projects-mcp-dispatch.

## Goals

- Every one of the thirteen field slots is accounted for: **ten name exactly one** carrier on a Projects v2
  board and **three (`dependsOn`, `dependencyEvidence`, `dependencyRejected`) name none**, being unmapped by
  declaration and therefore not materialized in the produced document; the two required custom fields (`Backlog ID`, `Status`) are the **only** fields a board must
  already have.
- The three unmapped fields are **never** read from or written to a board, and their absence is stated as a
  **declaration** (`dependencyTracking: false`) rather than as a default — so no reader mistakes an empty
  `dependsOn` for "this entry was checked and has no dependencies", and no validator is handed a defaulted
  emptiness to enforce.
- A board item is an entry **iff** it carries a `Backlog ID`; anything else is an **unmanaged item** —
  reported, harmless, and not a defect.
- A missing optional carrier yields the schema's empty value **in memory only**, with **no coercion** and
  nothing written back; a missing **required** carrier is `malformed-file` and fatal.
- All five `status` values map to `Status` option names through a fixed table; an out-of-table option and
  an unset option are both `malformed-entry`, never coerced to a nearby value.
- All nine problem codes have a stated board-shaped condition, an explicit backend-invariant note, or an
  explicit **vacuous-on-this-backend** note (the four dependency-derived codes), and **no tenth code is
  introduced**. No board condition is stated for a malformed dependency edge, a missing dependency evidence
  entry, or a rejection recorded against a live edge — those carriers do not exist here.
- A missing custom field lands in a named **code** with a stated class (`malformed-file` when the carrier is
  required, no problem at all when it is optional), while an unreadable board and a partial fetch land in the
  named **`unreachable-store` outcome** — fatal-*equivalent*, deliberately **not** one of the nine codes,
  because `0041_02` reserves those for a document it actually read. All three are named and classified, none
  is silent, and an unreadable board **never** renders as an empty backlog.
- `BK-NNNN` allocation stays a pure function of the board's current contents with **no persisted
  counter**, and refuses over an incomplete fetch.
- The ready set's **general shape** — the core `ready-set` operation, its deterministic ascending-`BK-NNNN`
  order — plus the ready-set **withholding** rule (which is its own existing `backlog` requirement, not part of
  `0041_02`'s `ready-set` operation) and the six view sections are inherited **unchanged**, and no
  board notion (column order, `Iteration`, `Priority`) influences them. What differs on this backend is the
  **filtering condition only**: it is `pending`, with no dependency clause (`dependencyTracking: false`), so
  the ready set is the `pending` entries in ascending id order and the next one is the head of that order.
- The read **retains** unknown keys inside the block — with their complete nested values, at both
  recognized object scopes — so `0041_05`'s write can re-emit them unchanged; the block's canonical
  serialization is **defined here and performed by `0041_05`**. Unrecognized **board** fields are never
  read, written, or removed.
- The backend is reached only through `0041_02`'s registry and store operations — no `/ptp:backlog*`
  command gains a backend-name test — and this slice supplies `read-document` and no `write-document`.
- Every writer still refuses with a stated reason (`0041_03`'s refusal, verified not duplicated) and none
  falls back to the file — with the refusal **obligation** restated as this capability's own, because
  `0041_03`'s SHALL is guarded on the GitHub read *and* write paths both being absent and this slice ships
  the read path (`design.md` §6.2).

## Non-goals

- **No write of any kind** to a board — no item creation, no field update, no creation of a project, a
  missing required field, or the version marker. That is `0041_05`.
- **No runner wiring.** The ready set is computed and displayed, never consumed. That is `0041_06`.
- **No amendment** to the entry model — its thirteen slots stay in the schema, there being no second schema
  variant, even though the three unmapped ones are not materialized on this backend — nor to the nine codes, the fatal/structural split, writer eligibility,
  the transition table, or the ready-set rule. This slice maps them and, for the three dependency fields,
  declares that it maps them **nowhere**; it changes none of them. The ready-set *rule* is untouched: what
  supplies this backend's ready set is `0041_02`'s **own** second definition, selected by the declaration — not
  a rule this slice rewrites, and not the same predicate left evaluated-but-inert.
- **No alternative encoding of the dependency graph.** No use of GitHub's own issue relations, tracked-by
  links, sub-issues, or a `dependsOn` custom field to reconstruct what `dependencyTracking: false` drops, and
  no migration of dependency data from a file backlog onto a board. A Projects-backed backlog has no
  dependency graph, full stop.
- **No `atomic` declaration.** That capability describes writing; declaring it — as `atomic: false`, with the
  substitute contract `0041_02` §3.5 requires — is `0041_05`'s. This slice's silence means `atomic: true` by
  `0041_02`'s omission rule and is vacuous, not an exemption claimed in advance.
- **No new config parameter and no selector-grammar change.** `backlog.system` is `0041_01`'s;
  `ptp-change-selector` is untouched and backlog ids remain outside `epic:` / `story:`.
- **No transport work** — namespace resolution, preflight, retry, and rate-limit handling are `0041_03`'s.
- **No migration** between the file store and a board, in either direction.
- **No multi-writer locking or transactional read.** Out of scope for v1 exactly as it is for the file.

## Alternatives considered

**1. Where the remaining list-shaped and prose fields live — one custom field per logical field, vs. one
JSON blob in a TEXT field, vs. a fenced JSON block in the item body (chosen).**

- *Custom-field-per-field* makes each value board-visible and filterable, which is genuinely attractive.
  But it needs a custom field per logical field to exist before a board is usable; `changeEpics` is an
  **array of objects** and a per-array-element field is impossible (Projects has no repeating fields), so it
  cannot be expressed without inventing an in-string encoding; and the "missing custom field" defect then
  fires once per field instead of twice. *Blast radius:* every existing board needs manual setup before it
  can be read.
- *One JSON blob in a TEXT field* needs one field and one parse and extends for free, but a Projects text
  value is a single-line input, and `changeEpics` + `attributionWarnings` + `notes` on a busy entry will
  exceed it. A truncated blob is **silent data loss** — the precise failure unknown-key preservation
  exists to prevent. *Risk:* unbounded and undetectable.
- *Fenced block in the body (chosen)* has room, stays hand-editable and visible (HTML-comment sentinels
  render invisibly), and drops the required-field count to **two**. Its cost is accepted and stated:
  `description` becomes positional (everything before the sentinel), which is also the correct reading of
  a card a human wrote by hand. *Reversibility:* high — moving to fields later is a mapping change with
  no schema change.

**2. `id` carrier — a title prefix vs. a dedicated `Backlog ID` field (chosen).** A `BK-0007 — …` title
prefix needs no custom field at all, but the title is the field users edit most in a UI with no
validation: one careless edit silently changes an entry's identity, and every reader must parse ids out
of free text. The dedicated field keeps the title pure prose and — decisively — gives the board an
explicit **membership marker**, which is what makes a mixed board (issues, PRs, hand-dragged cards)
workable at all.

**3. The absent version marker — strict parity vs. a sentinel item vs. reading it as v1 (chosen).**
Strict parity (`malformed-file`, fatal) is the most faithful to the file contract but makes **every
pre-existing board unviewable**, negating the slice's only goal, and this slice ships no writer to
create the marker. A sentinel *item* carrying the version works but pollutes the board with a fake card
needing exclusion from the entry set, from allocation, and from the view — three special cases for one
integer. Reading an absent marker as v1 costs nothing (v1 is the only version that exists), keeps a
board viewable, and is recorded as **the one deliberate divergence** so a later maintainer does not
"fix" it into an unusable backend.

**4. Archived board items — exclude them, exclude-but-count-them, or treat them as ordinary entries
(chosen).** Excluding them outright **reallocates their ids** — a silent collision. Excluding them from
the entry set while still scanning them for the id maximum keeps the view tidy but adds a second item
class to every rule downstream. Treating them as ordinary entries flagged as board-archived mirrors the
file contract exactly (nothing is ever deleted; `done` entries count forever) and needs no special case.

**5. An unparseable metadata block — fatal, or a per-entry structural problem (chosen).** Fatal would let
one malformed card blank the entire view, which is useless exactly when the user needs to see the board.
Per-entry `malformed-entry` keeps every other card rendering; the block-carried fields are then reported
**unavailable** rather than empty, because defaulting `attributionWarnings` or `changeEpics` to `[]` would
assert an absence the card does not support and so let the attention section go quiet on an entry that may
hold an undispositioned warning or a provisional epic link.

**6. Dependency tracking on a Projects board — carry the graph in the metadata block, vs. one Projects
relation-shaped encoding, vs. drop dependency tracking entirely (chosen).** Carrying `dependsOn`,
`dependencyEvidence`, and `dependencyRejected` in the block is mechanically easy — they are just three more
keys — and is what an earlier draft did. It was rejected on the strength of the *whole* dependency machinery
it drags onto a store nobody can validate: a hand-editable graph on a surface where anyone can copy a card,
retitle it, or delete it means edges silently pointing at ids that no longer exist, evidence and rejection
state a human can contradict in one click, and a **cycle a UI edit can create** — all of it invisible to
GitHub's own tooling, and all of it fed straight into what work a runner picks up next. Projects v2 offers no
relation field type either, so no board-native encoding exists to lean on. **Dropping it** (chosen, and a
confirmed product decision rather than a technical fallback) costs exactly one capability — ordering work by
prerequisite on a Projects-backed backlog — and buys the elimination of every failure above: with no edges,
`unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` become unraisable, the ready set reduces to
the `pending` entries in id order, and the only way to misread the board's scheduling is to misread `status`.
`local-files` keeps dependency tracking (and any other backend may, `0041_02` reading an omitted declaration as
`true`), so the capability is not lost from ptp — it is lost from **this
backend**, which is what the `dependencyTracking` flag exists to say out loud. *Reversibility:* moderate —
re-adding the three block keys later is a mapping change plus a flag flip, with no schema change, though a
board written while the flag was `false` carries no edges to recover.

## Design

Full detail in `design.md`. The shape:

- **Membership before fields.** An item is an entry iff its `Backlog ID` custom field is non-empty.
  Anything else is an unmanaged item — excluded from `epics` and from allocation, reported, not a defect.
  This ordering is what keeps "an absent required field is never defaulted" true: an unmanaged item never
  became an entry.
- **Carriers.** `id` → `Backlog ID` (TEXT); `title` → the item title; `description` → the body before
  `<!-- ptp-backlog:begin -->`; `status` → the `Status` single-select via a fixed five-value option table
  accepting both the ptp and GitHub-default spellings; `changeEpics`, `attributionWarnings`, `runBaseline`,
  `notes` → keys of the fenced JSON block between the sentinels; `createdAt`/`updatedAt` → the board item's
  own stamps. **Six carriers in three groups** — two required custom fields, the item's title and body, the
  two board stamps.
- **Three slots, no carrier.** `dependsOn`, `dependencyEvidence`, `dependencyRejected` — `dependencyTracking:
  false`. They are read from nothing, written to nothing, and **not materialized** in the produced document
  (`0041_02`'s own rule for a non-tracking backend; the ten mapped slots still match the `local-files`
  backend's output exactly), and a block key of one of those names is an **unrecognized key**: retained,
  reported, ignored — never read into the field of that name. The ready set is therefore the `pending`
  entries in ascending `BK-NNNN` order, and four of the nine codes are vacuous.
- **Only `Backlog ID` and `Status` must pre-exist.** A missing required carrier is `malformed-file`
  (fatal); a missing optional carrier is not a defect and yields the empty value in memory only.
- **Version.** A marker line in `shortDescription` then `readme`; `> 1` → `unsupported-version` (both
  directions); non-integer / `< 1` → `malformed-file`; **absent → v1**, rendered as
  `1 (assumed — no version marker on the board)`.
- **Timestamps.** The board's stamps are authoritative and normalized to UTC instants; block keys of
  those names are ignored-but-retained (data, not lexical form) and reported. "Bump only what changed" is
  **the core's rule and stays in force, neither delegated nor diverged**: core `commit` still performs its
  in-memory bump, this backend does not persist `updatedAt`, so the write path **discards** that value and
  the board's own stamp is authoritative on the next read — which is why the rule cannot be violated here.
  Nothing the view *computes* reads a timestamp, so UI churn cannot move the ready set.
- **Allocation.** `max+1` over every entry's id (archived and terminal entries included, unmanaged items
  excluded), never from the item count, no counter anywhere — and it **requires a complete fetch**, which
  is why a partial fetch is fatal.
- **Codes.** Two of the nine are backend-invariant (`duplicate-id`; `unsupported-version`, differing only in
  where the version came from) and **four are vacuous on this backend** (`unknown-id`, `self-edge`, `cycle`,
  `depends-and-rejected` — derived solely from the three unmapped dependency fields (`unknown-id` reading
  `dependencyEvidence`'s keys as well as the two id arrays), so no board state can raise
  one; they stay in the vocabulary and a consumer still handles all nine); `unparseable-file`,
  `malformed-file`, and `malformed-entry` gain board-shaped conditions — with `unparseable-file` scoped to a
  board that **was obtained** and proved uninterpretable, failure-to-*reach* being the `unreachable-store`
  outcome instead (`design.md` §5.0). The emission sort key's "entry
  index" fallback becomes the **board item's node id**, so the problem list stays total and deterministic.
- **The read returns two things:** the backend-agnostic `{ version, epics }` document (sorted ascending
  numeric id, never board order) plus a **handle table keyed by the board item's node id** —
  `nodeId → { itemId, backlogId, contentType, isArchived }` — kept **outside** the entry objects, so the
  entry model stays identical to the file backend's. It is keyed by node id rather than by `BK-NNNN` because
  a duplicated id (a supported structural read) would otherwise lose a row and a malformed id has no
  well-formed key; the `BK-NNNN` lookup `0041_05` needs is a derived view, well-defined exactly when the
  store is writer-eligible.
- **Wiring.** Only `/ptp:backlog`: board-shaped header, a scope note (unmanaged items, archived entries,
  ignored block timestamps, unreachable-archived-items capability limit), everything else unchanged. It
  creates nothing — not a project, not a missing field, not an item — and a failed read is a fatal
  problem, never an empty backlog. Writers refuse with a reason and never fall back.
- **Where it lands.** A **new `0041_02` backend store skill**,
  `skills/ptp-backlog-store-github-projects/SKILL.md` — the sibling of `ptp-backlog-store-local-files`
  that `0041_02` says `0041_03`–`0041_05` add. It is **not** `0041_03`'s `ptp-github-projects-mcp`, which
  is transport-only; that skill is cited for namespace resolution and preflight, never restated. Plus two
  registry rows in `skills/ptp-backlog/SKILL.md` and nothing else there; `commands/backlog.md`'s
  rendering; the four writer commands **verified, not edited**; spec delta as a new
  `backlog-github-projects` capability (justified in `design.md` §0).

## Risks & edge cases

- **BLOCKING PREREQUISITE — `0041_02` must land a four-part amendment before this slice can be applied.**
  Not a residual risk but a checked, currently-unmet dependency, so it leads this list. `0041_02`'s delta as
  written (a) lets `read-document` return only a **fatal** problem and points only the three fatal codes'
  conditions at the backend, (b) defines no `unavailable` field state, (c) gives **`load`** no branch for a
  result carrying no document, so the reachability outcome `design.md` §5.0 defines could never reach a
  consumer, and (d) says "a **backend** SHALL supply exactly two primitives", which forbids the read-only
  registration this slice performs — in **two** places, the "exactly two primitives" rule and, one paragraph
  away, the reserved outcome being owed from "`read-document` **and `write-document`**", which a backend
  supplying no write primitive cannot discharge. All four are specified as one amendment in `design.md` §5.4 and recorded
  in its §7 sibling table. Two of the four carry a **shape** constraint the gate checks explicitly, because
  the obvious wording of each would reopen a hole rather than close one: part (a) must be **additive**,
  leaving the **document-less** fatal result intact — an `unparseable-file` over an obtained-but-uninterpretable
  board has no document for its problem to ride alongside; part (b)'s `unavailable` must be a **mask naming
  the affected entries and fields**, carried out of `read-document` and never a substituted field value in the
  document — the document has to stay shape-identical, over the slots this backend materializes, to the
  `local-files` backend's — though it needs **no**
  core-side derivation-exclusion clause, since with `dependencyTracking: false` the maskable fields are
  `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes` and the core derives nothing from any of
  them (`design.md` §5.4 part 2, narrowed from an earlier draft); and part (c) must cover **every** document-less
  result, not the reachability outcome alone, or the fatal result part (a) preserves is defined and
  undeliverable through `load`. Until `0041_02`
  lands it, `/ptp:apply` on this slice must not be started: the alternative — inventing a tenth problem
  code, defaulting a broken block's fields, or emitting a competing `backlog` delta here — is what
  `design.md` §0 and §5 exist to forbid. Task 1.1a is the gate; task 4.7 re-checks it.

- **A human drags a card onto the board.** The single most likely real event. Handled by design: an
  unmanaged item, reported and harmless — *not* a `malformed-entry` that would block every writer. This
  is why the membership rule exists.
- **A copied card duplicates a `Backlog ID`.** `duplicate-id`, structural, writer-ineligible — the same
  answer a file gives, far more reachable on a board. Named in the view.
- **A partial fetch read as a smaller backlog.** Fatal by construction, because the alternative is a
  silent id collision on the next allocation.
- **An expired token or an absent Projects tool** — two conditions, deliberately two exits. An expired
  token is a *post-preflight* transport failure: the `unreachable-store` outcome through the shorter fatal
  view. An
  absent Projects tool is a *failed preflight*: `0041_03`'s non-silent STOP, which owns that message shape.
  Neither may ever render as "no entries yet", and no installed GitHub MCP namespace is currently known to
  expose a Projects tool, so the STOP is the *expected* path today — which is exactly why the
  honest-failure rule is a requirement rather than a nicety.
- **Shipping the read path lapses `0041_03`'s writer-refusal guard.** That requirement is guarded *"while
  the GitHub **read and write** paths are absent"* and its refusal reports *"the GitHub **read/write** paths
  are not yet implemented"* — correct when both were absent, stale the moment this slice lands, in two ways:
  the SHALL's antecedent fails, and the message contradicts a repository where `/ptp:backlog` renders a
  board. **Non-blocking**, unlike the `0041_02` amendment, because a safe fallback exists and costs no
  correctness: this slice's own writer-refusal requirement carries the obligation on the write path's absence
  alone, so the prohibition survives the guard. The narrowing of the guard, the message, and the
  passing-preflight scenario to the write path is `0041_03`'s to make and is recorded as a non-blocking
  dependency note (task 1.1a); task 8.1 expects the stale wording and forbids "fixing" it here, since a
  corrected copy in the same file is the second, divergently-worded refusal `design.md` §6.2 exists to
  prevent.

- **`updatedAt` churn from UI edits.** Real and unavoidable; stated as a delegated rule. Harmless where
  it matters because nothing computed reads a timestamp. One **non-blocking** interface note rides along, filed
  rather than argued: `0041_02`'s *complete document, never partially* clause says nothing about a field whose
  carrier the **store** maintains, which is what `updatedAt` is here, so the clause that a store-maintained
  carrier is persisted by the store (a writer omitting it not having written partially) is a prerequisite of
  **`0041_05`**, not of this slice — which ships no `write-document` and so can never perform the discard
  (`design.md` §3, seam 4).
- **An out-of-table `Status` option** (`Needs review`) — `malformed-entry`, never coerced. Structural, so
  the ready set is withheld rather than computed from a guessed status.
- **A board whose `Status` field lacks an option** for some enum value — not a read defect (no item can
  carry a nonexistent option); recorded as a named seam for `0041_05`.
- **Unreachable archived items.** The read proceeds and says so in the scope note, but with the next id
  `unavailable` and the **ready set withheld** — because an unreachable archived tier leaves the `pending` set
  incomplete, and a `pending` archived entry with a lower number would have been the *head* of the order a
  runner consumes. The id-graph codes are not "withheld" here: they are **vacuous** on this backend
  (`dependencyTracking: false`), so there is no graph to misjudge and the old false-`unknown-id` hazard cannot
  arise. Making the whole read fatal was rejected as over-strict for a read-only view (`design.md` §6.1.1).
- **A hand edit putting `createdAt` — or a `dependsOn` — in the block.** Ignored, preserved, reported — not a
  defect, because breaking a board over a harmless edit is worse than ignoring one key, and reading a
  hand-written edge would contradict `dependencyTracking: false`.
- **A user expects dependency ordering on a Projects-backed backlog and does not get it.** Accepted and made
  loud rather than mitigated: the scope note states that this backend does not track dependencies, the
  entries table's dependency cells read *not tracked on this backend* rather than showing an empty list, and
  `local-files` remains available for a backlog that needs prerequisite ordering (`design.md` §1.7).
- **Concurrent board edits.** The read is not transactional; two reads may differ. The purity guarantee
  is narrowed honestly to "of the produced document", not "of the board over time".
- **Sibling surfaces.** `0041_01`–`0041_03` were authored concurrently but are now readable, and this
  slice binds to their actual surfaces — the three-value `backlog.system` domain, `0041_02`'s
  primitives/operations/registry, and `0041_03`'s transport-only skill with its preflight STOP. `design.md`
  §7 records the two places an earlier draft bound to assumed surfaces and got it wrong. Residual risk is
  that a sibling's own plan review moves one of those surfaces before apply; each is cited by name so the
  correction stays mechanical.

## Impact

- **Spec capabilities.** ADDS a new capability `openspec/specs/backlog-github-projects/spec.md`
  (delta at `specs/backlog-github-projects/spec.md`) carrying everything backend-scoped, **plus one
  narrowly MODIFIED requirement** on `backlog` (delta at `specs/backlog/spec.md`):
  *"`/ptp:backlog` renders a read-only view of the backlog"*, whose header clause is unconditionally
  "the file path" today and so is in genuine conflict with a board-backed header. The edit is held to the
  header's **store identity** and the three things that follow from it, enumerated exhaustively in
  `design.md` §0: the store-identity substitution wherever the header names a file path (normal rendering,
  "no backlog yet" clause, fatal-rendering "always shown" clause) plus one new paragraph saying store
  identity is the *only* backend-dependent part of the header; one sentence extending the read-only posture
  to a non-file store; the explanatory phrase "an unparseable **file** has neither" becoming "an
  unparseable **store** has neither"; and, in that same new paragraph, one sentence stating the clause does
  not close the header — another capability may specify an additional header line, governed by that
  capability — without which the "only backend-dependent part" wording would contradict `0041_03`'s
  GitHub-only **preflight verdict line**, already placed in this header. One existing scenario is re-scoped to the `local-files` backend and one
  is added for a non-file store's header. The six sections, the fatal rendering itself, the argument handling,
  the attention rules, and every other clause and scenario are unchanged. No sibling delta touches that requirement (`0041_02` modifies seven *others* and adds four; `0041_05`'s
  `backlog` delta is ADDED-only with thirteen requirements — counts re-read from their current deltas), so the edit is uncontested — see `design.md` §0. Note what does **not** widen
  that edit: rendering the entries table's dependency cells as *not tracked on this backend* stays inside the
  new capability, because the view requirement says which cells the table carries and says nothing about how an
  untracked field is displayed (`design.md` §6.1).
- **Files.** `skills/ptp-backlog-store-github-projects/SKILL.md` (**added**),
  `skills/ptp-backlog/SKILL.md` (**two backend-registry rows only**, value→skill and no capability cell — the
  `dependencyTracking: false` declaration lives in the backend's own skill, per `0041_02`; no cross-reference
  line either: a named one
  would fail `0041_02`'s task 7.4, which scopes backend names to the registry *table*, and is redundant against
  the generic backend pointer `0041_02` already installs; see `design.md` §0),
  `commands/backlog.md`, `README.md`. The four writer commands
  (`commands/backlog-add.md`, `-edit.md`, `-run.md`, `-continue.md`) are **read and verified, not
  modified** — `0041_03` owns their refusal.
- **Backwards compatibility.** N/A — pre-production, and the default `backlog.system` stays `local-files`,
  so a repository that sets nothing sees **no behavior change at all**. Nothing in
  `openspec/backlog.json`'s contract is amended.
- **Telemetry.** None. `/ptp:backlog` is not wrapped in `ptp-run-at-model` and opens no telemetry window;
  that is unchanged.
- **Docs.** `README.md`'s `/ptp:backlog` entry currently states the file path and "never creates the
  backlog file" — it gains the board-backed sentence, the never-creates-anything-on-a-board clause, and one
  clause stating that a Projects-backed backlog **does not track dependencies**, so its ready set is the
  `pending` entries in id order.
- **Migration.** None. No file is read, written, or converted by this slice.
- **Untouched.** `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`,
  `ptp-parallel-fanout`, `ptp-config`, and every workflow/script under `workflows/` and `scripts/`.

## Success criteria

1. The thirteen-field mapping table is complete: **ten** fields each name exactly one carrier, the **three**
   dependency fields (`dependsOn`, `dependencyEvidence`, `dependencyRejected`) name **none**, are marked
   unmapped by declaration, and are **not materialized** in the produced document, and only `Backlog ID` and `Status` are required to pre-exist on a board. A grep of
   the new text finds those three names only in the unmapped rows, in the unrecognized-block-key rule, and in
   statements that they are not tracked — never as a carrier, a read input, or a write target.
   **1a.** This backend declares **`dependencyTracking: false`** in the store skill — the place `0041_02`
   puts a backend's capability declarations — with the two registry rows carrying value→skill and no capability
   cell, and the ready-set text states the filtering condition as **`pending`, with no dependency clause**,
   the order and suppression rule inherited unchanged. No text describes this backend's ready set as
   dependency-filtered.
2. All nine problem codes carry either a board-shaped condition, an explicit backend-invariant note, or an
   explicit **vacuous-on-this-backend** note (the four dependency-derived codes), the three groups summing to
   nine; and a grep of the new sections finds **no tenth code**.
3. A missing **required** custom field yields `malformed-file` (fatal); a missing **optional** one yields
   no problem and the schema's empty value, with no write-back.
4. A post-preflight unreadable board and an incomplete paged fetch both yield the **`unreachable-store`
   outcome** — never one of the three fatal codes, per `0041_02`'s obtained-then-unusable rule — while a
   **failed preflight** exits through `0041_03`'s STOP with no code or outcome of ours. The two
   `unreachable-store` cases render the shorter fatal output; the failed preflight renders the **full STOP
   message**, because registering a backend makes `/ptp:backlog` a store-reading operation and so ends
   `0041_03`'s not-registered exemption from that message (`design.md` §6.1.0). All three exits are provably
   **never** "no entries yet", and the failed-preflight exit's rendering is distinct in **shape** from the other
   two — three exits, **two** rendering shapes, the two `unreachable-store` exits deliberately sharing the
   shorter fatal output and differing only in the transport detail named. (A fourth cause, an
   obtained-but-uninterpretable board, shares that same shape while naming an `unparseable-file` row instead;
   see `design.md` §5.1.) A grep confirms no fatal code is used
   for a failure to reach the board. A `read-only` verdict is not a further exit: it stops writers only, so the
   read proceeds.
5. An unset or out-of-table `Status` yields `malformed-entry` and is never coerced; a card with no
   `Backlog ID` is reported as an unmanaged item and raises no problem.
6. Allocation **cites** the core `allocate-id` operation rather than restating its formula, and documents
   only this backend's contribution: archived and terminal entries counted, unmanaged items excluded, a
   complete-fetch precondition, and no manifest or sentinel item on the board.
7. A read over a block carrying an unrecognized key **retains** that key and its complete nested value in
   the produced document (at the block's top level and inside a `changeEpics` element), and the block's
   canonical serialization is stated in full — **at both scopes**, the `changeEpics` element's own recognized-
   then-unknown key order and its preserved array position included, since "in full" is otherwise false for
   the nested scope this very criterion names — so `0041_05` can re-emit the key's **data** intact.
   Preservation is of the **data, not the lexical form**, exactly as `ptp-backlog` already defines it: the
   block is reserialized canonically, so indentation and line endings are normalized throughout and are
   *not* expected to survive byte-identically. **Key-order normalization is scoped, not blanket** — it applies
   at the two **recognized** object scopes the serialization rule covers (the block's top level and each
   `changeEpics` element), while the internal ordering of an **unrecognized** value's own nested objects is
   emitted exactly as read and never re-sorted (`design.md` §1.5). Stating the scope is what makes the
   criterion checkable: a blanket "key order is normalized" would contradict the never-re-sort rule. (The one place bytes *are* preserved verbatim is a
   **malformed** region, which is never reserialized — `design.md` §1.2.) Round-tripping through a write is
   `0041_05`'s criterion, not this slice's: no write path ships here. Unrecognized board fields are never
   read, written, or removed.
8. The ready set's **shape** — the core operation invoked, its ascending-`BK-NNNN` order, its suppression
   rule — is unchanged and no board notion (column order, `Iteration`, `Priority`, item position) influences
   it, while its **filtering condition** on this backend is stated as `pending` with no dependency clause
   (criterion 1a). The two claims are checked separately, since "unchanged" alone would be false and "no
   dependency clause" alone would license a second ordering rule.
9. All four writers still refuse with a stated reason under a GitHub Projects system and none falls back to
   `openspec/backlog.json` — verified against `0041_03`'s installed refusal, with **no second refusal
   added** and **no `write-document` primitive** shipped. The refusal **obligation** is carried by this
   slice's own requirement rather than by `0041_03`'s guard, which this slice's read path lapses; the
   installed refusal's stale "read/write paths" wording is a **non-blocking** note against `0041_03`, not a
   failed criterion (`design.md` §6.2).
10. `backlog.system`'s two GitHub values each have a registry row resolving to the new store skill, and a
    grep finds no `if system == …` backend test in any `commands/backlog*.md`.
11. `npx -y openspec validate 0041_04_github-projects-read-path --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0041_04_github-projects-read-path\brainstorm.md` — the
  brainstorm this proposal transcribes (options, tradeoffs, assumptions).
- `E:\git\AlmogMaayan\ptp\openspec\changes\0041_04_github-projects-read-path\design.md` — the
  field-mapping table, the allocation algorithm, and timestamp reconciliation in full.
- `E:\git\AlmogMaayan\ptp\skills\ptp-backlog\SKILL.md` — the entry model, the nine codes, writer
  eligibility, and the ready set this slice maps onto a board.
- `E:\git\AlmogMaayan\ptp\commands\backlog.md` — the read-only view being wired.
- `E:\git\AlmogMaayan\ptp\openspec\specs\backlog\spec.md` — the capability this slice touches with
  **exactly one** narrowly MODIFIED requirement (the `/ptp:backlog` view's header store identity) and
  otherwise deliberately leaves alone; see `Impact` and `design.md` §0.

Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch,
0041_04_github-projects-read-path, 0041_05_github-projects-write-path,
0041_06_github-projects-runner-wiring. This slice depends on 0041_02_backlog-store-abstraction,
0041_03_github-projects-mcp-dispatch.
