# 0045_01_node-id-entry-identity

## Why

The epic backlog mints its own `BK-NNNN` identifier into a hand-created `Backlog ID` custom field, even
though the store already hands every item a unique, total, unforgeable identifier — its GraphQL node id,
which the read path already fetches and already uses as the last tie-break in every ordering rule.
Maintaining the second identifier costs a mandatory setup step that fails fatally, an allocation
algorithm with a complete-fetch precondition and an admitted id-reuse defect, two problem codes that
exist only to police it, the only two structural conditions that can make the whole store
writer-ineligible, and an entire stage of the write sequence.

## What Changes

- **BREAKING** The entry `id` becomes the board item's **GraphQL node id** — an opaque string with no
  `BK-NNNN` format. The `Backlog ID` TEXT custom field is no longer read, written, or required.
- **BREAKING** *Membership* is deleted: **every board item is an entry.** The "unmanaged item" concept,
  the trimming rule, and the whitespace-lockout carve-out all go.
- **BREAKING** *Id allocation* is deleted entirely — no `max + 1`, no zero-padding, no complete-fetch
  precondition for allocation, no reuse-after-hand-deletion limitation.
- **BREAKING** The canonical `epics` order, the ready-set order, and the problem sort key move from
  ascending numeric `BK-NNNN` to **board `createdAt` ascending**, with entries carrying an unusable stamp
  ordering last and the node id as the final tie-break.
- **BREAKING** `/ptp:backlog-edit` targets an entry by its **node id**, taken as the first
  whitespace-delimited positional token; `/ptp:backlog` renders that node id as a copyable column.
- The carrier table holds ten fields over **five** carriers; `Status` is the **only** required custom
  field and the floor drops from two to one.
- The problem vocabulary shrinks from **five codes to four**: `duplicate-id` is deleted and
  `malformed-entry` loses its `id` case, both being unreachable by construction.
- *Writer eligibility* collapses to **"refuses past any fatal problem"** — no structural condition
  replaces the two that became unreachable.
- `ptp-backlog-write`'s **W2 identity stage is deleted**; the sequence becomes W1 existence, W2 payload,
  W3 commit, and the three-way orphan repair and the id-less-card section collapse with it.
- Degraded scope now withholds **only the ready set**, so `/ptp:backlog-add` proceeds under it and only
  `/ptp:backlog-run` refuses; `ptp-github-projects-mcp`'s `archiveReachable` rationale is re-grounded on
  the ready set's head rather than on id collision.
- The out-of-enum `status` repair widens to cover an **unset** `Status`, so a hand-added card stays
  repairable through ptp.

## Context

The backlog store is one GitHub Projects v2 board per repository, and its whole contract lives in two
pure-prose skills: `skills/ptp-backlog/SKILL.md` (the store, the ten-field entry model, the mapping onto
six board carriers, the version gate, the read protocol, id allocation, the five-code validator with its
fatal/structural split and its narrower *Writer eligibility* rule, the ready set, the transition table,
and the recovery machinery) and `skills/ptp-backlog-write/SKILL.md` (the four-stage ordered write
sequence, the status-commit invariant, the two re-read rules, the journal, fail-stop, the
ambiguous-create scan, and the orphan repair). Five commands front them — `commands/backlog.md`,
`commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog-run.md`,
`commands/backlog-continue.md` — and `README.md` documents the one-time board setup.

The gap is that ptp manufactures an identifier the store already provides. Because that identifier is
ptp's own, ptp must also allocate it (`max + 1` over a pagination-complete fetch), validate it
(`duplicate-id`, `malformed-entry` on `id`), decide which items carry one (*Membership*, with a
whitespace carve-out added specifically to stop a typed space locking every writer out), order by it,
write it (`ptp-backlog-write`'s W2), and repair it when the write fails (the three-way orphan split, the
id-less-card section). `skills/ptp-github-projects-mcp/SKILL.md` even carries a whole capability fact,
`archiveReachable`, whose stated reason for existing is that a partial id space makes `max + 1` collide.

Replacing the identifier with the item's node id removes each of those obligations at its source rather
than simplifying them one at a time. What it does **not** remove is the need to re-answer two questions
the old identifier silently answered — what orders the entries now, and how a human names one — both of
which are resolved in `## Design` and recorded as assumptions in `design.md`.

**Slice note.** Part of splitting *"Remove the requirement for a Backlog ID custom field on the
ptp-backlog GitHub Projects board contract, and make the Status option-name table configurable per
board"* into slices `0045_01_node-id-entry-identity`, `0045_02_configurable-status-options`. This slice
has no dependencies; `0045_02` depends on this slice.

## Goals

- A board is usable as a backlog store with **one** pre-existing custom field, `Status`, and no other
  setup.
- Every board item reads as an entry, identified by its node id, with no membership test performed.
- `/ptp:backlog` renders entries in `createdAt`-ascending order and prints each entry's node id as a
  copyable value; the ready set is the `pending` entries in that same order.
- `/ptp:backlog-edit <node-id> "<what to change>"` resolves the target by exact node-id match and
  refuses — listing every entry's node id and title — when the first token matches no entry.
- `/ptp:backlog-add` creates an entry in **two** dispatches (create, then the `status` commit) and
  allocates nothing, and proceeds under degraded scope.
- A hand-added card with no `Status` produces a named structural problem that `/ptp:backlog-edit` can
  repair.
- No shipped surface names `Backlog ID`, `BK-NNNN`, or id allocation except as history.

## Non-goals

- **No migration.** Existing `Backlog ID` values simply stop being read; ptp never deletes the field,
  which becomes an ordinary unrecognized custom field the contract already preserves by construction.
- **No change to `0045_02`'s subject** — the `Status` option-name table stays exactly as it is; making
  it configurable is the sibling slice's work.
- **No change to the transition table's rows, its three guards, or the recovery/reconciliation
  machinery**, beyond widening the out-of-enum `status` repair to cover an unset `Status`.
- **No change to `ptp-change-selector`.** Node ids stay outside the `epic:` / `story:` grammar exactly
  as `BK-NNNN` did.
- No new config key, no new per-invocation token, no new problem code, no delete operation.

## Alternatives considered

**Keep `BK-NNNN` but derive it from the node id** (a hash or a prefixed encoding). Rejected: it keeps
the custom field, keeps the identity write, keeps the malformed case, and keeps allocation-shaped
machinery, in exchange for a familiar-looking string. Blast radius identical, machinery removed: none.

**Make `Backlog ID` optional, falling back to the node id when absent.** Rejected, and it is the
tempting one because it reads as a gentle migration. Two identity models in one store is worse than
either: every downstream rule — order, dedup, targeting, the handle table, writer eligibility — needs a
two-branch form, and `duplicate-id` plus `malformed-entry`-on-`id` survive on the branch that still
exists. It is the highest-effort, highest-risk option and it removes nothing.

**For the ordering key, node id lexicographic order** instead of `createdAt`. Rejected on consequences,
not on taste: it is trivially total and needs no fallback rule, but GitHub node ids are opaque and not
documented as monotonic, so the run order becomes an accident of id encoding. `/ptp:backlog-run` consumes
the **head** of the ready set, and the old ascending-numeric-id order was valued for being
first-in-first-out (allocation being `max + 1` made id order *be* creation order), never for being
numeric. `createdAt` preserves that semantic exactly; the costs are a fallback rule for an unusable
stamp and an amendment to *Timestamps*, both of which the design pays explicitly.

**For targeting, a positional ordinal** (`/ptp:backlog-edit 3 "…"`). Rejected as unsafe: an ordinal is a
property of a rendering, so a card added between the view and the edit silently retargets the write to a
different epic. A write command may not have a target that moves. Title matching and unique-prefix
matching were also rejected — the first is fuzzy over an editable, non-unique field, and the second buys
keystrokes at the cost of a new matching rule and a new ambiguity refusal.

## Design

**Identity.** The entry `id` is the board item's node id, an opaque string. It is supplied by the
transport on every item, so it is required-on-read and satisfied by construction: the read cannot
produce an entry without one. It has **no writable carrier**, so it joins `createdAt` and `updatedAt` in
`ptp-backlog-write`'s never-written bucket, and the four-bucket partition still sums to ten fields.

**Carriers.** `skills/ptp-backlog/SKILL.md`'s carrier table keeps ten rows over **five** carriers — the
`Status` SINGLE_SELECT, the item's title, the item's body (prose plus the sentinel block), and the two
board stamps. `id` is the item's own identity, the thing the other nine hang on, rather than a slot the
item carries; the table says so in place. `Status` is the only required custom field, so the floor drops
from two to one and a board carrying only `Status` is fully usable.

**Ordering.** The canonical `epics` order, the ready-set order, and the problem sort key all become:
**`createdAt` ascending; an entry whose `createdAt` is unusable (absent, or a `malformed-entry`) orders
after every entry with a usable one; the node id ascending by Unicode code point of its canonical JSON
serialization is the final tie-break in every case.** That last component is what makes the key total,
for the same reason it made the old one total. The problem sort key's separate fourth node-id component
is **deleted** — it existed only to separate two entries sharing one id, which is now impossible — and
its first component becomes the entry's position in this canonical order. Board-level problems still
carry no entry and still sort ahead of entry-scoped problems within a code.

**Validation.** Four codes: `unparseable-file`, `unsupported-version`, `malformed-file` (all fatal) and
`malformed-entry` (structural). `duplicate-id` is deleted; `malformed-entry` loses its `id` case. The
fatal/structural split is retained despite *structural* having one member, because it still does work:
fatal computes nothing, structural still renders every entry while withholding the ready set.

**Writer eligibility** collapses to *refuses past any fatal problem*, and no structural condition
replaces the two that vanished. The rejected candidate is named in place: a `malformed-entry` on
`createdAt` does **not** refuse writes, because `createdAt` is board-maintained with no setter, so a
store made ineligible by a bad stamp would be unrepairable through ptp forever — the exact lockout the
rule exists to prevent. Every structural defect is therefore writer-eligible, and the singular phrase
*the writer-eligible structural defect* is replaced accordingly.

**The write sequence** (`skills/ptp-backlog-write/SKILL.md`) loses its identity stage and becomes three
stages — **W1 existence, W2 payload, W3 commit** — with the rename stated explicitly so the new W2 is
never read as the old one. W3's "excluding the `id` already written at W2" clause deletes, the
`Backlog ID` row leaves the carrier table, and the journal's third `entry` form (an unbound intended
backlog id) deletes, since a created item's node id is captured at W1 or recovered from the board scan.
The orphan repair's three-way split on the identity row's outcome collapses to one shape: W1 landed and
`Status` is unset, repaired by setting `Status` to `pending` on the board. The *id-less card is
unmanaged, not a lockout* section deletes outright — there are no id-less cards.

**Degraded scope** withholds only the ready set. By `ptp-backlog-write`'s own derivation rule — *a
writer refuses iff it consumes something withheld* — `/ptp:backlog-add` now **proceeds** and only
`/ptp:backlog-run` refuses. `skills/ptp-github-projects-mcp/SKILL.md`'s *Why the field exists* and its
fail-closed asymmetry are re-grounded: wrong toward not-reachable costs a withheld ready set, repaired
by one correction; wrong toward reachable costs the runner **taking the wrong epic**, discovered late.

**Targeting.** `commands/backlog-edit.md`'s grammar becomes: the **first whitespace-delimited token is
the target**, matched against the read set by exact node id. The positional-`BK-NNNN` counting rule —
which existed only because the old id had a shape that could appear mid-sentence — deletes.
`commands/backlog.md`'s entries table renders the node id verbatim in its own copyable column, and the
scope note loses its unmanaged-items and next-id bullets. The accepted cost is stated: an invocation
whose first token is ordinary prose refuses, listing every entry's node id and title.

**The one regression, bounded.** With *Membership* gone, a human's stray card is an entry, and with no
`Status` it is a `malformed-entry` on `status` — structural — which withholds the ready set for the whole
backlog. It is named by the view, and it is repairable through ptp because every structural defect is now
writer-eligible **and** because the out-of-enum `status` repair widens to *unset or out of enum*. Without
that widening the stray card would be unrepairable, turning an accepted cost into a lockout; the widening
is therefore a required part of this slice.

## Risks & edge cases

- **A stray card withholds the whole ready set.** Handled above; documented in `README.md` as *the board
  is ptp's backlog — do not park unrelated cards on it*.
- **A created item is an entry the instant W1 lands.** The old bound on `ptp-backlog-write`'s premise 1
  — *an item is not an entry until its `Backlog ID` is written at W2, so it is outside `epics`,
  allocation and the ready set for the whole of W1* — **evaporates**. The premise must be restated as
  load-bearing without that bound: a board whose automation stamps `Status` on add is reported, never
  worked around. The residual window between W1 and the commit, during which the new item has no
  `Status` and therefore withholds the ready set, is one round trip and is bounded by the existing
  no-concurrent-writer attestation.
- **An unusable `createdAt`.** Falls to the stated fallback (orders last, node-id tie-break), raises
  `malformed-entry` on `createdAt` as it already does, withholds the ready set as any structural problem
  does, and — deliberately — does **not** refuse writes.
- **Order changes on an existing board.** For any board ptp itself populated, `createdAt` order and mint
  order are the same order, so nothing observable moves. For a board with hand-added cards it can
  differ; recorded as a deliberate behavior change.
- **`updatedAt` churn.** Still read by nothing computed. The order reads `createdAt` alone, the one
  stamp the board never mutates after creation, so *Timestamps*' safety argument survives in amended
  form rather than being dropped.
- **Node ids in reports are long.** Accepted; they are exact and copyable, and no shorter stable handle
  exists.

## Impact

- **Spec capabilities:** `openspec/specs/backlog/spec.md`,
  `openspec/specs/backlog-github-projects/spec.md`, `openspec/specs/backlog-run/spec.md`,
  `openspec/specs/github-projects-mcp/spec.md`. Deltas for all **four** ship under `specs/` in this
  change folder. `openspec/specs/backlog-continue/spec.md` takes **no** delta: its one identifier
  reference already reads *"no change id, backlog id, or other selector"*, which stays true of a node
  id, so only the shipped `backlog-continue` skill and command wording change (Task 12).
- **Shipped surfaces:** `skills/ptp-backlog/SKILL.md`, `skills/ptp-backlog-write/SKILL.md`,
  `skills/ptp-github-projects-mcp/SKILL.md`, `skills/ptp-backlog-run/SKILL.md`,
  `skills/ptp-backlog-continue/SKILL.md`, `commands/backlog.md`, `commands/backlog-add.md`,
  `commands/backlog-edit.md`, `commands/backlog-run.md`, `commands/backlog-continue.md`, `README.md`.
- **Backwards compatibility:** breaking, and intentionally so. ptp is pre-production; the board is a
  live store the user owns. No migration ships: existing `Backlog ID` values stop being read, the field
  is never deleted by ptp, and the README says it may be removed by hand.
- **Telemetry:** none. No write point, record shape, or span attribute changes.
- **Docs:** `README.md`'s one-time board setup table drops to one row and gains the do-not-park-cards
  note; the command-list line for `/ptp:backlog-edit` changes its argument hint.
- **Downstream:** `0045_02_configurable-status-options` depends on this slice and is planned separately.

## Success criteria

- `npx -y openspec validate 0045_01_node-id-entry-identity --strict` passes.
- `rg -i "backlog id|BK-NNNN|BK-0" skills/ commands/ README.md` returns only these permitted matches:
  `skills/ptp-backlog/SKILL.md`'s *What `0036_01` did not ship* section, **every** row of README's
  version-history table, and the **two** deliberate leftover-field sentences (in `ptp-backlog`'s carrier
  section and under README's board-setup table) that name `Backlog ID` literally so a user can recognize
  the field on their own board. Nothing else.
- `skills/ptp-backlog/SKILL.md` has no *Membership* section and no *Id allocation* section; its carrier
  table names five carriers and one required custom field; its problem-code table has four rows; its
  *Writer eligibility* rule names fatal problems only.
- `skills/ptp-backlog-write/SKILL.md` has three write stages, no identity stage, no id-less-card section,
  and one orphan repair shape; `id` appears in its never-written bucket.
- `commands/backlog-edit.md`'s `argument-hint` names a node id and its grammar takes the first token as
  the target.
- `README.md`'s board-setup table has exactly one row (`Status`).
- `skills/ptp-github-projects-mcp/SKILL.md`'s `archiveReachable` justification names the ready set's
  head and names no id collision.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0045_01_node-id-entry-identity\brainstorm.md` — the brainstorm
  this proposal is transcribed from, including the ordering-key and targeting option tables.
- `E:\git\AlmogMaayan\ptp\skills\ptp-backlog\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-write\SKILL.md` — the contracts being rewritten.
