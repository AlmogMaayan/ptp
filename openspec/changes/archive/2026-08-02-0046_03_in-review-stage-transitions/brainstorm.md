# Brainstorm — `0046_03_in-review-stage-transitions`

*Run autonomously from inside `/ptp:plan` (per `/ptp:plan` step 2a). No clarifying questions were
asked; every ambiguity is resolved below and recorded under **Assumptions**.*

## The question

`0046_01` widens the backlog `status` enum to seven values and adds `in-review` to the default board
column set (`Backlog / Ready / In Progress / In Review / Done`). It deliberately ships that value with
**no performer** on any transition-table row: nothing writes `in-review`, and nothing reads it away.
`0046_02` aligns every `backlog`/`ready` consumer and explicitly does not touch `in-review`.

So the stage exists as a column and an enum value with no lifecycle. This slice answers exactly one
question: **who writes `in-review`, on what trigger, and who takes it away?**

## Context loaded

- `skills/ptp-backlog/SKILL.md` §*Status transitions and their guards* — the table, its refusal list,
  the unset/out-of-enum repair rule, guards 1–3, and §*Recovery and reconciliation*.
- `skills/ptp-backlog-run/SKILL.md` §*The convergence decision*, §*WRITE 2*, §*The runner's transition
  scope*, §*The never-yields-`done` check*, §*The terminal report*.
- `skills/ptp-backlog-continue/SKILL.md` §*Target selection*, §*The bare flow*, §*The transition, and
  only then*, §*The issue-text flow*.
- `commands/backlog-run.md`, `commands/backlog-continue.md`, `commands/backlog-edit.md`,
  `commands/backlog.md`.
- `openspec/specs/{backlog,backlog-run,backlog-continue}/spec.md`.

## The dishonesty that already exists

Today `/ptp:backlog-run` writes `done` at WRITE 2 when `/ptp:full` converges — and its own hard rules
say, in the same file, **never commits, pushes, merges, archives, or deploys**. So `done` currently
means *"the apply and review agents converged; the change folder is still sitting unarchived in
`openspec/changes/` and the code is uncommitted on a feature branch."*

Meanwhile `/ptp:backlog-continue` reaches `done` from `blocked` under **guard 3**, and there `done`
genuinely means archived — the guard requires this invocation's own `/ptp:review-full` convergence and
a successful `/ptp:archive` for **every** prefix in `changeEpics`.

So `done` currently carries **two different meanings** depending on which writer produced it. That is
the gap `in-review` fills, and it is why this slice is a semantics fix rather than a feature.

## Options for what `in-review` means

### Option A — `in-review` is written by the runner on convergence, before archive (CHOSEN)

`in-progress` → `in-review` performed by `/ptp:backlog-run` at WRITE 2 on convergence; `in-review` →
`done` performed by `/ptp:backlog-continue` once every prefix in `changeEpics` has settled through its
own review-full → archive sequence.

- **Tradeoff — risk:** low. It *narrows* what the runner may write (it stops writing `done` entirely),
  and it makes `done` mean one thing everywhere.
- **Tradeoff — effort:** moderate. Touches the transition table, the runner's WRITE 2 and report, and
  `/ptp:backlog-continue`'s target selection.
- **Tradeoff — reversibility:** high. Nothing is stored that a later change could not re-map.
- **Tradeoff — blast radius:** one enum value's lifecycle across three contracts, plus four command
  files. No store shape changes, no migration, no new field.
- **Why it wins:** it preserves the existing invariant *the runner never writes `done` for work it did
  not archive* — today that invariant is violated; after this slice it holds by construction, because
  the runner writes `done` nowhere at all. And `blocked` → `done` (guard 3) and `in-review` → `done`
  become the **same** row shape under the **same** proof, so there is one definition of `done`.

### Option B — `in-review` is written by `/ptp:backlog-continue` at the start of its bare flow

The runner keeps writing `done`; `in-review` marks "a human is currently reviewing this".

- **Rejected.** It leaves the dishonest `done` in place, which is the whole problem. It also makes
  `in-review` a *transient* state that exists only inside one invocation, so a crash mid-flow strands
  an entry in a stage with no recovery row — new machinery for no benefit.

### Option C — `in-review` is written by `/ptp:archive` / the deploy path

- **Rejected.** `/ptp:archive` knows nothing about the backlog and has no backlog write path; wiring
  one in would make every archive a backlog writer, a far larger blast radius than this slice, and it
  would put a backlog transition in a command that is used constantly outside the backlog.

### Option D — the runner writes `in-review` *and* is allowed to archive

- **Rejected outright.** `/ptp:backlog-run`'s hard rules forbid archiving, and the reason is stated in
  its own contract: the run halts on the first non-convergence and the work piles up on one branch for
  a human to inspect. Archiving inside the runner would remove the human checkpoint entirely.

## Options for target selection in `/ptp:backlog-continue`

Widening the candidate predicate to include `in-review` breaks the command's *"exactly one candidate or
refuse"* rule the moment a run processes two epics — which is the ordinary case, since the default cap
is five rounds.

### Option S1 — batch: settle every `in-review` candidate in one invocation

- Rejected. One bare invocation is the user's sign-off; letting one sign-off archive five epics is
  exactly the fabricated-verification hazard this command exists to prevent, and it multiplies the
  blast radius of a single command by the round cap.

### Option S2 — keep "exactly one or refuse", widened

- Rejected. Every multi-epic run would leave the command permanently refusing, with no non-refusing
  path other than `/ptp:backlog-edit` — which cannot reach `done`. That is a lockout.

### Option S3 — `blocked` takes precedence; among `in-review`, take the canonical-order head (CHOSEN)

- `blocked` candidates keep the existing exactly-one/refuse rule **byte-for-byte**, so the command's
  behavior is **unchanged** whenever a `blocked` candidate exists. The `in-review` path is purely
  additive and engages only when there is none.
- Among `in-review` candidates there is a **real** total order to use — `ptp-backlog`'s canonical order
  (creation stamp ascending, node id as final tie-break), the same order the ready set uses. The
  existing *"no tie-break exists and none may be invented"* argument was about **which halt the user
  means**, a question of intent with no field to answer it. Among `in-review` entries there is no
  question of intent: every one of them needs the identical treatment, and order is merely a schedule.
- One entry per invocation is preserved, so *"never chains into further backlog epics"* survives
  untouched.

## Options for `in-review` → `blocked`

### Option R1 — reachable, so a failed review can push the entry back

- Rejected. `blocked` in this contract means one specific thing: *a `/ptp:full` did not converge and
  the run halted*. It is written by the runner at WRITE 2 and by `/ptp:backlog-edit`'s recovery
  dispositions on a **stale** `in-progress` entry. An `in-review` entry has a converged `/ptp:full`
  and a **null** `runBaseline` — there is no run to reconcile and no halt to record. Making it
  reachable would give `blocked` a second meaning, which is the same defect this slice is fixing for
  `done`.

### Option R2 — absent from the table and refused, with named remedies (CHOSEN)

The remedies already exist and neither is a lockout:

- Problems found in the converged work → `/ptp:backlog-continue "<what is wrong>"` — the **issue-text
  flow**, which runs a scoped fix pass and writes **no** status. The entry stays `in-review` and the
  bare flow's `/ptp:review-full` will re-review the fix before any archive.
- The epic should be re-run from scratch → `in-review` → `cancelled` (the existing unconditional
  any → `cancelled` row) → `ready` (the existing unconditional revival row). Two explicit user acts,
  both already in the table, with the cancellation itself serving as the acknowledgement.

## Assumptions recorded (not asked)

1. **The runner moves an epic to `in-review` on convergence and never archives or deploys.** Given
   directly by the decompose step and consistent with `/ptp:backlog-run`'s own hard rules.
2. **`in-review` → `done` is `/ptp:backlog-continue`'s, under the same same-invocation proof guard 3
   already requires.** Given by the decompose step.
3. **`0046_01`'s table, as this slice inherits it, carries a single `in-progress` → `done` row.** This
   slice replaces that row with the two rows above. Rows are cited **by their from→to pair, never by
   number**, because `0046_01` renumbers the table.
4. **`in-review` is not in the ready set.** Readiness is `status == ready` per `0046_01`; nothing here
   widens it.
5. **No new field, no new problem code, no version-marker bump.** Nothing stored changes shape; only
   which enum value a writer commits.
