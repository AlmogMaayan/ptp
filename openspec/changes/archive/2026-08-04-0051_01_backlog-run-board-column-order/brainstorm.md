# Brainstorm — 0051_01_backlog-run-board-column-order

*Superpowers brainstorm, run in **autonomous mode**: no clarifying question was asked, and every point
that would have been a question is recorded under **Assumptions** at the end. Options and tradeoffs only —
the authoritative artifacts are `proposal.md`, `design.md`, `tasks.md` and `specs/`.*

## Context

### The request

> "the ptp:backlog-run should run the issues from github ready column by the order in the columns, top
> first, AND not by createdAt or any other date related. they issues are ordered by the order of
> excution."

The user arranges the **Ready** column of the GitHub Projects board by dragging cards into the order they
want the epics executed. `/ptp:backlog-run` ignores that arrangement today and runs the oldest card first.

### What the code actually does today

`/ptp:backlog-run` **does not sort anything**. `skills/ptp-backlog-run/SKILL.md` §*The ready set —
referenced, never defined here* is explicit that it "carries **no satisfaction table, no ordering rule,
and no determinism claim of its own**", and `openspec/specs/backlog-run/spec.md` requires that the runner
"SHALL add no ordering semantics on top of that definition" and shall never name an ordering key.

The order is therefore entirely `ptp-backlog`'s, and it is stated in **four** coordinated places:

1. `skills/ptp-backlog/SKILL.md` §*Top level* — the `epics` array is "Ordered by the canonical key below —
   never board order, never column order, never any view's position", the key being "`createdAt`
   ascending; an entry whose `createdAt` is unusable … orders after every entry with a usable one; the
   node id ascending … the final tie-break".
2. The same file §*Ready set* → *Order* — the ready set is the `ready` entries "in the **canonical
   order**", restated key and all.
3. The same file §*Timestamps* — "the canonical `epics` order, the ready-set order, and the problem sort
   key all read **`createdAt`**", with the churn argument (a card touched in the UI moves only
   `updatedAt`, so nothing computed changes) and the three consequences of a `malformed-entry` on
   `createdAt`.
4. `openspec/specs/backlog/spec.md` §*Entries are ordered by the board's creation stamp with a total
   tie-break*, which does not merely omit board order — it **forbids** it: "The order SHALL be
   board-`createdAt` order and SHALL NOT be board order, column order, or any view's position."

So this is not a missing feature. It is a deliberate, argued rule, and the request asks to **reverse its
central clause**. That is what makes this a contract change rather than a patch.

### Why the rule was written that way, and why the ground has moved

The original ground (recorded in the 0.2.25 release note and in §*Timestamps*) was **churn**: `createdAt`
is the one board stamp GitHub never mutates after creation, so a human touching a card cannot silently
change what ptp computes. Board position was rejected as "an accident" of the UI.

The request inverts the premise. The user *wants* touching a card to change what ptp computes — that is
precisely what dragging a card up the Ready column means. Under the request, position is not noise to be
excluded; it is the **input signal**. The churn argument does not become wrong, it becomes irrelevant:
what it protected against is now the intended interface.

### What the GitHub API actually exposes — verified, not assumed

Introspected live against `api.github.com` during this brainstorm (`gh` 2.89.0, 2026-08-04):

- `ProjectV2.items` accepts `orderBy: ProjectV2ItemOrder`, and `ProjectV2ItemOrderField` has **exactly one
  value: `POSITION`** (direction `ASC`/`DESC`).
- `ProjectV2Item`'s field set is `content, createdAt, creator, databaseId, fieldValueByName, fieldValues,
  fullDatabaseId, id, isArchived, project, type, updatedAt` — there is **no position, rank, or index
  field**.

Two consequences fall straight out and constrain every option below:

- **Position is expressible only as connection order.** A per-entry rank must be derived from the
  **arrival order of one traversal**; it can never be read off an item.
- **The API's position is the *project's* item position, not a *view's*.** A board view that applies its
  own sort or grouping is not exposed by the public API at all. So the honest contract is: ptp orders by
  the project's `POSITION`, which **is** the column's visible top-to-bottom order for a view that carries
  no view-level sort of its own — the normal case, and the case the request describes.

## Goals

- `/ptp:backlog-run` takes ready epics **top-of-the-Ready-column first**, so dragging a card up the column
  changes what runs next.
- **No date is consulted for ordering**, anywhere — `createdAt` stops being an ordering input entirely,
  rather than being demoted to a tie-break.
- The order stays **total and deterministic over the produced document**, exactly as today.
- The change lands in the **one** place that owns ordering (`ptp-backlog`), leaving the runner's
  "references, never defines" posture untouched.
- The contract states honestly what the API can and cannot see, rather than promising view fidelity it
  cannot deliver.

## Non-goals

- ptp **writing** position. No `updateProjectV2ItemPosition`, no reordering, no "sort my board for me".
- Any per-entry `priority` field, ptp-owned rank carrier, or new custom field on the board.
- Changing **membership** of the ready set (still exactly `status == ready`), the status enum, the
  transition table, or any writer.
- Honoring a **view-level** sort or a saved view's grouping — not exposed by the API.
- Removing `createdAt` from the entry model or from what `/ptp:backlog` displays.

## Options considered

### A — Sort the ready set by position inside `ptp-backlog-run` only

Leave the canonical order alone; have the runner re-sort what it is handed.

**Rejected.** It directly violates two shipped requirements (`backlog-run`: "SHALL add no ordering
semantics on top of that definition", "SHALL NOT name … an ordering key"), and it splits ordering across
two owners, which is the enumeration drift this repository forbids. It also produces a board where
`/ptp:backlog` shows one order and the runner executes another — the exact confusion the user is
complaining about, mirrored.

### B — Add a `position` field to the entry model, mapped to a board carrier

**Rejected.** There is no carrier: `ProjectV2Item` exposes no position field to read and the board offers
no custom-field slot ptp may create (ptp creates nothing). Faking one with a ptp-owned numeric custom
field would give the board two disagreeing orders and would make dragging a card *not* change the order —
the failure this change exists to fix. It would also widen the ten-field entry model and every count,
carrier table and field-mapping enumeration that cites it.

### C — Keep `createdAt` as the key and let the user re-create cards to reorder

**Rejected as a non-answer.** It is the status quo with a manual workaround, it destroys `changeEpics`
history on every reorder, and it is exactly what the user is asking to stop doing.

### D — Order by position, ranked from the porcelain `gh project item-list` row order

The read protocol already calls `gh project item-list` for non-archived items, and its rows arrive in some
order.

**Rejected.** The porcelain documents no ordering guarantee, so relying on its row order is relying on an
undocumented artifact — the same class of inference the contract already forbids for status option
position and color. Worse, the porcelain returns **non-archived items only**, so it cannot rank the
archived tier at all, and the contract's canonical order covers **every** entry.

### E — Order by position, ranked from the raw roster traversal, `createdAt` retired as an ordering input ← **chosen**

The read protocol's step 2b already issues a raw `all` alias — `items(archivedStates: [ARCHIVED,
NOT_ARCHIVED])` selecting `id · isArchived · createdAt · updatedAt` for **every** item — as the roster and
stamp source. Give that connection an **explicit** `orderBy: {field: POSITION, direction: ASC}`, and let
the **accumulated arrival order of its cursor traversal** be each item's board rank.

Why this is the right seam:

- It is the **one** connection that already covers every item in a single ordered traversal, so the rank is
  total and consistent across the archived and non-archived tiers.
- It costs **no new call, no new page round, and no new selection** — one argument on a query that is
  already issued.
- Being explicit rather than default-dependent matches the contract's existing *explicit limits* doctrine:
  the read never relies on a transport default it did not state.
- The rank never enters the entry model. It materializes as **the `epics` array order the read returns**,
  which is exactly how the pre-board file contract expressed order ("a file's array position made [it]
  free"). No field count, carrier table, or write path moves.
- The degenerate cases already have homes: an entry assembled from a content row with **no roster row** has
  **no rank** and orders last (structurally the same slot `createdAt`-unusable entries occupied), and the
  **node id** stays the final tie-break, so the key stays total.

**Tradeoffs accepted.** (i) A view-level sort is invisible to ptp — stated in the contract rather than
papered over. (ii) A human dragging a card now **does** change what ptp computes; that is the feature, and
the old churn argument is retired in place rather than left standing and contradicted. (iii) `createdAt`
joins `updatedAt` as read-by-nothing-computed, which *shrinks* the blast radius of a malformed stamp.

## Design sketch (elaborated in `design.md`)

- **Canonical key** becomes: the board's item **position**, ascending, as one ordered roster traversal
  returned it; an entry with no rank orders after every ranked entry; node id ascending is the final
  tie-break in every case.
- **Ready set** = the `ready` entries in that canonical order. Membership predicate untouched.
- **`createdAt`** becomes display-only, alongside `updatedAt`. A `malformed-entry` on it keeps its code and
  its structural class (so the ready set is still withheld, and the store is still writer-eligible) but
  loses its ordering consequence: three consequences become two.
- **The join's fail-closed argument survives, re-grounded**: a card raced mid-read yields a content row
  with no roster row, hence no rank, so it orders **last** and still can never reach the head of the ready
  set.
- **Degraded scope is unchanged** — an unreachable archived tier still withholds the ready set, and under
  position order the ground is if anything sharper, archived items being interleaved in position order
  rather than segregated.
- **Docs**: `/ptp:backlog`'s entries table renders in the same canonical order (so the view and the runner
  agree), and the README's one-time board setup gains the one sentence a user needs — arrange the Ready
  column top-to-bottom in the order you want epics run, and ptp still reorders nothing.

## Risks

- **A stale citation is a silent contradiction.** The `createdAt` key is cited in the skill's frontmatter
  description, its top-level schema comment, its Timestamps section, its join paragraph, its Order section,
  the `/ptp:backlog` command file, and three capability specs. Missing one leaves the contract asserting
  two different ordering keys, and the next reader resolves it whichever way they read first.
- **`POSITION` versus visible column order is documented behavior, not a proof.** The schema was verified;
  the drag-to-position mapping was **not** empirically confirmed in this session (the configured board,
  `AlmogMaayan/1`, is not visible to the currently active `gh` account). A one-off manual check belongs in
  the task list.
- **Uncommitted in-progress work on the same files.** The working tree carries an unrelated, unplanned
  legacy-`openspec/backlog.json` removal touching `README.md`, `commands/backlog*.md`,
  `skills/ptp-backlog/SKILL.md`, `skills/ptp-branch-guard/SKILL.md`, `skills/ptp-github-projects-gh/SKILL.md`.
  Every edit must anchor on sentences rather than line numbers, and must neither ratify nor revert that work.

## Assumptions (autonomous mode — none of these were asked)

1. **"Order in the column, top first" means the project's `POSITION` ascending.** With no view-level sort
   applied — the default for a board view — that is the visible top-to-bottom order of the Ready column.
2. **The whole canonical order moves, not just the ready set.** Keeping the entries table on `createdAt`
   while the runner used position would show the user one order and run another. One key, as today.
3. **`createdAt` stays in the entry model and stays displayed.** The request removes it from *ordering*,
   not from the board or the view.
4. **No board writes are added.** "Ordered by the order of execution" describes an input the human
   controls; ptp reads it and never writes it.
5. **The version bump and README version-history row are deploy-time concerns**, not tasks of this change —
   matching every recent slice in `openspec/changes/archive/`.
