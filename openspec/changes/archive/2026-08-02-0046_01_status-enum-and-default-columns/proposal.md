# 0046_01_status-enum-and-default-columns

## Why

ptp's backlog board has **one** state for *accepted but not yet started*: `pending`. It carries two
meanings a team actually needs to keep apart — *we have agreed to do this* and *this is the next thing a
runner may take* — and `/ptp:backlog-run` acts on the second while the board only records the first.
The consequence is that **adding an epic arms it**: an idea captured with `/ptp:backlog-add` is, from
that instant, eligible for the head of the ready set. There is no representable state for *accepted, not
yet ready*, so a team's only way to hold work back is to not write it down.

The board's default column names encode the same gap. The built-in table names a `Todo` column and no
review column, so a board following ptp's own documented setup cannot express either the triage stage
before a run or the review stage after one.

## What Changes

- **The entry `status` enum widens from five values to seven**: `backlog`, `ready`, `in-progress`,
  `in-review`, `done`, `blocked`, `cancelled`. `pending` is **split**: the runnable state it denoted is
  renamed **`ready`**, and **`backlog`** is the new accepted-but-not-yet-ready state. **`in-review`** is
  new and, in this slice, **inert**.
- **The built-in default status-option table is restated over seven rows**, each accepting its
  Title-Case board name and its lowercase-kebab canonical spelling. Its first five rows —
  `Backlog` / `Ready` / `In Progress` / `In Review` / `Done` — are declared, in that left-to-right order,
  as **the recommended board layout**. `Todo` is dropped from every row.
- **The ready set is redefined in its sole owner** (`skills/ptp-backlog/SKILL.md`) as the **`ready`**
  entries in the unchanged canonical order (`createdAt` ascending, node-id tie-break, still no
  topological pass). A `backlog` entry is **not** ready.
- **The status transition table is rewritten over the new enum** — every row whose endpoint was the
  runnable state now reads `ready` — and **two new user rows are appended**: row 9 `backlog` → `ready`
  and row 10 `ready` → `backlog`, both performed by `/ptp:backlog-edit`. Rows 1–8 keep their numbers, so
  every existing "row N" citation elsewhere in the repo stays correct.
- **The refusal list and the unset/out-of-enum repair rule are re-derived** over the seven values. The
  headline refusal is **`backlog` → `in-progress`**: the runner takes only `ready` entries.
- **The `backlog.statusOptions` configuration surface widens to seven members** — the resolver's
  recognized key set, the `ptp-config` parameter registry row, and the status-option editor flow — and
  the replace-not-extend and collision worked examples are re-cut over the new default table.

## Assumptions

Recorded here rather than raised as questions, because each is a decision this slice makes and owns:

1. **`blocked` and `cancelled` survive unchanged as auxiliary statuses**, with default names `Blocked`
   and `Cancelled`/`Canceled`, and are **deliberately not** among the five default columns. A board that
   omits those columns simply has **no writable option** for them, which the existing zero-match write
   refusal already covers and the existing read-side advisory already notes. No new rule is added for
   them.
2. **`Todo` is dropped from every default row.** This is a **deliberate breaking change**: a board still
   running a `Todo` column, **and no `backlog.statusOptions` override re-admitting that name**, reads
   `malformed-entry` on `status` for every card in it and the ready set is
   withheld. The recovery path is the existing `backlog.statusOptions` key — one row, no column rename —
   and repairing individual cards is the existing unset/out-of-enum repair.
3. **`pending` → `ready` is the rename rule wherever `pending` denoted the runnable state**, so every
   surviving transition, guard, and disposition preserves its behavior under a new name. The only
   **transition-table** routes into `backlog` are the new row 9's inverse (row 10) and
   `/ptp:backlog-add`, whose wiring is `0046_02`'s; outside the table, the unset/out-of-enum repair may
   also set it, as may a hand edit on the board.

## Deliberate residue for later slices

This slice is the base of a four-slice chain and deliberately leaves the consumer surfaces alone. After
it applies and before `0046_02` applies, the following still name `pending` and are **known to be
stale**; each is named so a reviewer can see the gap is scheduled rather than missed:

- `/ptp:backlog-add`'s creation writing `status: pending` (`skills/ptp-backlog-write/SKILL.md`,
  `commands/backlog-add.md`, and the `backlog` capability's creation, snapshot, orphan-repair, and
  status-commit requirements) — `0046_02` changes it to `backlog`.
- `/ptp:backlog-run`'s and `/ptp:backlog-continue`'s references to taking `pending` entries — `0046_02`.
- Any performer for `in-review` — `0046_03`. Until then **no** transition row writes `in-review` and
  **no row other than row 6 (`any` → `cancelled`) leaves it**, and this slice states that in place.
- `README.md` — `0046_04`. Specifically its board-setup `Status` row (which names *five status values*
  and `pending` / `Todo`), its `backlog.statusOptions` section (which states the recognized keys as the
  *five* entry status values and prints the old default table), and the migration note. The `config`
  capability's requirement that the `README.md` Configuration section state the key's shape and default
  therefore describes an end state this chain reaches in `0046_04`, not in this slice; the delta's scope
  note records that rather than leaving it to be discovered.

## Impact

- **Skills:** `skills/ptp-backlog/SKILL.md` (schema, default table, ready set, transition table, repair
  rule, guards, dispositions), `skills/ptp-github-projects-mcp/SKILL.md` (the recognized status-key set
  and the ready-set citation), `skills/ptp-config/SKILL.md` (registry row, member menu, editor examples).
- **Commands:** `commands/config.md` — one word, the member count in its `backlog.statusOptions`
  paragraph (*five* → *seven*). It is the configuration surface, not a backlog consumer.
- **Specs:** `backlog`, `backlog-github-projects`, `github-projects-mcp`, `config`.
- **Not touched:** consumer skills and the **backlog** command files, `README.md`. See *Deliberate
  residue* above.

## Context

Part of splitting "refactor the plugin to use default GitHub Projects columns Backlog / Ready / In
Progress / In Review / Done, with ready-to-run defined by the Ready column" into slices
0046_01_status-enum-and-default-columns, 0046_02_ready-split-consumer-alignment,
0046_03_in-review-stage-transitions, 0046_04_board-setup-docs-and-migration. This slice has no
dependencies — it is the base of the chain.

## Success criteria

- [x] `skills/ptp-backlog/SKILL.md` states a **seven**-value `status` enum and contains no `pending`
      enum value and no `Todo` default option name.
- [x] Its default status-option table has **seven** rows and declares `Backlog` / `Ready` / `In Progress`
      / `In Review` / `Done`, in that order, as the recommended board layout.
- [x] Its ready set is the **`ready`** entries in the unchanged canonical order, and it states that a
      `backlog` entry is not ready.
- [x] Its transition table has **ten** rows, rows 1–8 keep their existing numbers, rows 9 and 10 are the
      `backlog` ⇄ `ready` pair performed by `/ptp:backlog-edit`, and an in-place note records that
      `in-review` has no performer until `0046_03`.
- [x] Its refusal list names `backlog` → `in-progress` first, and refuses every transition **into**
      `in-review` and every transition **out of** it other than `any` → `cancelled`; its repair rule
      names the exact set of values a repair may set.
- [x] `skills/ptp-github-projects-mcp/SKILL.md` recognizes the **seven** status keys and cites the ready
      set as the `ready` entries.
- [x] `skills/ptp-config/SKILL.md`'s registry entry lists **seven** members with their new default rows,
      the step-2b menu lists seven, and no worked example uses `pending` or `Todo`.
- [x] `commands/config.md`'s `backlog.statusOptions` paragraph says **seven** entry status values, and its
      parameter count still says **sixteen**.
- [x] `npx -y openspec validate 0046_01_status-enum-and-default-columns --strict` passes.
