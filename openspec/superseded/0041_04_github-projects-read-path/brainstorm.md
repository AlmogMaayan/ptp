# Brainstorm — `0041_04_github-projects-read-path`

**Autonomous-mode brainstorm** (run inline from `/ptp:plan-multiple` → `/ptp:plan` steps 2–6). No
clarifying questions were asked; every ambiguity is resolved with a stated interpretation and recorded
under *Assumptions*.

## The problem

`ptp-backlog` defines the epic backlog as **one JSON file** (`openspec/backlog.json`) with a
thirteen-field entry model, a nine-code problem vocabulary, and a ready-set rule. Slice `0041_02`
lifts the store operations out of that file assumption into a backend-agnostic interface over the same
entry model; `0041_03` resolves *which* MCP tool namespace can talk to a GitHub Projects v2 board and
preflights it.

Neither of those answers the question this slice exists for: **a Projects v2 board is not a document.**
It has no top-level object, no `epics` array, no arbitrary nesting, no list-of-refs field type, and no
place to keep a counter. It *does* have things a file does not: per-item titles and bodies, a
project-level single-select `Status` field, custom fields that may or may not exist, its own
`createdAt`/`updatedAt` on every item, pagination, archived items, and items a human dragged on that
ptp never created.

So two things have to be settled before any read can be implemented:

1. **A field-mapping contract** — where each of the thirteen fields lives on a board.
2. **What the nine problem codes mean over board-shaped defects**, including three defects a JSON file
   cannot have: a **missing custom field**, an **unreadable board**, and a **partial/paginated fetch**.

Then the read half of `0041_02`'s interface is implemented over that contract, and exactly one consumer
is wired: the read-only `/ptp:backlog` view. Every writer keeps refusing.

## Context explored

- `skills/ptp-backlog/SKILL.md` (1168 lines) — read in full. The thirteen fields with their canonical
  order, empty values, and required-on-read subset (`id`, `title`, `status`); the tolerant-read
  never-coerce rule; the canonical-write byte-stability rules; unknown-key preservation at *every*
  recognized object scope; the version gate refusing in both directions; the whole-file
  read-modify-write IO protocol with its never-creates-on-read rule; `max(numeric)+1` id allocation
  with **no persisted counter**; the nine problem codes with their fatal/structural split, their
  **specified emission order** and its three-part total sort key; the writer-eligibility rule; and the
  ready-set definition with its topological order.
- `commands/backlog.md` — the read-only view: six output sections, the shorter fatal rendering, the
  attention section, the ready-set suppression rule, the conditional stale flag, and the hard rules
  (creates nothing, no branch guard, no `ptp-run-at-model`, no argument, no reconciliation affordance).
- `openspec/specs/backlog/spec.md` — the existing requirement set the `backlog` capability already
  carries (including *"`/ptp:backlog` renders a read-only view of the backlog"*).
- `openspec/changes/archive/2026-07-29-0036_01…`/`…0038_01…` — artifact conventions: contracts land as
  prose skills, one skill grown across the slices of an epic, spec deltas as ADDED/MODIFIED
  requirements with `#### Scenario:` blocks.
- The installed MCP surface — three GitHub namespaces (`mcp__github__*`,
  `mcp__mcp-github-almogmaayan__*`, `mcp__mcp-github-git37__*`), **none of which currently exposes a
  Projects v2 tool**. This is why `0041_03`'s preflight is load-bearing and why "unreadable board" has
  to be a first-class, honestly-reported outcome rather than an edge case.

## Decision 1 — where do the list/map-shaped fields live?

Seven of the thirteen fields have no native Projects v2 carrier: `dependsOn` (list of refs),
`dependencyEvidence` (map), `dependencyRejected` (list), `changeEpics` (list of objects),
`attributionWarnings` (list), `runBaseline` (null-or-list), and `notes` (multi-line string). Projects
v2 offers only TEXT, NUMBER, DATE, SINGLE_SELECT, and ITERATION custom fields.

**Option A — one custom field per array element / per logical field.** A `Depends On` text field, a
`Change Epics` text field, etc.
*Tradeoff:* every field is board-visible and filterable, which is genuinely nice. But it needs seven
custom fields to exist before a board is usable, each with a length cap; `dependencyEvidence` is a
*map* and cannot be expressed at all without inventing an in-string encoding; and a per-element field
is impossible (Projects has no repeating fields). It also makes the "missing custom field" defect fire
seven ways instead of two.

**Option B — one structured JSON blob in a single TEXT custom field.**
*Tradeoff:* one field, one parse, trivially extensible, and unknown-key preservation falls out for
free. But Projects v2 text-field values are short (a single-line text input in the UI), and
`dependencyEvidence` plus `changeEpics` plus `notes` on a busy entry will exceed that; a truncated
blob is silent data loss, which is the exact failure `ptp-backlog`'s unknown-key rule exists to
prevent. Also unreadable and un-hand-editable in the UI.

**Option C (chosen) — a fenced JSON block inside the item's *body*, delimited by sentinel HTML
comments; the body prose before the sentinel is `description`.**

```
<free prose — this is `description`>

<!-- ptp-backlog:begin -->
```json
{ "dependsOn": ["BK-0002"], "dependencyEvidence": { "BK-0002": "…" }, … }
```
<!-- ptp-backlog:end -->
```

*Why it wins:* the body has room (orders of magnitude more than a text field), the block is visible
and hand-editable in the GitHub UI, HTML comments render invisibly, and the whole mapping needs only
**two** custom fields to exist (`Backlog ID` and the board's own `Status`) — a low enough bar that an
existing board is usable as-is. It also keeps `description` exactly where a human expects it: the top
of the card.

*Cost, accepted:* the body is now dual-purpose, so `description` is defined by *position* (everything
before the sentinel) rather than by its own carrier. A body with no sentinel is entirely
`description`, with every block-carried field at its empty value — which is precisely the right
reading of a card a human wrote by hand.

## Decision 2 — `id`: title prefix or its own field?

**Option A — prefix the item title (`BK-0007 — Add the thing`).** No custom field needed at all.
*Rejected:* the title is the single field users edit most, in a UI with no validation; one careless
edit silently changes an entry's identity or destroys it. And it forces every reader to parse ids out
of free text.

**Option B (chosen) — a dedicated `Backlog ID` TEXT custom field.** The title stays pure prose.

The second, larger consequence of Option B is the one that makes it clearly right: **presence of a
`Backlog ID` value is what claims a board item as a backlog entry.** A board can therefore hold
ordinary issues, PRs, and hand-dragged cards alongside ptp's entries. An item with **no** `Backlog ID`
is an **unmanaged item** — not an entry at all, excluded from the entry set and from id allocation,
reported by the view, and *not* a defect. An item whose `Backlog ID` is **present but malformed**
(`bk-1`, `BK-x`) *is* an entry with a broken id — `malformed-entry` on `id`, which under
`ptp-backlog`'s writer-eligibility rule makes the whole store writer-ineligible, exactly as it would
in a file.

That split is load-bearing: membership is decided **before** field reading, so "an absent required
field is never defaulted" is not violated by an item that was never an entry.

## Decision 3 — `status`, the five-value mapping, and its two absent cases

`status` maps to the board's own **`Status` single-select**. A default Projects board ships
`Todo / In Progress / Done`; ptp needs five values. The mapping is **by option name, case-insensitively,
against a fixed table** that accepts both the ptp spelling and the GitHub-default spelling:

| entry `status` | accepted option names |
|---|---|
| `pending` | `pending`, `Todo` |
| `in-progress` | `in-progress`, `In Progress` |
| `done` | `done`, `Done` |
| `blocked` | `blocked`, `Blocked` |
| `cancelled` | `cancelled`, `Cancelled`, `Canceled` |

Three failure shapes, deliberately landing in three different places:

- **Option name outside the table** (`Needs review`) → `malformed-entry` on `status`, **never coerced**
  to the nearest value. Coercing here would silently place work in — or out of — the ready set, the
  precise failure `ptp-backlog`'s never-coerce rule names.
- **No `Status` value set on the item** (a real Projects state) → `malformed-entry` on `status`,
  because `status` is required-on-read and a tolerant reader may never invent it.
- **The board has no `Status` field at all** → not a per-entry defect but a **store-level** one:
  `malformed-file`, fatal. No item on that board can produce a required field, so nothing is
  computable — which is exactly what `malformed-file` means for a file whose `epics` key is missing.

That third row generalizes into the rule for the whole *missing custom field* defect: **a missing
required carrier (`Backlog ID`, `Status`) is `malformed-file` and fatal; a missing optional carrier is
not a defect at all** — the tolerant read supplies the empty value, in memory, coercing nothing. Since
Option C put every optional field in the body, "missing optional carrier" collapses to "no sentinel
block", which is the common, healthy case for a hand-made card.

## Decision 4 — the version gate on a board with no `version` key

`ptp-backlog`'s gate is stated over a required top-level `version` integer: absent → `malformed-file`,
fatal, both directions. A board has no such key. Three options:

**Option A — strict parity: require a marker, treat absence as `malformed-file`.** Honest to the file
contract, but it makes **every pre-existing board unviewable** until something writes the marker — and
this slice ships no writer. It would defeat the slice's one goal ("a Projects-backed backlog is
viewable").

**Option B — a sentinel *item* on the board carrying the version.** Works, but pollutes the board with
a fake card that then needs excluding from the entry set, from id allocation, and from the view — three
special cases to buy one integer.

**Option C (chosen) — the marker is a *convention on a description string*, and its absence reads as
v1.** The read scans the project's `shortDescription`, then its `readme`, for a line matching
`^\s*ptp-backlog-version:\s*(\S+)\s*$`.
- present and integer > 1 → `unsupported-version`, fatal, both directions (unchanged from the file
  contract, and the reason the gate exists: a newer ptp's board may carry fields this version would
  drop).
- present and non-integer or < 1 → `malformed-file`, fatal.
- **absent → the store synthesizes `version: 1` in memory.**

This is the **one deliberate divergence** from the file contract, and it is stated as such rather than
hidden. Its justification: on a board the marker is not a document key that a writer necessarily
controls but a line in a human-edited description, so its absence cannot distinguish "written by ptp
v1" from "a board a human made" — and defaulting to the only version that exists loses nothing, while
refusing would make the backend unusable. The header renders it honestly as
`1 (assumed — no version marker on the board)`.

## Decision 5 — timestamps

Projects items carry their **own** `createdAt` and `updatedAt`. The entry model has fields of the same
name. Two answers to one question is the drift this repository forbids, so:

- **The board's item timestamps are authoritative.** `createdAt` ← the item's `createdAt`; `updatedAt`
  ← the item's `updatedAt`, each normalized to an ISO-8601 UTC instant. A value that cannot be so
  normalized is `malformed-entry` on that field, never coerced.
- **The metadata block does not carry them.** `createdAt` / `updatedAt` keys found inside the block are
  **not recognized carriers**: they are preserved verbatim (they survive a read-modify-write like any
  unknown key) but play **no part** in the entry model, and the read reports that it ignored them.
  Refusing them as `malformed-entry` was considered and rejected — it would make a harmless hand edit
  break the board.
- **The honest consequence, stated once:** on this backend `updatedAt` is *the board's* timestamp, so
  it moves whenever anyone edits the card in the GitHub UI. `ptp-backlog`'s "bumped only on entries
  the operation actually changed" rule is therefore **delegated to the board** here; it cannot be
  enforced against a store that stamps itself. This slice only *reports* that; `0041_05` inherits it
  and cannot suppress it either.

## Decision 6 — id allocation with no persisted counter

Unchanged in form: `next = max(numeric part of every entry's Backlog ID) + 1`, minimum width four,
every status counted including `done` and `cancelled`, and **no counter, no manifest, no sentinel
item** — a pure function of the board's current contents, exactly as `ptp-change-selector` §4 derives
an epic number from the filesystem.

What changes is what "the board's current contents" costs. Three consequences follow, and they are the
reason the read path had to be specified before the write path:

1. **Allocation requires a *complete* item set.** `max+1` over a partially-fetched board reuses a live
   id and silently collides two epics. This is why a partial/paginated fetch must be **fatal** rather
   than a warning (Decision 7).
2. **Archived items still count.** They are ordinary entries on this backend — included in the entry
   set and in the max scan, flagged in the view as board-archived. This mirrors the file contract,
   where nothing is ever deleted and `done` entries keep counting forever. Excluding them would
   reallocate their ids.
3. **The file contract's "ids can be reused after a hand-deletion" limitation is *worse* here** —
   deleting a card is one click and leaves no trace ptp can read. Accepted explicitly rather than
   engineered around, with the same reasoning v1 used: a persisted counter reintroduces exactly the
   persisted state the rule avoids.

## Decision 7 — the nine codes over board-shaped defects

The vocabulary is **fixed at nine codes**; no board-specific code is invented, because the whole point
of `ptp-backlog`'s "shared vocabulary for the whole epic" is that a consumer classifies a defect the
same way whatever produced it. The satisfying result of working it through: **six of the nine codes are
backend-invariant** — `duplicate-id`, `unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected`
are pure functions of the *produced document*, and `unsupported-version` differs only in where the
version comes from. Only three need board-shaped conditions:

| Code | Class | Board-shaped condition |
|---|---|---|
| `unparseable-file` | fatal | the board could not be obtained **as a document**: the resolved tool call failed, the namespace is unresolved or lacks a Projects read tool (per `0041_03`'s preflight), the project does not exist or is not visible, authentication/authorization failed, **or the paged fetch did not complete** (a page errored, or the cursor was not exhausted) |
| `malformed-file` | fatal | a **required carrier field is missing** from the board (`Backlog ID`, `Status`), the `Status` field is not a single-select, or a present version marker is non-integer / < 1 |
| `malformed-entry` | structural | as in the file contract, **plus**: `Backlog ID` present but malformed; `Status` unset or an out-of-table option; the sentinel block is **not valid JSON**; a board timestamp that will not normalize |

Two sub-decisions inside that table matter more than the table:

**An unreadable board is `unparseable-file`, not an empty backlog.** This is the single most important
anti-footgun in the slice: a network failure, an expired token, or a missing Projects tool must **never**
render as "no entries yet". A view that quietly shows an empty backlog because a token expired is worse
than one that shows nothing, because the user acts on it.

**An item's unparseable metadata block is per-*entry* and structural, not fatal.** One malformed card
must not blank the view. But the block-carried fields are then **unavailable**, not empty: defaulting
`dependsOn` to `[]` there would *widen* the ready set by dropping real edges. Since `malformed-entry`
is structural, the ready set is withheld for the whole document anyway, so "unavailable" is a rendering
statement, not a new class. (`ptp-backlog`'s writer-eligibility rule lets a writer proceed past a
non-`id` `malformed-entry`; a writer that rewrites that block would destroy the user's text, so the
handling of it is flagged as a named seam for `0041_05` rather than silently inherited.)

**One genuinely new contract detail:** the problem-emission sort key falls back to "ascending entry
**index**" when an id is unusable. A board has no array index. The replacement is the **board item's
node id**, ordered ascending by Unicode code point of its canonical JSON serialization — stable, opaque,
and total, so the problem list stays a function of the fetched board state.

## Decision 8 — what the read returns, and where board handles live

`0041_05` will need the board item's node id to write. Putting it on the entry object would make the
"backend-agnostic entry model" a lie — the file backend has no such field, and unknown-key preservation
would then have to reason about a field ptp itself injected.

So the read returns **two things**: the backend-agnostic document `{ version, epics }`, byte-identically
shaped to what the file backend produces, **plus a handle table** keyed by `BK-NNNN` →
`{ itemId, contentType, isArchived }`. The entry model stays clean; the transport detail stays outside
it; `0041_05` gets what it needs.

The document's `epics` is **sorted ascending numeric id**, not board order. Column position, board
order, and any `Iteration`/`Priority` field are **ignored entirely** — the canonical order and the
ready set must be identical across backends, or `/ptp:backlog` starts meaning two different things.

## Decision 9 — unknown-field preservation on a board

Two distinct scopes, both required:

1. **Unknown keys inside the metadata block** — top level of the block *and* inside a `changeEpics`
   element — are retained with name and complete nested value, exactly as `ptp-backlog` requires at
   every recognized object scope. The read keeps them in the in-memory document so `0041_05` can
   re-emit them; the block's canonical serialization (recognized keys in the entry model's canonical
   order restricted to the block-carried subset, then unknown keys ascending lexicographically by key
   name, two-space indent, LF) is **defined here as part of the mapping** and **performed** by
   `0041_05`.
2. **Board custom fields the mapping does not recognize** (`Priority`, `Iteration`, `Assignees`, a
   team's own field) are **preserved by construction**: never read into the entry model, never written,
   never removed. The write path updates only the carriers it owns.

## Decision 10 — the consumer wiring, and the writers' refusal

Exactly one consumer: **`/ptp:backlog`**. Its contract changes only where the store is not a file:

- The header names the **board** (owner, project number, title, URL) instead of a file path, and
  renders the version per Decision 4.
- A new **scope note**: unmanaged items (count and titles), board-archived entries, and — when the
  resolved namespace cannot return archived items — an explicit statement that entries and id
  allocation reflect non-archived items only. That last one is a *transport capability limit*, honestly
  reported, not a document defect, so it gets no problem code; `0041_05` must treat it as
  writer-ineligible, because allocating over a partial id space is the collision in Decision 6.1.
- Everything else is **unchanged and must be**: the six sections and the shorter fatal rendering, the
  attention section with its three-way `attribution` distinction, the ready-set suppression rule, the
  conditional stale-`in-progress` wording, the empty state, no branch guard, no `ptp-run-at-model`, no
  argument, no reconciliation affordance.
- Two hard rules gain board-shaped teeth: the view **creates nothing** — no project, no missing custom
  field, no item; a missing required field is *reported*, never created — and it now performs a
  **network call**, so a failed read is `unparseable-file` and never an empty backlog.

Every writer — `/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, `/ptp:backlog-continue` —
**refuses with a stated reason naming the write path as not yet shipped**, and above all **never
silently falls back to `openspec/backlog.json`**. A fallback would split one backlog across two stores,
which is unrecoverable in the way this epic's whole contract exists to prevent.

## Assumptions

Every one of these is a resolved ambiguity, not a deferred question. Siblings `0041_01`–`0041_03` were
being written concurrently and could not be read, so their surfaces are assumed by name.

1. **`0041_01`** introduces a `backlog.system` config parameter resolving to `file` (default) or
   `github-projects`, plus the board coordinates (owner/organization and project number). This slice
   references "the resolved backlog system and board coordinates" abstractly; the **exact key names are
   `0041_01`'s to define**, and a rename is a mechanical find/replace at apply time, not a direction
   change.
2. **`0041_02`** owns the store-operations interface (a `read` returning a document plus problems, a
   `write`, id allocation, and the ready-set computation) over the unchanged thirteen-field entry
   model. This slice implements only its **read** half.
3. **`0041_03`** ships a skill — assumed `ptp-backlog-projects` — owning tool-namespace resolution and
   the preflight, and this slice **grows that same skill** with its *Field mapping* and *Read path*
   sections, exactly as `0036_02`–`0036_04` grew `ptp-backlog`. If `0041_03` named it differently, the
   sections land in whatever skill it created. If it has not landed at apply time, the file is created
   holding only this slice's sections plus a pointer noting `0041_03` owns transport.
4. **Projects v2 custom-field types available are TEXT, NUMBER, DATE, SINGLE_SELECT, ITERATION**, and a
   TEXT field's value is short enough that list/map-shaped data cannot safely live in one — the premise
   behind Decision 1. The item **body** is the large, hand-editable carrier.
5. **A project exposes a `shortDescription` and a `readme`**, both human-editable, either of which may
   carry the version marker line.
6. **Board items may be draft issues, issues, or pull requests**, and all three expose a title and a
   body. The mapping treats them uniformly; membership is decided by `Backlog ID` alone.
7. **Archived items are retrievable** through the resolved namespace. Where they are not, the read
   still proceeds (a view that refuses is useless) and says so in the scope note, and the store is
   writer-ineligible for allocation. Making it fatal was considered and rejected as over-strict for a
   read-only view.
8. **The read is not transactional.** A board can change between two reads, so the purity guarantee is
   over the **produced document**, not over time — a narrower claim than the file backend's
   "for any given saved file", and stated as such rather than overclaimed.
9. **Field names are matched case-insensitively with surrounding whitespace trimmed** (`Backlog ID`,
   `backlog id`), because a board's field names are human-typed. Nothing else about them is inferred —
   a differently-named field is a missing field.
10. **No automated test harness exists for ptp's prose contracts.** Verification is `openspec validate
    --strict` plus a documented manual trace, matching how `0036_01`–`0036_04` and `0038_01` verified
    theirs.

## Non-goals

- **No write of any kind** to a board — no item creation, no field update, no board or field creation,
  not even to materialize a missing required field or the version marker. That is `0041_05`.
- **No runner wiring.** `/ptp:backlog-run` and `/ptp:backlog-continue` refuse; the ready set is
  computed and displayed, never consumed. That is `0041_06`.
- **No change to the entry model, the nine codes, the ready-set rule, or the transition table.** This
  slice maps them onto a board; it does not amend them.
- **No new config parameter and no new selector grammar.** `backlog.system` is `0041_01`'s;
  `ptp-change-selector` is untouched.
- **No transport work** — namespace resolution, preflight, retry, and rate-limit handling are
  `0041_03`'s.
- **No migration tool** between the two stores.

## Risks

1. **A human drags a card onto the board.** Handled by design: it becomes an unmanaged item, reported
   and harmless — *not* a `malformed-entry` that would block every writer. This is the single most
   likely real-world event and the reason Decision 2's membership rule exists.
2. **Duplicated `Backlog ID` from a copied card.** `duplicate-id`, structural, and writer-ineligible —
   the same answer a file gives, and far more reachable on a board. The view names it.
3. **A partial fetch read as a smaller backlog.** Fatal by construction (Decision 7), because the
   alternative is silent id collision.
4. **`updatedAt` churn from UI edits.** Real and unavoidable; stated as a delegated rule rather than
   pretended away.
5. **Assumed sibling surfaces drift.** Mitigated by referencing them abstractly and by the rename
   fallbacks in Assumptions 1 and 3.
6. **The installed MCP namespaces currently expose no Projects tool at all**, so on this machine every
   read would legitimately terminate at `unparseable-file` via `0041_03`'s preflight. That is the
   contract working, and it is why the honest-failure rule is a requirement rather than a nicety.

## Success criteria

- The thirteen-field mapping table is complete and unambiguous: every field names exactly one carrier.
- All nine problem codes have a stated board-shaped condition or an explicit "backend-invariant" note,
  and **no tenth code exists**.
- The three Projects-only defects each land in a named code with a stated class.
- `/ptp:backlog` renders a Projects-backed board through the six unchanged sections, and a failed read
  renders as a fatal problem — never as an empty backlog.
- Every writer refuses with a reason and none falls back to the file.
- `npx -y openspec validate 0041_04_github-projects-read-path --strict` passes.
