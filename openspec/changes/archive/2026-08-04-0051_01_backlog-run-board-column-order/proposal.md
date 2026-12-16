# 0051_01_backlog-run-board-column-order

## Why

`/ptp:backlog-run` takes ready epics **oldest card first**. The user arranges the board's **Ready** column
by dragging cards into the order they want the work executed, and ptp ignores that arrangement entirely.

This is not an oversight to patch. `ptp-backlog` owns the order and states it as
**`createdAt` ascending**, and `openspec/specs/backlog/spec.md` does not merely omit board position — it
**forbids** it: *"The order SHALL be board-`createdAt` order and SHALL NOT be board order, column order, or
any view's position."* The runner adds nothing on top: `skills/ptp-backlog-run/SKILL.md` carries
*"no ordering rule … of its own"*, and its capability spec forbids it naming an ordering key at all. So the
whole change lands in `ptp-backlog` and its transport, and it lands as a **reversal of an argued rule**.

The rule's original ground was **churn** — `createdAt` is the one stamp the board never mutates after
creation, so a human touching a card could not change what ptp computed. The request inverts that premise:
touching a card is exactly how the user wants to change what ptp computes. The churn argument is not
refuted, it is made **irrelevant**, and this change retires it in place rather than leaving it standing
against the behavior.

Verified live against the GitHub GraphQL schema during planning (`gh` 2.89.0, 2026-08-04), two facts fix
the shape of the fix: `ProjectV2.items` accepts `orderBy: {field: POSITION, direction: ASC}` —
`ProjectV2ItemOrderField` has exactly one value — and `ProjectV2Item` exposes **no** position field. Board
position is therefore readable **only as connection order**, which means the rank must come from the
arrival order of one ordered traversal, and the read protocol already issues exactly one traversal that
covers every item.

## What Changes

- **The canonical order's key changes from the creation stamp to the board's item position.** It becomes:
  the item's **position, ascending**, as one ordered roster traversal returned it; an entry with **no
  rank** orders after every ranked entry; the **node id** ascending stays the final tie-break in every
  case, which keeps the key total. The `epics` array the read returns **is** that order, so nothing new is
  materialized on an entry.
- **The ready set is unchanged in membership and re-keyed in order.** It remains exactly the entries whose
  `status` is `ready` — one equality, no second disjunct, no promotion, no topological pass — now taken in
  the new canonical order, which is the Ready column top-first.
- **`skills/ptp-backlog/SKILL.md`'s read protocol pins the order explicitly.** Step 2b's raw `all` alias —
  already issued, already covering archived and non-archived items in one traversal — gains
  `orderBy: {field: POSITION, direction: ASC}`, and its **accumulated arrival order across page rounds**
  defines each item's board rank. No new call, no new page round, no new selection.
- **`createdAt` stops being read by anything computed** and joins `updatedAt` as display-only. Its
  `malformed-entry` code, its structural class, and its writer-eligibility consequence are untouched; only
  its **ordering** consequence goes, so the three stated consequences become two.
- **The join's fail-closed argument is re-grounded, not weakened.** A card raced mid-read produces a
  content row with no roster row, therefore **no rank**, therefore orders last — it still can never reach
  the head of the ready set, which is the position the machinery exists to protect.
- **The contract states the bound honestly.** The API exposes the **project's** item position; a board
  **view's** own sort or grouping is not exposed at all. Where the view carries no sort of its own — the
  normal case — the project's position order **is** the column's visible top-to-bottom order.
- **ptp still writes no position.** No `updateProjectV2ItemPosition`, no reorder, on any path.
- **`/ptp:backlog` renders the entries table in the same canonical order**, so the view and the runner can
  never disagree about what runs next; its scope-note bullet about entries whose `createdAt` could not be
  established drops its ordering claim.
- **`README.md`'s one-time board setup gains the one sentence a user needs** — the vertical order of cards
  within `Ready` is the run order, top first — while repeating that ptp creates and reorders nothing.
- **`ptp-backlog-continue`'s in-review scheduling paragraph stops enumerating the key.** It claims to cite
  the order and in fact spells out its components, so it names the retired key in prose. It is rewritten to
  cite by reference — which is what its own already-shipped spec obliges (*"cites rather than defines"*), so
  the skill gains **no spec delta**. Its head-of-the-canonical-order selection rule is untouched and simply
  resolves to a different entry, because the order did.
- **Three spec deltas**: `backlog` (one requirement REMOVED + its replacement ADDED, because the header
  *"Entries are ordered by the board's creation stamp…"* is itself the thing that is wrong; plus the
  ready-set requirement MODIFIED), `backlog-github-projects` (the timestamps requirement MODIFIED, the
  `/ptp:backlog` view requirement MODIFIED for its table-order clause, the project-URL requirement MODIFIED
  for the scope-note ordering claim it carries, and the position-source rule ADDED), and `plugin-docs` (the
  board-setup requirement MODIFIED).

## Context

*Standalone slice — not part of a multi-slice epic. It depends on no other change and blocks none.*

**This branch carries uncommitted, unplanned in-progress work, and the plan is written against the files
as they stand on disk.** `git status` shows modifications to `README.md`, `commands/backlog-add.md`,
`commands/backlog-edit.md`, `commands/backlog.md`, `skills/ptp-backlog/SKILL.md`,
`skills/ptp-branch-guard/SKILL.md`, and `skills/ptp-github-projects-gh/SKILL.md`. Read in full, that work
is **two unrelated cleanups**:

1. **Retiring the legacy `openspec/backlog.json` notice** — the paragraph in `ptp-backlog`, the
   scope-note/legacy-file section and the short-output carve-out in `commands/backlog.md`, the two
   concrete-file clauses in `ptp-github-projects-gh`, and the version-history preamble in `README.md`.
2. **Re-classifying the backlog commands in `ptp-branch-guard`** — `backlog-run` / `backlog-continue` moved
   into the run-the-guard list, `backlog-add` / `backlog-edit` into the writes-outside-the-repo-tree list.

**Interaction with this change: one overlap, in two files, and it is anticipated rather than avoided.**

- `skills/ptp-backlog/SKILL.md` — the in-progress edit removes one paragraph in §*The store*. Every edit
  this change makes is elsewhere (frontmatter description, §*Top level*, §*Timestamps*, §*Read protocol*,
  §*The join*, §*Writer eligibility*, §*Ready set* → *Order*). **No textual overlap.**
- `commands/backlog.md` — the in-progress edit rewrites the **scope-note list** this change also edits (it
  removes the legacy-file bullet from the same bullet list whose `createdAt` bullet this change rewrites),
  and rewrites the short-output paragraph. This change edits **only** the `createdAt` bullet and the
  entries-table row, and must anchor on those sentences.
- **The `backlog-github-projects` view requirement is restated with the legacy-file clause left exactly as
  the current spec has it.** The in-progress removal has **no change folder and no spec delta**, so it is
  not yet a decision this change may ratify. If that cleanup is later planned as its own change, whichever
  lands second re-bases its restatement of that requirement — the same cross-slice hazard the
  `0050_01`/`0050_02` pair recorded and handled.

Nothing in this change touches `commands/backlog-add.md`, `commands/backlog-edit.md`, or
`skills/ptp-branch-guard/SKILL.md`, so those three files are untouched by both sides.

## Goals

1. `/ptp:backlog-run` takes ready epics in the Ready column's **visible top-to-bottom order**, so dragging
   a card up the column changes what runs next.
2. **No date is an ordering input anywhere** — `createdAt` is retired from the key rather than demoted
   within it.
3. The order stays **total** and **deterministic over the produced document**, with the node id as the
   final tie-break, exactly as today.
4. Ordering keeps **one owner** (`ptp-backlog`) and one statement of the key; the runner keeps its
   references-never-defines posture and gains no ordering semantics.
5. The contract states **what the API can and cannot see**, so no reader infers view fidelity ptp cannot
   deliver.
6. Every existing citation of the old key is updated in the same change, so the contract never asserts two
   ordering keys at once.

## Non-goals

- **Writing position.** No `updateProjectV2ItemPosition`, no reordering of items, options, or fields, on
  any path.
- **A `priority` field, a rank carrier, or any eleventh entry field.** The entry model, the five carriers,
  the field counts and the write path are untouched.
- **Changing ready-set membership**, the seven-value status enum, the eleven-row transition table, the
  four problem codes, the fatal/structural split, or writer eligibility.
- **Honoring a board *view's* own sort or grouping** — not exposed by the public API.
- **Removing `createdAt`** from the entry model, from the carrier table, or from what `/ptp:backlog`
  displays. It stops being *computed with*, not stored or shown.
- **Any change to `ptp-backlog-run`, `ptp-backlog-write`, or the specs of any of the three sibling backlog
  skills.** Those cite the order by reference and stay correct by construction.
  `skills/ptp-backlog-continue/SKILL.md` is the **one exception among the siblings**, and it is a prose
  correction rather than a behavior change: one paragraph enumerates the key while claiming to cite it, so
  it is rewritten to cite it for real. No rule, selection order, guard, or transition of that command moves.
- **Version bump and README version-history row** — deploy-time concerns, excluded here exactly as in every
  recent slice.

## Alternatives considered

**A — Sort the ready set inside `ptp-backlog-run`.** Rejected: it contradicts two shipped requirements
(*"SHALL add no ordering semantics on top of that definition"*, *"SHALL NOT name … an ordering key"*), it
gives ordering two owners, and it makes `/ptp:backlog` display one order while the runner executes another.

**B — Add a `position` entry field mapped to a board carrier.** Rejected: no carrier exists —
`ProjectV2Item` has no position field and ptp creates no custom field — and a ptp-owned numeric field would
mean dragging a card does *not* change the order, which is the failure being fixed. It would also widen the
ten-field model and every enumeration that counts it.

**C — Keep `createdAt` and tell the user to re-create cards to reorder.** Rejected: the status quo plus a
workaround that destroys each entry's `changeEpics` history on every reorder.

**D — Rank from the porcelain `gh project item-list` row order.** Rejected: the porcelain guarantees no
ordering, so this would rest on an undocumented artifact — the same inference the contract already forbids
for option position and color — and it returns **non-archived items only**, so it cannot rank the archived
tier the canonical order must cover.

**E — Rank from the raw roster traversal with an explicit `orderBy`.** **Chosen.** One connection already
covers every item in one traversal; one argument makes its order explicit rather than default-dependent
(matching the *explicit limits* doctrine); the rank materializes as the returned `epics` array order, so no
entry field, carrier, or count moves; and the degenerate cases land in slots that already exist —
no-roster-row entries order last, node id breaks ties.

**F — Keep `createdAt` as a secondary key under position.** Rejected: positions are unique within a
traversal, so a date tie-break is unreachable in practice, and carrying it would leave a date in the key
the request explicitly rules out. The node id already makes the key total.

## Design

Full detail, with the exact prose to transcribe, in `design.md`. In summary:

- **The key.** Canonical order = board item **position ascending**, as one ordered roster traversal
  returned it → entries with **no rank** last → **node id** ascending as the final tie-break in every case.
- **The rank's single source.** Read protocol step 2b's raw `all` alias gains
  `orderBy: {field: POSITION, direction: ASC}`; the accumulated arrival order of its cursor traversal,
  concatenated across page rounds in order, is the rank. It is a **read-derived positional fact held
  outside the entry objects** — like `handle.contentNodeId` — and it surfaces only as the order of the
  returned `epics` array.
- **Why not per-item.** `ProjectV2Item` exposes no position field; position is expressible only as
  connection order. The contract says so, so no implementer looks for a field that does not exist.
- **`createdAt`.** Display-only. Its `malformed-entry` keeps its code, its structural class and its
  writer-eligible outcome; it loses only *orders last*.
- **The join.** A content row with no roster row has **no rank** and orders last — the fail-closed
  direction that protects the head of the ready set is preserved verbatim in substance.
- **The honest bound.** Project position, not view position. Stated once, in the contract, next to the key.

## Risks & edge cases

- **A missed citation is a silent self-contradiction.** The old key appears in the `ptp-backlog`
  frontmatter description, the `epics` schema comment, the `epics` table row, the canonical-key paragraph,
  the instant-comparison paragraph, §*Timestamps*, §*The join*, §*Writer eligibility*'s
  considered-and-rejected candidate, §*Ready set* → *Order*, the in-review scheduling paragraph of
  `ptp-backlog-continue`, `commands/backlog.md`'s entries row and scope-note bullet, and **five** shipped
  capability requirements across **two** specs — `backlog`'s ordering and ready-set requirements, and
  `backlog-github-projects`'s timestamps, `/ptp:backlog` view and **project-URL** requirements, the last of
  which carries an ordering claim its own heading gives no hint of. (`plugin-docs`'s board-setup
  requirement is a sixth spec edit but not a sixth citation: it carries no ordering claim today and is
  MODIFIED to **gain** one.) `tasks.md` ends with a repository-wide sweep
  for `createdAt`-as-order phrasing precisely because the failure is silent rather than loud, and precisely
  because a citation can hide under an unrelated heading.
- **A citation that *claims* to be by-reference may not be.** `ptp-backlog-continue` says *"the order is
  cited, never redefined"* one sentence after enumerating the key's three components. The sweep therefore
  greps for the **components** (`ascending`, the unusable-stamp clause, the tie-break) and not only for the
  word `createdAt`.
- **`POSITION` versus the visible column is documented behavior, verified only at the schema level.** The
  `orderBy` argument and the absent per-item field were introspected live; the drag-to-position mapping was
  **not** confirmed against a real board in this session (the configured board `AlmogMaayan/1` is not
  visible to the active `gh` account). `tasks.md` carries a one-off manual verification step, and the
  contract's wording — project position, no view sort honored — is written so that it stays true either
  way.
- **A view-level sort silently diverges from what ptp runs.** Mitigated by stating it in the contract and
  in the README setup material rather than by detecting it, which the API does not permit.
- **Archived items are interleaved in position order.** This makes degraded scope's existing ground
  *stronger*, not weaker: an unreadable archived tier can now displace the head directly, and the ready set
  is already withheld in that state. No new rule is needed, and none is added.
- **Ties.** Two items cannot share a rank within one traversal; two entries can share *no* rank, and the
  node-id tie-break settles them. The key stays total, and the totality argument is restated on the new
  key rather than inherited by assertion.
- **A benign race across page rounds** may return an item twice or not at all under a live reorder. This is
  the same race the join already tolerates, with the same consequence — a different produced document, and
  determinism claimed over that document only. The **twice** case is settled explicitly rather than left to
  the reader: an item's rank is its **first** arrival index and its later arrivals are ignored, because
  *"the index it arrived at"* would otherwise name two indices for one item and the key would stop being
  total on exactly the document a race produces.
- **Uncommitted work on two of the same files.** Anchor edits on sentences, never on line numbers; make no
  edit that ratifies or reverts the legacy-file cleanup.

## Impact

**Files modified**

- `skills/ptp-backlog/SKILL.md` — frontmatter description; §*Top level* (`epics` row, canonical-key
  paragraph, the instant-comparison paragraph it replaces); §*Timestamps*; §*Read protocol* step 2b and its
  return; §*The join*; §*Writer eligibility*'s considered-and-rejected candidate; §*Ready set* → *Order*.
- `skills/ptp-backlog-continue/SKILL.md` — the in-review scheduling paragraph's enumeration of the key,
  replaced by a genuine by-reference citation. **No spec delta**: the `backlog-continue` capability already
  requires this file to cite rather than define, so the edit brings the prose into line with a shipped
  requirement.
- `skills/ptp-github-projects-gh/SKILL.md` — the raw-query rule gains the explicit-order obligation and the
  no-position-write prohibition, alongside the existing explicit-limits doctrine.
- `commands/backlog.md` — the entries-table row's order wording and the `createdAt` scope-note bullet.
- `README.md` — one-time board setup: the Ready column's vertical order is the run order; ptp reorders
  nothing.

**Spec deltas added (synced at archive, not by these tasks)**

- `specs/backlog/spec.md` — REMOVED *Entries are ordered by the board's creation stamp with a total
  tie-break*; ADDED *Entries are ordered by the board's item position with a total tie-break*; MODIFIED
  *The ready set and its deterministic order are defined once over the produced document*.
- `specs/backlog-github-projects/spec.md` — MODIFIED *Entry timestamps come from the board's own stamps*;
  MODIFIED *`/ptp:backlog` renders a Projects-backed backlog and creates nothing on the board*; MODIFIED
  *The project URL is rendered from the project payload and is never composed* (for the scope-note ordering
  clause it carries, and for nothing else); ADDED *The board read fixes each entry's position from one
  explicitly ordered traversal*.
- `specs/plugin-docs/spec.md` — MODIFIED *README documents the five-column board setup and creates
  nothing*.

**Behavior change for existing users (breaking, and intentional).** A board whose Ready column is not in
creation order will run its epics in a **different order** after this change. Nothing on the board is
modified, no migration is required, and the remedy for anyone who preferred the old behavior is to drag the
column into the order they want.

**Not impacted**: `ptp-backlog-run`, `ptp-backlog-write` and their specs; `ptp-backlog-continue`'s spec,
its selection rule, its guards and its transitions (only one paragraph of its skill prose is corrected); the entry
model, the carrier table and every field count; the status enum, the transition table and every writer; the
problem vocabulary; `commands/backlog-run.md`, `commands/backlog-add.md`, `commands/backlog-edit.md`;
`plugin.json` / `marketplace.json`. No executable code exists to change — the plugin is prose.

## Success criteria

1. `skills/ptp-backlog/SKILL.md` states the canonical key **once**, as board position ascending → no-rank
   last → node id, and no surviving **forward-looking** sentence in the repository names `createdAt` as an
   ordering input. `README.md`'s **version-history rows are frozen history and are excluded**: `0.2.25`'s
   *"Ordering moves … to the board's `createdAt` ascending"* and `0.2.27`'s *"canonical `createdAt` order
   unchanged"* describe what those releases did and stay true of them, exactly as that material is already
   the one place `Todo` and `pending` may appear.
2. `skills/ptp-backlog-continue/SKILL.md` cites the canonical order without enumerating any of its
   components, so its own *"cited, never redefined"* claim is true.
3. §*Ready set* → *Order* defines the ready set as the `ready` entries in that canonical order, with the
   membership predicate byte-unchanged.
4. The read protocol's `all` alias carries an explicit `orderBy: {field: POSITION, direction: ASC}`, and
   the contract states that the rank comes from that traversal's accumulated arrival order because
   `ProjectV2Item` exposes no position field.
5. §*Timestamps* lists **two** consequences for a `malformed-entry` on `createdAt`, and states that
   **neither** stamp is an ordering input or is read by any computed result — the one exception, stated in
   place, being the `malformed-entry` an unnormalizable stamp raises, which is validation **of** the stamp
   rather than computation **with** it.
6. §*The join* still argues fail-closed at the head of the ready set, on the no-rank ground.
7. `/ptp:backlog`'s entries table and the runner's take order are the same order, stated as such.
8. `README.md`'s board-setup material tells a reader that the Ready column's top-to-bottom order is the run
   order, and still states that ptp creates and reorders nothing.
9. `npx -y openspec validate 0051_01_backlog-run-board-column-order --strict` passes.
10. No enumeration count anywhere in the repository changes: ten entry fields, five carriers, four problem
   codes, seven statuses, eleven transitions, five loop-terminal states, four report buckets.

## Source

- User request, 2026-08-04: *"the ptp:backlog-run should run the issues from github ready column by the
  order in the columns, top first, AND not by createdAt or any other date related. they issues are ordered
  by the order of excution."*
- `brainstorm.md` in this folder (autonomous Superpowers brainstorm, options A–E and assumptions 1–5).
- Current-state sources read in full while planning: `skills/ptp-backlog/SKILL.md`,
  `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-github-projects-gh/SKILL.md`, `commands/backlog.md`,
  `commands/backlog-run.md`, `openspec/specs/backlog/spec.md`, `openspec/specs/backlog-run/spec.md`,
  `openspec/specs/backlog-github-projects/spec.md`, `openspec/specs/plugin-docs/spec.md`, plus `git status`
  and `git diff` for the in-progress work recorded under *Context*.
- GitHub GraphQL schema introspected live on 2026-08-04 with `gh` 2.89.0: `ProjectV2.items(orderBy:
  ProjectV2ItemOrder)`, `ProjectV2ItemOrderField` = `{POSITION}`, and `ProjectV2Item`'s field set carrying
  no position field.
