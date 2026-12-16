# TLDR — 0046_02_ready-split-consumer-alignment

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** `0046_01` splits the old `pending` status into `backlog` (parked) and `ready`
(runnable) and owns the whole status contract — the schema, the default board-option table, the ready-set
definition, and the transition table — and nothing else; this slice carries that split into every surface that
*consumes* it — the runner, the write path, the resume path, and all five `backlog*` commands — and makes
`/ptp:backlog-add` commit `backlog`, so a freshly added epic is recorded rather than scheduled.

## What changes

- **`/ptp:backlog-add` commits `status: backlog`, not `ready`** — the slice's one behavior change. A new
  epic is **not** taken by the next `/ptp:backlog-run`; the report says so and names `/ptp:backlog-edit`
  performing `backlog → ready` as the promotion.
- **Everything the runner touches settles to `ready`** — the ready set, the take (`ready → in-progress`),
  the `take-failed` and `never-started` bucket statuses, the stranded WRITE-0 baseline's host entry, and
  the reset/revival/disposition destinations the consumers reference.
- **The orphan repair settles to `backlog`, deliberately diverging** — an orphan is a half-finished
  *creation*, and `/ptp:backlog-add` is the only creating writer, so repairing to `ready` would make a
  failed add runnable while a successful one is not.
- **The write path's worked example is rebuilt, not renamed** — the old `pending`/`Todo` pair has no rows
  left under the new default table, so the `ready` → `Ready` case carries the *first name the board
  actually offers* rule, with the `backlog` row named beside it.
- **No consumer states the enum's size any more** — the count belongs to `0046_01` alone, so
  `ptp-backlog-write`'s "an enum of five values", `/ptp:backlog`'s "all five statuses", and the spec
  scenario's "the five enum values" all become count-neutral.
- **`/ptp:backlog-continue` stops claiming it made other epics ready** — readiness is the `ready` status
  alone; finishing an entry cannot confer it. Its report points at the ready set the store already holds.
- **Positional citations of the transition table become transition-named** — `0046_01` inserts two rows,
  so a bare *row 8* would silently name a different transition.
- **Spec deltas**: seven MODIFIED requirements in `backlog-run`, one in `backlog-continue`, five in
  `backlog`. No ADDED, no REMOVED — the slice creates no obligation, it re-points existing ones.
- Depends on `0046_01_status-enum-and-default-columns` and must be applied after it. `0046_03` and
  `0046_04` depend on this slice.

## Surface area

**Files**
- `skills/ptp-backlog-write/SKILL.md` — modified — the count-neutral enum reference, the rebuilt
  option-selection example, the orphan repair's `backlog` target and its pre-W1 justification, and the two
  `runBaseline`-clear grounds.
- `skills/ptp-backlog-run/SKILL.md` — modified — the ready set, the take row, the under-supply condition,
  the WRITE-0 stranded-baseline statements, and the `take-failed` / `never-started` bucket statuses.
- `skills/ptp-backlog-continue/SKILL.md` — modified — the `blocked → ready` reset references, the
  zero-candidate refusal's aside, report shape 1's ready pointer, and the `blocked → done` row citations.
- `commands/backlog-add.md` — modified — the frontmatter, the commit, *Entry composition*, the
  `unresolved-commit` clause, and the report's not-yet-runnable obligation.
- `commands/backlog-edit.md` — modified — the guard summary's destinations plus the two new ungated user
  rows `backlog → ready` and `ready → backlog`.
- `commands/backlog.md` — modified — the empty-ready-set sentence and the withheld advisory's status count.
- `commands/backlog-run.md` — verified only — it delegates the ready set and names no status value.
- `commands/backlog-continue.md` — modified — its two positional citations of the transition table, and
  nothing else.
- `openspec/changes/0046_02_ready-split-consumer-alignment/specs/{backlog-run,backlog-continue,backlog}/spec.md`
  — added — spec deltas.

**Classes / components** — None.

**Methods / functions** — None.

**Models / data**
- The entry `status` value set — consumed, not owned. This slice restates none of it; `0046_01` owns the
  enum, the default option table, the ready-set definition, and the transition table.
- The ready set — modified in meaning for every consumer: the `ready` entries, in unchanged canonical
  order. No consumer redefines it.
- `/ptp:backlog-run`'s four terminal-report buckets — modified only in their entry-status cells
  (`pending` → `ready`); the bucket set, its meanings, and the loop-terminal states are unchanged.

## Explicitly not in this slice

- `skills/ptp-backlog/SKILL.md` (the owner) — `0046_01`'s.
- `skills/ptp-github-projects-mcp/SKILL.md` and `skills/ptp-config/SKILL.md` (the `backlog.statusOptions`
  member set) — `0046_01`'s.
- `README.md` and the store migration note — `0046_04`'s.
- Any `in-review` performer, transition, or report line — `0046_03`'s.
