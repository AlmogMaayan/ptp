# 0046_03_in-review-stage-transitions

## Why

`0046_01` adds `in-review` to the backlog `status` enum and to the default board columns but leaves it
with **no performer on any transition-table row** — a column nothing writes and nothing clears. The gap
matters because the row it will replace is already dishonest: `/ptp:backlog-run` writes `done` on
convergence while its own hard rules forbid it from archiving or committing, so `done` means *archived*
when `/ptp:backlog-continue` writes it and *converged-but-still-sitting-in-`openspec/changes/`* when the
runner does.

## What Changes

- **BREAKING (behavioral):** `/ptp:backlog-run` **no longer writes `done`**. On convergence WRITE 2
  commits **`in-review`** instead. The runner's transition scope becomes `ready` → `in-progress`,
  `in-progress` → `in-review`, `in-progress` → `blocked`.
- The transition table's single `in-progress` → `done` row is **replaced by two rows**:
  `in-progress` → `in-review` (performer `/ptp:backlog-run`, trigger: `/ptp:full` converged, written
  **before** any archive or deploy, of which the runner performs neither) and `in-review` → `done`
  (performer `/ptp:backlog-continue`, trigger: every prefix in `changeEpics` settled in this same
  invocation).
- **Guard 3 is widened**, not duplicated: the same same-invocation proof — `/ptp:review-full` to
  convergence then `/ptp:archive`, for **every** prefix in `changeEpics` — now governs both
  `blocked` → `done` and `in-review` → `done`, with one write shape for both.
- **`in-review` → `blocked` is decided: absent from the table and refused.** `in-review` has exactly
  two outgoing edges — `done` (guarded) and `cancelled` (the existing unconditional any → `cancelled`
  row). The remedies for a problem found in converged work are named: the **issue-text flow** (writes
  no status), or `cancelled` → `ready` for a deliberate re-run.
- `/ptp:backlog-continue`'s candidate predicate widens to `status ∈ { blocked, in-review }` with a
  non-empty `changeEpics`. **`blocked` candidates take precedence and their exactly-one/refuse rule is
  unchanged**, so the command's behavior is identical whenever a `blocked` candidate exists; the
  `in-review` path engages only when there is none, and then takes the **canonical-order head**. Still
  at most **one** entry per invocation.
- `/ptp:backlog-run`'s terminal report: the `processed` bucket's entry-status cell becomes
  `in-review`; the never-yields-`done` check becomes *the runner writes `done` nowhere*; the
  nothing-was-archived restatement and the next-step pointers name `/ptp:backlog-continue` as the
  settling command; entries already `in-review` before the invocation join those already `done`,
  `cancelled`, or `blocked` outside the four buckets.
- `/ptp:backlog-edit` refuses `in-review` → `done` (naming `/ptp:backlog-continue` as its performer),
  refuses every other `in-review` row **but the unconditional cancellation** as absent from the table,
  and **may not repair a corrupt `status` to `in-review`** — that is a runner-owned outcome, exactly as
  `in-progress` is; `done` sits beside them in the refused set for the parallel reason that only
  `/ptp:backlog-continue` may reach it.
- `/ptp:backlog` renders `in-review` as a **healthy** stage: no new Attention flag, and the
  Recommendation row points at `/ptp:backlog-continue` when any entry is `in-review` **with a non-empty
  `changeEpics`** (after any `blocked` candidate), so the view never recommends a command that would
  refuse.

## Context

The backlog store is one GitHub Projects v2 board. `skills/ptp-backlog/SKILL.md` owns the status
transition table, its guards, and the recovery machinery; `skills/ptp-backlog-run/SKILL.md` owns the
runner's three-write-group protocol and its terminal report;
`skills/ptp-backlog-continue/SKILL.md` owns target selection, the bare and issue-text flows, and the
resume write. `commands/backlog-run.md`, `commands/backlog-continue.md`, `commands/backlog-edit.md`,
and `commands/backlog.md` are thin surfaces that cite those skills. The corresponding capabilities are
`openspec/specs/backlog/spec.md`, `openspec/specs/backlog-run/spec.md`, and
`openspec/specs/backlog-continue/spec.md`.

The gap is concentrated in two sentences. `skills/ptp-backlog-run/SKILL.md` §*WRITE 2* says
*"**converged** → `status: done`"*, while `commands/backlog-run.md`'s hard rules say *"**Never**
commit, push, merge, archive, or deploy — the work piles up on one branch, uncommitted and
unarchived"*. Both are true today, and together they mean the runner marks `done` precisely the work it
did not archive. `skills/ptp-backlog/SKILL.md` §*Guard 3* then defines a **different**, far stricter
`done` for `/ptp:backlog-continue`, resting on *"this invocation's own successful review-full report"*
plus a completed `/ptp:archive`. One enum value, two meanings, no way for a reader of the board to tell
which one a `Done` card carries.

`0046_01` records the `in-review` stage as performer-less on purpose, so the plugin is coherent before
this slice and coherent after it. This slice does not introduce the stage; it gives the stage the two
transitions that make it the honest resting place of a converged-but-unarchived epic, and in doing so
collapses `done` back to a single meaning: **archived**.

Part of splitting "refactor the plugin to use default GitHub Projects columns Backlog / Ready / In
Progress / In Review / Done, with ready-to-run defined by the Ready column" into slices
`0046_01_status-enum-and-default-columns`, `0046_02_ready-split-consumer-alignment`,
`0046_03_in-review-stage-transitions`, `0046_04_board-setup-docs-and-migration`. This slice depends on
`0046_01`, `0046_02`.

## Goals

- The transition table names a **performer and a trigger** for every edge into and out of `in-review`,
  so `0046_01`'s documented gap is closed.
- `/ptp:backlog-run` writes `done` **nowhere**. Grep-checkable: no WRITE-2 branch, no bucket cell, and
  no report line in `skills/ptp-backlog-run/SKILL.md` commits `done`.
- **`done` means archived, everywhere and only.** Both remaining `done`-writing rows
  (`blocked` → `done`, `in-review` → `done`) share one performer, one guard, and one write shape.
- A run that converges five epics leaves five entries `in-review`, and `/ptp:backlog-continue` invoked
  five times settles them one at a time in canonical order — never refusing for multiplicity.
- A `blocked` candidate present alongside `in-review` candidates produces **exactly today's**
  `/ptp:backlog-continue` behavior, with the unselected `in-review` entries named in the report.
- `/ptp:backlog-edit` refuses every `in-review` row it is asked for **except the unconditional
  `in-review` → `cancelled` row it already performs**, naming the refused row and its performer, and
  refuses `in-review` as a repair destination.
- A user who finds a problem in an `in-review` epic has a named, non-lockout path
  (`/ptp:backlog-continue "<issue text>"`), and a user who wants the epic re-run has another
  (`cancelled`, then revive).

## Non-goals

- **No change to the enum, the default option names, or the column order** — `0046_01`'s, cited only.
- **No change to the `backlog`/`ready` split or the ready-set predicate** — `0046_01`/`0046_02`'s.
  `in-review` is **not** ready and nothing here widens readiness.
- **No README, board-setup, or migration text** — `0046_04`'s.
- **No new field, no new problem code, no `ptp-backlog-version:` bump, no board mutation.** Nothing
  stored changes shape; only which enum value a writer commits.
- **The runner still never archives, commits, pushes, merges, or deploys.** This slice makes that rule
  *visible in the status*; it does not relax it.
- **No batch settlement.** `/ptp:backlog-continue` still writes at most one entry per invocation and
  still never chains into `/ptp:backlog-run`.
- **No change to `in-progress` → `blocked`**, to the recovery/reconciliation machinery, to
  `runBaseline`'s lifecycle, or to guard 1 and guard 2.
- **No re-planning of `0046_01` or `0046_02`.** Their content is cross-referenced only.

## Alternatives considered

**`/ptp:backlog-continue` writes `in-review` at the start of its bare flow, and the runner keeps
writing `done`.** Zero change to the runner, so the smallest possible diff. Rejected: it leaves the
dishonest `done` exactly where it is, which is the entire problem, and it makes `in-review` a state
that exists only *inside* one invocation — so a crash mid-flow strands an entry in a stage with no
recovery row, requiring new machinery for no benefit. Risk of a stranded state: high; benefit: none.

**`/ptp:archive` (or the deploy path) writes `in-review` → `done`.** Attractive because `/ptp:archive`
is literally the act that makes `done` true. Rejected on blast radius: `/ptp:archive` today knows
nothing about the backlog, holds no board configuration, and runs constantly outside any backlog
context; giving it a backlog write path would make every archive in the repository a potential board
writer and would put a transition rule in a command that cannot state the guard it depends on. Effort
and reversibility both far worse than routing it through the command that already owns guard 3.

**Let `/ptp:backlog-run` archive converged epics itself and keep writing `done`.** Removes the stage
entirely. Rejected outright: `commands/backlog-run.md`'s hard rules forbid archiving, and the reason is
in the contract — the run halts on the first non-convergence and leaves the work on one branch for a
human. Auto-archiving would delete the human checkpoint and make a five-round run archive five epics
unattended.

**Widen `/ptp:backlog-continue` to settle *every* `in-review` candidate in one invocation.** Fewer
invocations for the common multi-epic run. Rejected: one bare invocation is the user's sign-off, and
letting one sign-off drive five archives multiplies the command's blast radius by the round cap — the
same fabricated-verification hazard the command's *"check off nothing manual"* rule exists to prevent.

**Keep `/ptp:backlog-continue`'s "exactly one candidate or refuse" rule with the widened predicate.**
The most conservative reading of the existing contract. Rejected as a lockout: with a default cap of
five rounds, the ordinary successful run leaves several `in-review` entries, so the command would
refuse permanently and the only other writer (`/ptp:backlog-edit`) cannot reach `done` at all.

**Make `in-review` → `blocked` reachable so a failed post-hoc review can push the entry back.**
Symmetric-looking. Rejected: `blocked` means *a `/ptp:full` did not converge and the run halted*, and
it is the input to the recovery machinery, which keys on `runBaseline`. An `in-review` entry has a
converged `/ptp:full` and a null baseline, so pushing it to `blocked` would give `blocked` a second
meaning with no baseline to reconcile — the exact defect being fixed for `done`. The issue-text flow
already covers the case and writes no status.

**Permit `in-review` → `ready` directly under a guard-1-style acknowledgement.** One row instead of
two user acts. Rejected as unnecessary: `in-review` → `cancelled` → `ready` reaches the same place
using two rows that already exist unconditionally, with the cancellation itself as the
acknowledgement — no new guard, no new row, and no risk of colliding with `0046_01`'s rewrite of
guard 1.

## Design

**The two rows.** The transition table gains, in place of its single `in-progress` → `done` row:

| From → To | Trigger | Performer |
|---|---|---|
| `in-progress` → `in-review` | `/ptp:full` converged — **every** slice in `ptp-full-apply`'s `processed` bucket — written at WRITE 2 **before** any archive or deploy, of which the runner performs neither | `/ptp:backlog-run` |
| `in-review` → `done` | **every** prefix in `changeEpics` settled in this same invocation, under guard 3 | `/ptp:backlog-continue` |

Rows are cited **by their from→to pair and never by number**, because `0046_01` renumbers the table.

**Guard 3 is widened, not copied.** Its evidentiary core is unchanged and now reads over two source
statuses. The predicate becomes *`status ∈ { blocked, in-review }` and `changeEpics` non-empty* — the
same predicate that makes an entry a `/ptp:backlog-continue` candidate — and the write shape (set
`done`; clear `runBaseline`, normally already null; retain `changeEpics`; send no `updatedAt`; one write
group, the clear a payload row and `done` the commit) is **literally the same shape**, so no second
write shape enters the contract. Its *never available as a standalone disposition* clause extends to
`in-review` verbatim: `/ptp:backlog-edit` has no review-full/archive machinery and can never satisfy the
guard from either source.

**The runner.** WRITE 2's converged branch commits `in-review` instead of `done`; the non-converged
branch is untouched (`blocked`, `notes` append, `runBaseline` clear, halt). §*The runner's transition
scope* lists `in-progress` → `in-review` in place of `in-progress` → `done`. §*The never-yields-`done`
check* strengthens from *a partial write can never reach `done`* to *this runner writes `done` nowhere
at all*, which subsumes the old claim. The terminal report's `processed` row's entry-status cell becomes
`in-review`; the `halted` row is unchanged (its nominal status is still `blocked`); required field 7's
restatement gains *and every processed epic is `in-review`, awaiting `/ptp:backlog-continue`*; required
field 8's pointers gain `/ptp:backlog-continue`. The out-of-bucket sentence gains `in-review` alongside
`done`, `cancelled`, and `blocked`.

**Target selection.** The predicate widens and gains a two-step resolution:

```
candidates = epics.filter(e => (e.status === "blocked" || e.status === "in-review")
                            && e.changeEpics.length > 0)
blocked    = candidates.filter(e => e.status === "blocked")
if (blocked.length > 0)  →  today's exactly-one / zero / more-than-one rule, over `blocked` alone
else                     →  the canonical-order head of the in-review candidates
```

`blocked` precedence makes the `in-review` path **purely additive**: whenever a `blocked` candidate
exists, selection is byte-identical to today's, including the multi-candidate refusal. The precedence is
justified in the contract rather than asserted — a `blocked` entry is what **halted the run**, so
settling it is what unblocks further progress, and the command's own name is *continue*.

The *"no tie-break exists and none may be invented"* paragraph is **scoped to `blocked`**, not deleted.
Its argument was about **which halt the user means** — a question of intent that no stored field can
answer, since the store persists no attempt id or attempt boundary. Among `in-review` candidates there
is no question of intent: every one needs the identical treatment, and `ptp-backlog`'s **canonical
order** — cited, never redefined here; see `design.md` §5.2 — is a real, already-owned total order that
turns the choice into a schedule rather than a guess. That distinction is written into the contract so
the two halves cannot be read as inconsistent.

**The bare flow on an `in-review` target** runs steps 1–5 unchanged. Step 2 (flip every remaining
`- [ ]`) is **expected to be a no-op**, because convergence required every slice in `processed`. A
residual unchecked box is therefore a **contradiction with the convergence that produced `in-review`**:
the bare invocation is still the sign-off and still flips it, and the report **names it prominently**
rather than passing over it. The issue-text flow is status-agnostic already and needs only its reminder
line re-worded to name the target's actual status.

**`in-review`'s outgoing edges are exactly two.** `→ done` (above) and `→ cancelled` via the existing
unconditional any → `cancelled` row — **ungated**, because that row's gated sources are named
exhaustively as `blocked` and a stale `in-progress`, and an `in-review` entry is neither (its
`runBaseline` is null, so there is nothing to reconcile). Everything else — `in-review` → `blocked`,
→ `ready`, → `backlog`, → `in-progress` — is **absent from the table and refused**, and the refusal
names the two real remedies.

**`/ptp:backlog-edit`.** Its refusal enumeration gains `in-review` → `done` as a row owned by
`/ptp:backlog-continue` (worded exactly as `blocked` → `done` already is), and gains `in-review` →
`blocked` / `ready` / `backlog` / `in-progress` as transitions absent from the table. The
unset-or-out-of-enum **repair** rule's permitted-destination list is unchanged in shape and gains
`in-review` to its refused set beside `in-progress` and `done` — a corrupt `status` must not be a back
door into a runner-owned outcome.

**`/ptp:backlog`.** No new Attention flag: `in-review` is a healthy resting state, not an anomaly, and
the Attention section is for defects and un-reconciled residue. The status column renders the value
through the resolved option table like any other. The Recommendation row gains: recommend
`/ptp:backlog-continue` when any entry is `blocked` with a non-empty `changeEpics` **or** any entry is
`in-review`, `blocked` named first.

## Risks & edge cases

- **Composition with the concurrently-planned `0046_01`/`0046_02`.** This slice's spec deltas are
  **`## ADDED Requirements` only**, never `## MODIFIED`, precisely so they cannot silently clobber a
  sibling's edit to a shared requirement (this change archives last, so a `MODIFIED` block of ours
  would win and drop theirs). The consequence is that the surviving prose of the sibling-modified
  transition-table requirement must be reconciled at **apply** time, against the real post-sibling
  text; `tasks.md` task 9 makes that an explicit, verifiable step. See `design.md` §6.
- **An `in-review` entry whose change folders were archived by hand.** The bare flow's step 1 already
  skips an absent prefix and notes it, so the entry still settles to `done`. Unchanged behavior,
  reached from a new source status.
- **An `in-review` entry with a residual unchecked task.** Contradicts convergence. Handled by naming
  it in the report rather than by a refusal — a refusal would strand the entry with no writer able to
  move it, and the bare invocation is a genuine sign-off either way.
- **Accumulating `in-review` entries.** A five-round run leaves five, and each needs its own
  invocation. Deliberate (one sign-off, one epic), and made visible: `/ptp:backlog` renders them and
  recommends the settling command, and `/ptp:backlog-run`'s own report names them.
- **A `blocked` and several `in-review` candidates together.** Precedence resolves it without a
  refusal, and the report names the `in-review` entries it did **not** select so they are never
  silently ignored.
- **A crash between the runner's WRITE 1 and WRITE 2 is unchanged.** The entry stays `in-progress` with
  `runBaseline` set — the ordinary stale shape the recovery machinery already handles. `in-review` is
  only ever the **commit** of WRITE 2, so a partial write can no more produce it than it could produce
  `done`.
- **A user reading an old board.** Entries written `done` by a pre-`0046_03` runner keep that value and
  are indistinguishable from archived ones. Not repaired here — that is `0046_04`'s migration note.
  Recorded rather than silently accepted.
- **`in-review` is not ready**, so a converged-but-unsettled epic is never re-taken by a later
  `/ptp:backlog-run`. That is the point, and it means a user who never runs `/ptp:backlog-continue`
  accumulates unarchived work — visible in the view, and no worse than today's unarchived `done`.

## Impact

- **Spec capabilities:** `openspec/specs/backlog/spec.md`, `openspec/specs/backlog-run/spec.md`,
  `openspec/specs/backlog-continue/spec.md`. Deltas for all three ship under `specs/` in this change
  folder as **`## ADDED Requirements` only** — with the single, explicitly-bounded exception `tasks.md`
  task 9 defines: one `## MODIFIED Requirements` block for the transition-table requirement, appended at
  **apply** time only if the post-sibling text still carries the `in-progress` → `done` row. See
  `design.md` §6.
- **Shipped surfaces:** `skills/ptp-backlog/SKILL.md`, `skills/ptp-backlog-run/SKILL.md`,
  `skills/ptp-backlog-continue/SKILL.md`, `commands/backlog-run.md`, `commands/backlog-continue.md`,
  `commands/backlog-edit.md`, `commands/backlog.md`.
- **Backwards compatibility:** **behaviorally breaking, narrowly.** A converged epic now lands on
  `in-review` where it previously landed on `done`, so an automation reading `Done` off the board to
  mean "the runner finished it" must read `In Review` instead. Nothing stored changes shape; no
  migration is performed here and `0046_04` carries the migration note. Entries already carrying `done`
  are left exactly as they are.
- **Telemetry:** none. No write point, record shape, or span attribute changes.
- **Docs:** none in this slice — `README.md` and the board-setup/migration text are `0046_04`'s.
- **Upstream:** depends on `0046_01_status-enum-and-default-columns` and
  `0046_02_ready-split-consumer-alignment`, and MUST be applied after both.
- **Downstream:** `0046_04_board-setup-docs-and-migration` documents the stage and the migration.

## Success criteria

- `npx -y openspec validate 0046_03_in-review-stage-transitions --strict` passes.
- `skills/ptp-backlog/SKILL.md`'s transition table carries `in-progress` → `in-review` with performer
  `/ptp:backlog-run` and `in-review` → `done` with performer `/ptp:backlog-continue`, and carries **no**
  `in-progress` → `done` row.
- `rg -n "done" skills/ptp-backlog-run/SKILL.md` shows no line in which this runner **writes** `done`:
  §*WRITE 2*'s converged branch commits `in-review`, §*Dispatch*'s WRITE 2 commit-stage cell reads
  `status: in-review` | `blocked`, §*The runner's transition scope* lists `in-progress` → `in-review`,
  and the `processed` bucket's entry-status cell reads `in-review`.
- `skills/ptp-backlog/SKILL.md` §*Guard 3* states its predicate over `status ∈ { blocked, in-review }`
  with one write shape, and its *never available as a standalone disposition* clause covers both
  sources.
- `skills/ptp-backlog/SKILL.md` states that `in-review` → `blocked` is absent from the table and
  refused, and names both remedies (the issue-text flow; cancel-then-revive).
- `skills/ptp-backlog-continue/SKILL.md`'s candidate predicate spans `blocked` and `in-review`, states
  `blocked` precedence, resolves `in-review` multiplicity by the canonical-order head, and still writes
  at most one entry per invocation — with **no** surviving multiple-candidate refusal, in either the
  skill's report contract or `commands/backlog-continue.md`'s preconditions and hard rules, that is not
  scoped to `blocked`.
- `commands/backlog-edit.md`'s refusal list names `in-review` → `done` with `/ptp:backlog-continue` as
  its performer, and `in-review` is absent from the repair rule's permitted destinations.
- `commands/backlog.md`'s Recommendation row names `/ptp:backlog-continue` for `in-review` entries
  **with a non-empty `changeEpics`**, and
  the Attention section gains **no** `in-review` flag.
- `commands/backlog-run.md` and `commands/backlog-continue.md` describe the new resting state without
  restating the table.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0046_03_in-review-stage-transitions\brainstorm.md` — the
  brainstorm this proposal is transcribed from, with every option table and rejected alternative.
- `E:\git\AlmogMaayan\ptp\openspec\changes\0046_03_in-review-stage-transitions\design.md` — the
  authoritative drill-down, including §0's statement of the inherited `0046_01`/`0046_02` contract this
  slice is written against and §6's composition rule for the spec deltas.
- `E:\git\AlmogMaayan\ptp\skills\ptp-backlog\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-run\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-continue\SKILL.md` — the contracts being amended.
