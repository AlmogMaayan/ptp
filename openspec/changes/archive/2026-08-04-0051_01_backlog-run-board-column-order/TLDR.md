# TLDR — 0051_01_backlog-run-board-column-order

*Human-facing summary. NOT a source of truth and NOT an implementation input — see `proposal.md` /
`design.md` / `tasks.md` / `specs` for the authoritative detail.*

**In one sentence:** `/ptp:backlog-run` takes ready epics **oldest card first** because `ptp-backlog` keys
the backlog's order on `createdAt` — and explicitly forbids board order — so this slice re-keys that one
order to the board's **item position**, which makes the `Ready` column's top-to-bottom arrangement the run
order — for any view that adds no sort of its own, which is the normal case — and drops every date from the
key.

## What changes

- **The canonical order's key**: board item **position ascending** → entries with **no position** last →
  **node id** ascending as the final tie-break. No date at any depth.
- **The ready set** keeps its membership rule exactly (`status == ready`, one equality) and gains the new
  order. The head of the ready set is the **top card of `Ready`**; dragging a card up the column is how you
  choose what runs next, and ptp never writes that order back.
- **Where the position comes from**: the read protocol's existing raw roster traversal — the one query that
  already covers every item, archived and not — gains
  `orderBy: {field: POSITION, direction: ASC}`, and an item's rank is **the index it arrived at**. Verified
  live against the GitHub schema: `ProjectV2ItemOrderField` has exactly one value (`POSITION`), and
  `ProjectV2Item` has **no** position field, so arrival order is the only form the fact has. No new call, no
  new page round, no new selection, no new entry field.
- **`createdAt` stops being computed with** and joins `updatedAt` as display-only. A malformed stamp keeps
  its problem code, its structural class and its writer-eligible outcome, and loses only its
  *orders-last* consequence — three consequences become two.
- **The churn argument is retired, not patched.** It existed to stop a human's UI touch moving what ptp
  computes; under a position key that touch **is** the input.
- **The honest bound is stated**: ptp reads the **project's** card order, which is what a board view shows
  when the view applies no sort of its own. A view you sorted by another field shows an order ptp neither
  sees nor follows.
- **`/ptp:backlog`'s table renders in the same order** as the runner takes, so the view and the run can
  never disagree.
- **Nothing about the runner changes.** `ptp-backlog-run` cites the order by reference and names no key —
  correct before and after. `ptp-backlog-continue` *said* it did the same while listing the key's
  components, so that one paragraph is corrected; its behavior is untouched, and its `in-review` head
  selection simply resolves to a different entry because the order did.

## Surface area

**Files**

- `skills/ptp-backlog/SKILL.md` — modified — the frontmatter description, the `epics` schema comment and
  table row, the canonical-key paragraph, the ordinal-not-a-field paragraph, §*Timestamps*, the read
  protocol's `all` alias and its return, the join's two clauses, and §*Ready set* → *Order*.
- `skills/ptp-github-projects-gh/SKILL.md` — modified — two appended clauses on rule 8: a query may carry
  connection arguments including `orderBy`, and no item-reordering mutation is admitted anywhere.
- `skills/ptp-backlog-continue/SKILL.md` — modified — one paragraph that spelled out the key's components
  while claiming to cite it now cites it for real. No spec delta: its capability already requires citation
  rather than definition.
- `commands/backlog.md` — modified — the entries-table order phrase and the `createdAt` scope-note bullet.
- `README.md` — modified — the one-time board-setup material gains the run-order sentence and its caveat.
- `openspec/changes/0051_01_.../specs/backlog/spec.md` — added — one requirement `REMOVED` + its replacement
  `ADDED`, plus the ready-set requirement `MODIFIED`.
- `openspec/changes/0051_01_.../specs/backlog-github-projects/spec.md` — added — the position-source
  requirement `ADDED`, and the timestamps, `/ptp:backlog` view and project-URL requirements `MODIFIED` (the
  last only for the scope-note ordering claim it happens to carry).
- `openspec/changes/0051_01_.../specs/plugin-docs/spec.md` — added — the board-setup requirement `MODIFIED`.

**Classes / components**: None — the plugin is prose; no executable component exists to change.

**Methods / functions**: None — no JavaScript, workflow script, or executable gate is added or edited.

**Models / data**: None — the ten-field entry model, the five carriers, the status option table, the four
problem codes and every configuration key keep their shape. The position is a read-derived rank held
**outside** the entry objects, surfacing only as the order of the returned `epics` array.

## What you will notice

A board whose `Ready` column is not in creation order **will run its epics in a different order** after this
lands. Nothing on your board is modified and no migration is required — if you liked the old behavior, drag
the column into the order you want.
