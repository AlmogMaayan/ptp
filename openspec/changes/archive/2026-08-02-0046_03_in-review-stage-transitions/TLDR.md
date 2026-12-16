# TLDR — 0046_03_in-review-stage-transitions

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** `/ptp:backlog-run` stops marking converged epics `done` — it marks them
**`In Review`**, the honest state of work that converged but was never archived — and
`/ptp:backlog-continue` becomes the only thing that reaches `Done`, by actually archiving it.

## What changes

- **The runner never writes `done` again.** On convergence it commits `in-review`. Its transition rows
  become `ready` → `in-progress`, `in-progress` → `in-review`, `in-progress` → `blocked`.
- **`done` finally means one thing: archived.** Both remaining rows that reach it
  (`blocked` → `done`, `in-review` → `done`) share one performer, one guard, and one write shape —
  this invocation's own `/ptp:review-full` convergence plus a completed `/ptp:archive` for every
  recorded change prefix.
- **`in-review` → `blocked` is refused**, and the reason is stated: `blocked` means *a `/ptp:full` did
  not converge and the run halted*, and an `in-review` entry has neither a failed run nor a baseline to
  reconcile. Two remedies are named instead — `/ptp:backlog-continue "<issue>"` for a fix pass (writes
  no status), or cancel-then-revive for a deliberate re-run.
- **`/ptp:backlog-continue` no longer refuses when several epics are waiting.** A `blocked` candidate
  still wins and still follows today's exactly-one/refuse rule byte-for-byte; only when there is none
  does it take the canonical-order head of the `in-review` entries — one entry per invocation, as
  before.
- **`/ptp:backlog-edit` refuses every `in-review` row** and can never repair a corrupt status to
  `in-review` — it is a runner-owned outcome, like `in-progress`.
- **`/ptp:backlog` treats `in-review` as healthy** — no Attention flag, and the Recommendation points
  at `/ptp:backlog-continue`.
- Depends on `0046_01_status-enum-and-default-columns` and `0046_02_ready-split-consumer-alignment`
  and must be applied after both. README, board setup, and the migration note are `0046_04`'s.

## Surface area

**Files**
- `skills/ptp-backlog/SKILL.md` — modified — the two new transition rows, the widened guard 3,
  `in-review`'s outgoing edges, and the repair rule's excluded destination.
- `skills/ptp-backlog-run/SKILL.md` — modified — WRITE 2's converged branch, the transition scope, the
  never-yields-`done` check, the `processed` bucket cell, and two report fields.
- `skills/ptp-backlog-continue/SKILL.md` — modified — the candidate predicate and its precedence rule,
  the scoped no-tie-break argument, the bare-flow note, and the resume write's wording.
- `commands/backlog-run.md` — modified — the converged-outcome sentence and the archive hard rule's
  consequence.
- `commands/backlog-continue.md` — modified — description, sibling contrast, precondition 3, two hard
  rules.
- `commands/backlog-edit.md` — modified — the guard-3 citation and the never-set hard rule.
- `commands/backlog.md` — modified — the no-Attention-flag statement and the Recommendation pointer.
- `openspec/changes/0046_03_in-review-stage-transitions/specs/{backlog,backlog-run,backlog-continue}/spec.md`
  — added — spec deltas, `## ADDED Requirements` only.

**Classes / components** — None.

**Methods / functions** — None.

**Models / data**
- The status transition table — modified. One `in-progress` → `done` row becomes two rows bracketing
  `in-review`; guard 3 widens over two source statuses with one unchanged write shape.
- The backlog `status` enum — **unchanged**. `0046_01` owns the seven values; this change only decides
  who writes and clears `in-review`.
- The store's field shape, the version marker, and the problem-code vocabulary — **unchanged**. No
  migration is performed here.
