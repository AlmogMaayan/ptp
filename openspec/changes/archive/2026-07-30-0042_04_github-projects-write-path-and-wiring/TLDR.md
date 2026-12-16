# TLDR — 0042_04_github-projects-write-path-and-wiring

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Ship the GitHub-Projects backlog's write contract — a fixed four-stage dispatch
sequence with `status` written **last**, a status-commit invariant that replaces atomicity, a write
journal whose every row and every verdict is exact, fail-stop with **no compensating writes**, and a
settled `runBaseline`-clear order whose accepted residual is detected and reported rather than
discovered — and wire all four backlog writers to it, closing epic 0042 (a cross-slice gap this slice's
own review surfaced — degraded scope being the unconditional standing state, so `/ptp:backlog-add` and
`/ptp:backlog-run` would have refused on every invocation — has since been closed by an amendment to
`0042_02`'s preflight record; re-verify at apply time per task 1.4b).

## What changes

- **Four dispatch stages, one operation.** Create the item → write its `id` → write every remaining
  mapped field in canonical field order → write **`status`, last and alone**. `status` is last for one
  reason: it is **the only field that publishes a transition** — what the ready set, every guard's *from*
  row, writer eligibility, and the runner's take all key on — so an entry never advertises a state its
  supporting fields do not yet back. The rule is **checked against every operation that writes `status`**
  and is better-or-equal in all twelve, strictly better in nine (the other three write nothing but `status`).
- **A field is the unit of planning; a *carrier* is the unit of dispatch.** The landed mapping puts five
  fields — `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, `notes` — on **one** carrier,
  the item body. Rows sharing a carrier are dispatched as one write and share its outcome, which makes three
  guarantees **stronger**: the collections land together or not at all, the `runBaseline` decision reduces
  to *body before `status`* (genuinely two carriers), and a blind carrier write would drop a concurrent edit
  to every field it holds, so the pre-write check matters more.
- **The status-commit invariant replaces atomicity.** No `status` write is dispatched until every payload
  row has reached its intended value, so a partial failure never advances an entry's status and a
  committed-partial state is unreachable. That second half is a **derivation**, so a **backstop refusal**
  pins it: an operation writing `status` on more than one entry is refused before anything is dispatched.
- **Two re-reads, deliberately no third.** A pre-dispatch snapshot (every item being written, plus every
  `id` when allocating, plus a **complete** creation-payload census when creating) to which every decision
  binds; and a per-field pre-write check on exactly two categories — the merge-written collections and
  `status`. All ten surviving fields land in one of four buckets, so no third check has anywhere to
  hang. **It is a detector, never a lock** — the one-round-trip window is named, not closed.
- **The board does not enforce the transition table; ptp's writers do.** A human dragging a card performs
  a transition no guard saw. The check on `status` is what stops ptp committing a transition whose *from*
  row the board has since invalidated.
- **The journal is the partial-failure contract.** One row per planned **field** (with a carrier column, since several fields can share one dispatch), **six exhaustive outcomes**
  (`landed`, `landed (verified by re-read)`, `skipped-identical`, `failed`, `not-dispatched`,
  `unresolved`), **six terminal verdicts** (`complete`, `refused`, `uncommitted-partial`,
  `uncommitted-partial (orphan item)`, `unresolved-create`, `unresolved-commit`), fail-stop on the first
  failure *or unknown*, and **no compensating writes** on three independently sufficient grounds.
  `unresolved-*` exists because every alternative would be a lie.
- **Ambiguity is resolved by re-read, never by retry** — exact for a field write. An ambiguous **creation**
  is resolved by a **complete** board scan compared against the snapshot's match set; without that
  comparison the operation would write its freshly allocated `id` onto a card it never created. Only a
  complete enumeration may conclude "nothing was created"; anything else is `unresolved-create`, and no
  report ever directs re-running the add.
- **The `runBaseline` decision — the headline.** The clear is a **payload** write and the settling
  `status` write is the **commit**. Accepted residual: `in-progress` with a **null** baseline. The
  ground that makes the residual acceptable is a **derivation, not a preference**: canonical field order places the `runBaseline` row after
  `changeEpics` and `attributionWarnings`, and the sequence is fail-stop, so the baseline is discarded **no
  earlier than** everything it was evidence *for* is durable — which, all three riding the body carrier,
  co-landing satisfies **a fortiori**. The reverse order strands a
  `cancelled` entry with a baseline **no writer could ever clear**, lets the next take silently destroy a
  `pending` entry's baseline, and — decisively — leaves a **settled** entry that has left the gate, so the
  user is never asked again. **Fail-stuck beats fail-open.**
- **The residual is detected and reported, not discovered.** Detection has two layers: in-operation, the
  journal alone — the baseline row **landed** off a **non-null** prior value **while** the commit row
  failed or was not dispatched; after the fact, the predicate `in-progress` **and** null baseline. Two
  outcomes are deliberately **excluded** from layer 1: a `skipped-identical` baseline row (the value was
  already null, so this operation cleared nothing and has no cleared value to print), and an **unresolved**
  commit (the status write may have landed, so "no transition was committed" would be false) — the latter
  reports the unknown-status shape instead. The report names four
  things — that the baseline was cleared and no transition was committed, **the cleared value verbatim**
  (this report is now its only record), that a re-issued instruction converges while reconciliation will
  **not** re-run, and that the entry remains gated.
- **Runner wiring.** WRITE 0 = `runBaseline` then `in-progress`; WRITE 1 = `changeEpics` then
  `attributionWarnings` and **no commit stage at all**; WRITE 2 = the baseline clear (plus the `notes`
  halt line) then the terminal `status`. A partial WRITE 1 **halts before WRITE 2** and deliberately
  leaves the entry in the **stale** shape the recovery machinery was already built for — nothing new is
  invented. Under the landed mapping WRITE 1 is **one** body dispatch, so its two fields land together and the
  lost-warning residual — a lost warning reappearing later as a provisional `changeEpics` id, which `disown`
  drops — is **unreachable through that carrier** and is retained only as a conditional. A partial WRITE 0 is **inert** (no work was done; the
  next take overwrites the baseline) and halts rather than skipping, the transport being shared.
- **One new terminal state, `store-write halt`, at rung 0 — above `halted`**, because on a non-converged
  epic whose settle failed the `halted` bucket asserts `blocked` and the entry is `in-progress`, so
  `halted` would be **false**. Its report also names the non-convergence. **One new bucket,
  `take-failed`** (a take failure fits none of the three). `file-defect halt` is **renamed
  `store-defect halt`** outright — there is no file.
- **Every terminal report names entries left `in-progress` that the invocation did not take**, since the
  pre-existing clauses fire only when such an entry blocks or *is* the remaining work.
- **The capability preflight becomes an aborting precondition in both writers, ahead of the branch
  guard** — three aborting preconditions now, not two — so no unusable store causes a branch to be cut.
- **The blast-radius announcement gains a sixth item:** backlog status writes land on a **shared board,
  immediately, outside git, visible to the whole team**, and are **not undone by discarding the branch**.
  Item 4 is true of the code and false of the backlog. Still an announcement, not a gate.
- **No dual-backend anything.** No `local-files`, no store abstraction, no capability flags, no `atomic`
  declaration. Every requirement is **unconditional**, and the ordered sequence is simply *the* write
  contract rather than a substitute for an atomic one.

## Surface area

**Files**
- `skills/ptp-backlog-write/SKILL.md` — **new** — the single source of truth for the ordered sequence, the
  status-commit invariant, the backstop refusal, both re-reads, the journal with its outcomes and
  verdicts, fail-stop, no compensating writes, the ambiguous-create scan, the orphan refusal, the id-less
  item's report-and-manual-repair obligation (an unmanaged item blocks nothing, so it is **not** a refusal), and the `runBaseline` decision with its detection rule and report obligation.
- `skills/ptp-backlog-run/SKILL.md` — modified — the dispatch mapping for the three write points; the
  three halt rules and the WRITE-1 crash shape with its residual; `store-write halt` at rung 0 and its
  per-group report content; `take-failed`; the `store-defect halt` rename; the five-step precondition
  order; the sixth announcement item; the every-rung un-reconciled listing; the widened re-read window and
  reported read cost; the shared-board fan-out ground.
- `skills/ptp-backlog-continue/SKILL.md` — modified — the preflight as precondition 2; the resume write's
  stage mapping; retain-by-planning-no-write and its predicate-survives payoff; the partial-write retry
  recovery; the pre-write mapping; one new hard rule; one report shape.
- `commands/backlog-add.md`, `commands/backlog-edit.md` — modified — **exactly one step each** (the
  persistence step), plus the atomicity paragraph's refusal-versus-failure distinction.
- `commands/backlog-run.md`, `commands/backlog-continue.md` — modified — precondition lists and citation
  pointers only.
- `openspec/changes/0042_04_.../specs/backlog/spec.md` — added — **10 ADDED**, **6 MODIFIED**.
- `openspec/changes/0042_04_.../specs/backlog-run/spec.md` — added — **7 ADDED**, **8 MODIFIED**.
- `openspec/changes/0042_04_.../specs/backlog-continue/spec.md` — added — **3 ADDED**, **2 MODIFIED**.
- `openspec/changes/0042_04_.../specs/backlog-github-projects/spec.md` — added — **1 MODIFIED** —
  retires `0042_03`'s *while the write path is unshipped* refusal (which that slice bound its successor to
  **amend**, not duplicate) while carrying the **no-fallback** guarantee and the **one refusal per
  command** rule forward unweakened.
- `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — a
  `ptp-backlog-write` skills-table row, refusal notes on the four writers, a version-history entry, and a
  patch version bump.

**Classes / components**
- None. Prose contracts only — one new skill, no workflow, no script, no agent. `ptp-parallel-fanout`,
  `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, `ptp-agent-roles`, and `ptp-change-selector`
  are referenced, never modified.

**Methods / functions**
- None.

**Models / data**
- No schema change, no new entry field, no new config key, no new command, and no new per-invocation
  token. Existing fields gain **dispatch** rules only: `changeEpics`, `attributionWarnings`, and
  `runBaseline` are the merge-written collections, pre-write-checked and dispatched in that canonical
  order, with an empty value written as a **field-value clear** rather than an empty string; `title`,
  `description`, and `notes` are outright-set and unchecked; `id` is unchecked because the snapshot could
  not read the item it is written onto; the two timestamp stamps are **board-owned and never written**;
  and `status` is the single commit field of every operation that has one.
