# 0041_06_github-projects-runner-wiring

## Why

`0041_01`–`0041_05` built a pluggable backlog store: a config key, a backend-agnostic core with two
primitives and a **closed six-row write-point table**, transport, a read path, and a write path whose
central discovery is that **GitHub Projects offers no atomic whole-document write at any layer**. What
they did **not** wire is the half of the backlog that *executes*: the two commands that move an epic
through its lifecycle.

Four durable writes remain unrouted, and they are the four that matter most, because each one is the
only durable record of a state the run cannot recompute:

- `/ptp:backlog-run` **WRITE 0** takes the epic — `status: in-progress` **and** the `runBaseline`
  snapshot, in one write, **before** `/ptp:full` is invoked, so that a crash is reconcilable at all;
- **WRITE 1** records `changeEpics` and `attributionWarnings` while the status is **still**
  `in-progress`, deliberately never coalesced into WRITE 2, because a crash in that window would
  otherwise **orphan real change folders** from the entry that produced them;
- **WRITE 2** persists the terminal `done`/`blocked` and performs the runner's **only** `runBaseline`
  clear;
- `/ptp:backlog-continue`'s single **row-8** write under **guard 4** is the one path from `blocked` to
  `done`, available only as the same-invocation result of its own review-full → archive sequence.

Left unwired, `/ptp:backlog-run` and `/ptp:backlog-continue` simply refuse under a Projects-backed
backlog (`0041_04` § 6.2), so the epic ships a backlog a team can *read* on a board and cannot *run*.

Wiring them is not mechanical, because one of the four is made genuinely unsafe by the backend.
**WRITE 1 has no commit stage** — `status` stays `in-progress` by definition — so the status-commit
invariant that renders every other partial failure inert **has nothing to defend there**. A partially
landed WRITE 1 is a **crash shape the local backend cannot produce**, and deciding what the runner does
next is the substance of this slice.

## What Changes

- **The four write points route through `0041_05`'s ordered-write substitute contract**, mapped stage by
  stage — the substitute `0041_02` licenses for a backend that declares **`atomic: false`**, which the
  GitHub-Projects backends do.
  Every one of them **touches exactly one entry**, so Rule W's multi-entry ordering half is never
  exercised, the backstop refusal is trivially satisfied, and dependency detection never runs.
- **The dependency half of the inherited machinery does not apply to this backend at all.** The
  GitHub-Projects backends also declare **`dependencyTracking: false`** (`0041_02`), so `dependsOn`,
  `dependencyEvidence`, and `dependencyRejected` are not tracked in any form. Consequences this slice
  states rather than leaves to inference: "take the next ready task" is **the next `pending` entry in
  ascending `BK-NNNN` order** (`0041_04`'s ready set), with no dependency-graph filtering and no
  topological pass; the detection contract has no referent here; **both starvation** terminal states —
  each defined over *unmet `dependsOn` edges* — are **unreachable**, so the empty-ready-set rung resolves
  to **under-supply**; and the dependency-edge half of the no-fan-out ground has no referent. **WRITE 0,
  WRITE 1, and WRITE 2 are unaffected** — a `runBaseline` snapshot, a link record, and a terminal status
  are not dependency concepts. `design.md` § 0.0 carries the full generic-versus-dependency-scoped split.
- **A partially landed WRITE 1 halts the run *before* WRITE 2 and leaves the entry `in-progress` with
  `runBaseline` still set** — which is the *definition* of a stale entry, so the crash shape is surfaced
  to a resuming `/ptp:backlog-run` through **already-normative** report clauses: the entry is
  structurally un-takeable (the ready set holds `pending` only), and it is named either by
  blocked-predecessor starvation (whose report already prints blocking entries **and their statuses**) —
  a `dependencyTracking: true` path only, unreachable on a GitHub-Projects backlog — or
  by under-supply's existing refusal to call a backlog exhausted while an `in-progress` entry lingers,
  which is backend-agnostic and is therefore the *only* pre-existing clause that fires here.
  Those clauses are **not** exhaustive over terminal states — a resuming run that works unrelated
  ready epics and exits on **rounds exhausted** reaches neither — so **one backend-scoped report clause**
  is added to close exactly that gap: every terminal report names any entry left `in-progress` that the
  invocation did not take. **No new recovery machinery** — no field, no state, no disposition, no gate
  trigger, and nothing at all on the `local-files` path.
- **One new loop-terminal state, `store-write halt`**, parameterized by which write group failed, at
  **rung 0** of the ladder — above `halted`, because on a non-converged epic whose WRITE 2 failed the
  `halted` bucket's claim that the entry is `blocked` is simply false. Its report also names the
  non-convergence.
- **One new backlog-level bucket, `take-failed`**, for a WRITE-0 failure: not `processed`, not `halted`
  (the entry is `pending`), and not `never-started` (a write *was* attempted).
- **`file-defect halt` is relabelled, not renamed** — same rung, same trigger, reported as
  `store-defect halt` when the resolved system is not `local-files`.
- **A backend-resolution + preflight gate becomes an aborting precondition in both commands, before the
  branch guard.** `read-only`, `unavailable`, and `misconfigured` **STOP**; `not-applicable` and `ready`
  proceed. Resolved once per invocation, never per epic.
- **The pre-run blast-radius announcement gains a sixth item**: on a Projects-backed backlog, backlog
  status writes land on a **shared board, immediately, outside git**, and are **not undone by discarding
  the feature branch**. Today's announcement is true of the code and newly false of the backlog.
- **`ptp-backlog`'s "only a hand edit can produce this state"** — on `in-progress` with a null
  `runBaseline` — becomes **backend-scoped**: an interrupted WRITE 2 produces it too. The machinery
  downstream is unchanged and already complete, so this is a **provenance clause, not a rule change**.
- **`/ptp:backlog-continue`'s `resume-done` write needs nothing new**: `changeEpics` is retained by planning **no write**
  for it, so the candidate predicate survives any partial failure and the command's own documented
  *Retry shape* recovers it.
- **Confirmations, stated because a reader must not have to infer them**: no fan-out across epics (now
  failing `ptp-parallel-fanout`'s disjoint-write-set condition on a **second** ground), per-epic
  `parallel.mode` untouched, no commit / push / merge / archive / deploy, recompute-before-every-iteration
  unchanged with cost **reported not capped**, and the whole recovery/reconciliation contract inherited
  from `0041_02` rather than restated.

Referenced **unchanged and never restated**, and split by whether it survives
`dependencyTracking: false`:

- **Generic — cited for every backend:** the ready-set rule *as resolved by the backend's capability*
  and its order, the eight-row transition table, guards 1–4, the stale-`in-progress` definition, the
  change-prefix set, additive **change-folder** reconciliation, the gate, the availability table and its
  dispositions, *every settling edit clears `runBaseline`*, *recovery never yields `done`*, the nine-code
  validator, writer eligibility, Rule W, Rule R, and the write journal. None of these is a dependency
  concept — reconciliation here diffs *local change folders* against `runBaseline`, not edges.
- **Dependency-scoped — cited for `local-files` only, with no referent on a GitHub-Projects backlog:**
  the two-condition ready predicate and its topological order, the dependency-detection contract, the
  `blocked`-predecessor satisfaction rule, both starvation states, and "a `done` epic satisfies its
  dependents' edges".

## Context

The `0036_01`–`0036_04` + `0038_01` family built the epic backlog against a single local JSON file.
This epic makes the store pluggable so a team can keep its backlog on a GitHub Project board, where a
human can move a card and a runner can read the result. This slice is the last of six and the one that
makes the board **executable** rather than merely viewable.

Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch,
0041_04_github-projects-read-path, 0041_05_github-projects-write-path,
0041_06_github-projects-runner-wiring. This slice depends on 0041_05_github-projects-write-path.

**Where the boundary sits.** `0041_01` owns the `backlog.system` key and its enum. `0041_02` owns the
store interface, the four operations, and the six write points. `0041_03` owns transport and the
preflight verdict record. `0041_04` owns the field mapping and the read path. `0041_05` owns write
ordering, write verification, and write reporting. **This slice owns only the wiring of the four
execution-state write points, the new crash-shape handling, and the two commands' terminal-state and
report consequences** — and restates none of the five.

**Sibling naming, and why it is stated rather than assumed.** The five sibling folders can now be read,
and they disagree with each other on names: `0041_02`'s registry row says `local-files` while
`0041_03`/`0041_04` assume `file`/`github-projects`, and `0041_04` assumes one skill
`ptp-backlog-projects` while `0041_05` names `ptp-backlog-projects-write`. `0041_01` is the **owner** of
the config enum and fixes it as `local-files` (default) | `global-github-projects` |
`custom-github-projects`, so this slice uses those values and refers to the read and write paths
**abstractly** ("the resolved backend's write path"). A naming difference is then a mechanical
find/replace at apply time, not a direction change; tasks 1.1–1.7 are STOP-gated checks against it.

## Goals

1. Route all four remaining write points through `0041_05`'s ordered-write primitive with **no new write
   primitive, no seventh write point, and no fork of Rule W or Rule R**.
2. Settle the partially-landed WRITE 1 crash shape so that a resuming `/ptp:backlog-run` **can never
   silently re-run** the affected epic and **always** reports it — through two **existing** report clauses
   plus **one** backend-scoped report clause covering the terminal states neither of them reaches, and no
   new recovery machinery.
3. Guarantee that **no partial write can reach `done`**, on either command, so *recovery never yields
   `done`* survives the backend change intact.
4. Make every store-write failure produce a **named terminal state, an accurate entry status, and a
   repair path** — never a silent success and never a bucket label that contradicts the entry's actual
   status.
5. Turn an unwritable backend into a **precondition STOP before the branch guard**, not a WRITE-0
   failure.
6. Tell the user the truth about blast radius: backlog writes on a board are **not** part of the branch
   and are **not** undone by discarding it.
7. Leave the `local-files` path **behaviorally byte-identical to today**, with exactly **one** stated
   exception: the blast-radius announcement gains a sixth item naming the resolved backlog system, which
   prints on the `local-files` path too. That is additive output and no decision, ordering, write, refusal,
   terminal state, or bucket differs — and it is deliberate rather than incidental, because an announcement
   that names the system only *sometimes* would leave a reader unable to tell a local run from a board run
   at a glance. No other output, and no behavior, changes.

## Non-goals

- **No new store primitive, operation, or write point.** `0041_02`'s six-row table stays closed.
- **No schema change.** No per-attempt field, no persisted journal, no `version: 2`, no new config key.
- **No write-group-level retry, rollback, or compensating write.** `0041_05` owns the transport-level
  retry classes and forbids the rest; the halt path's `notes` append is not idempotent, which is an
  independent reason.
- **No locking and no live-run detection.** Inherited unchanged: a lingering baseline is
  indistinguishable from a healthy in-flight run, and no sentence here claims otherwise.
- **No change to the ready-set rule, the transition table, any of the four guards, the availability
  table, the dispositions, the change-prefix set, or `never-yields-done`.** The ready set's
  `dependencyTracking`-conditional definition is `0041_02`'s and `0041_04`'s; this slice consumes
  whichever branch the resolved backend selects and defines neither.
- **No dependency tracking of any kind on this backend, and none re-introduced here.** This slice adds no
  edge, evidence entry, rejection, or dependency-derived ordering, and it does **not** re-add a
  dependency-graph filter to the runner's take step to compensate for the backend not having one.
- **No new stale shape.** A `pending` entry carrying a stranded baseline is inert and is deliberately
  *not* made gated, flagged, or reconcilable.
- **No fan-out across backlog epics**, ever, and no change to per-epic `parallel.mode`.
- **No commit, push, merge, archive, or deploy**, and no `/ptp:archive-and-deploy` inter-epic hook — the
  v2 seam stays documentation-only.
- **No runner-level `model:`, `fast:`, or `parallel:` token**, and no new token of any kind.

## Alternatives considered

### 1. Halt before WRITE 2 and leave the existing stale crash shape — **chosen**

On a non-`complete` WRITE 1, halt and dispatch nothing further, leaving the entry `in-progress` with
`runBaseline` set. Chosen because the resulting state is **already** `ptp-backlog`'s definition of a
stale entry, so the whole recovery contract — reconcile, gate, availability table, disposition, baseline
clear — applies with **zero new machinery**, and because the resuming runner's existing report
clauses (under-supply's un-reconciled `in-progress` refusal on every backend, and blocked-predecessor
starvation's statuses on a `dependencyTracking: true` one) already surface it, with the one added
backend-scoped listing covering the remaining rungs. The cost is that the entry looks identical to a live
run, which is an ambiguity the contract already owns and words conditionally.

### 2. Fail forward — dispatch WRITE 2 anyway so the run halts with a settled entry

Superficially tidier: the run ends with the entry `done` or `blocked` and no stale residue.
**Rejected on the decisive ground** that WRITE 2 **clears the baseline**, which is the only input
reconciliation has (`recovered = current \ runBaseline`), so the lost `attributionWarnings` becomes
**permanently** unrecoverable — and on the converged path the entry reaches **`done`** while its link
record is *known* incomplete. A silent, terminal, unrepairable state,
which is the exact trade `0041_05` § 1.2 refuses five times over. On `local-files` there is a second
aggravation — reaching `done` also satisfies the dependents' edges — but it is a
`dependencyTracking: true` aggravation and **not** the decisive ground, which stands on the permanent
loss alone and therefore holds on a backend with no edges at all.

### 3. Detect a partial WRITE 1 by persisting the write journal on the entry

The most direct answer to "how does a resuming invocation know?": store the journal (a new field, or a
`notes` line) so a later run detects the partial precisely and can complete it.
**Rejected on four grounds:** it is a **schema change** the epic's non-goals forbid; `0041_05` already
rejected a persisted journal for crash durability and this would reintroduce it through the back door;
`notes` is **user-facing free text** that the runner writes in exactly one place, so appending machine
state there destroys the user's record; and the persisting write **can itself partially fail**, so the
detection mechanism needs a detection mechanism — infinite regress. Alternative 1 gets the same
detection for free from a state the contract already recognizes.

### 4. Retry the failed write group

`changeEpics` would re-dispatch as `skipped-identical`, so a retry *looks* convergent.
**Rejected:** it is a second writer replaying an intent across a window Rule R explicitly does not close,
and `0041_05` settled that ambiguity is resolved **by re-read, never by retry**. For WRITE 2 there is a
second, independent reason: the halt path's **`notes` append is not idempotent**, so a re-dispatch
duplicates the line.

### 5. On a WRITE-0 failure, skip the epic and continue to the next ready one

The intuitive reading of a per-epic loop. **Rejected:** the transport is a **shared** resource, so the
next epic almost certainly fails identically; skipping would burn rounds silently and scatter stranded
baselines across several `pending` entries, multiplying an inert-but-confusing state instead of reporting
one.

### 6. A new stale shape for `pending` + non-null `runBaseline`

Make WRITE-0's partial state gated and reconcilable for symmetry. **Rejected:** WRITE 0 precedes
`/ptp:full`, so **no work was done** and there is nothing to reconcile; gating it would force a
disposition over an empty recovery and would widen the stale definition — which four other contracts key
on — for a state that is provably inert. It is **reported** instead.

### 7. A third spec capability, or a delta on `backlog`

Rejected in both directions: a `backlog` delta would be the **third** concurrent one (after `0041_02` and
`0041_05`), which is how requirements validate individually and then silently overwrite each other at
archive time; and a new backend-scoped capability would split the runner's contract across two files
when `backlog-run` and `backlog-continue` already own everything that changes. See `design.md` § 6.

## Design

Full detail in `design.md`. The shape:

**Stage mapping.** Stated in `0041_05`'s Rule W stage numbering, which is a **different axis** from
`0041_02`'s W1–W6 write-point numbering (see `design.md` § 0's naming note): WRITE 0 = `runBaseline` +
`updatedAt` as the payload (Rule W stage W3), `status: in-progress` as the single commit (stage W4).
WRITE 1 = `changeEpics`, `attributionWarnings`, `updatedAt` as payload and **no commit stage at all**.
WRITE 2 = the baseline **field-value clear**, `updatedAt`, and on the halt path the appended `notes` line
as payload, then the terminal `status` as the commit. `/ptp:backlog-continue`'s `resume-done` write = the
(normally `skipped-identical`) baseline clear plus `updatedAt` as payload, then `status: done`. Rule W's
creation stages W1/W2 are never reached.

**The canonical field order is confirmed, not excepted.** The schema puts `changeEpics` (8) before
`attributionWarnings` (9), which is also the safer partial order: losing the warning keeps the durable
link and keeps the entry gated, while the reverse would orphan real change folders.

**The three inert partial shapes.** WRITE 0 → `pending` with a stranded, **inert** baseline (no work was
done; the next take overwrites it), and the unreconcilable `in-progress`-with-null-baseline state is
**unreachable** from the take because `status` is last. WRITE 2 → `in-progress`, with the baseline **cleared or
still set depending on which dispatch failed**: cleared is the state `ptp-backlog` attributes to a hand
edit, so that sentence becomes backend-scoped and the gate still applies on existing holdings with **no
diff possible**; still set is the ordinary stale shape, reconciled with no new machinery. `resume-done` → still
`blocked` with `changeEpics` intact, exactly what guard 4 prescribes, recovered by the command's own
documented retry shape.

**The one real hazard, and the residual.** A partial WRITE 1 halts before WRITE 2. Residual, stated:
reconciliation skips a recovered prefix already in `attributionWarnings`, so a **lost warning reappears
as a provisional `folder-diff-unconfirmed` id** rather than as a warning — recoverable via `disown`, and
named in the halt report.

**Terminal states and buckets.** `store-write halt` at rung 0 (above `halted`, because the `halted`
bucket asserts `blocked` and the entry is not); `take-failed` as a fourth backlog-level bucket;
`file-defect halt` relabelled `store-defect halt` off the `local-files` path.

**Preconditions.** Backend resolution + preflight becomes step 3 of five, before the branch guard, with
`read-only` STOPping because both commands exist to write.

**Two capability declarations, and the inheritance split they force** (`design.md` § 0.0). These backends
declare `atomic: false` — hence the substitute contract everything above is built on — **and**
`dependencyTracking: false`. The second one removes the referent of the dependency half of the inherited
machinery: the take step is plain ascending `pending` order, detection has nothing to trigger on, both
starvation states are unreachable so the empty-ready-set rung resolves to under-supply, and the
no-fan-out rule keeps its shared-source/shared-store grounds while its edge ground has no referent. The
generic half — stale definition, change-folder reconciliation, the gate, the availability table, the
dispositions, every-settling-edit-clears-`runBaseline`, never-yields-`done`, the transition table, guards
1–4 — is unaffected, as are WRITE 0, WRITE 1, and WRITE 2 themselves.

## Risks & edge cases

- **A partially landed WRITE 1 — the new crash shape, and the primary risk.** The local backend cannot
  produce it: one whole-file write. Here `changeEpics` and `attributionWarnings` are two dispatches with
  **no commit stage between them**, so the status-commit invariant protects nothing. Mitigated by halting
  before WRITE 2 and leaving the entry in the *stale* shape the recovery contract already handles, by the
  ready set structurally excluding it from any resuming run, and by the existing report clauses that name
  it — under-supply's on every backend, blocked-predecessor starvation's on a `dependencyTracking: true`
  one — plus the one added backend-scoped listing for the rungs neither reaches.
  **Residual, stated:** the lost warning reappears later as a provisional `changeEpics` id (§ 2.3 of
  `design.md`), the entry is byte-indistinguishable from a live run, and the halting report is the only
  disambiguator.
- **A partially landed WRITE 2 produces a state `ptp-backlog` says only a hand edit can produce.** The
  sentence becomes false; the machinery does not. Such an entry is not reconciled, the gate still applies
  on its existing holdings, and every refusal must say **no diff was possible**. Mitigated by scoping the
  sentence to the backend rather than editing any rule, and by requiring the report to name the state.
- **A stranded `runBaseline` on a `pending` entry.** Inert — WRITE 0 precedes `/ptp:full`, so no work was
  done — and deliberately **not** made a new stale shape. Mitigated by requiring the report to name it
  and say it is inert; residual: `/ptp:backlog` will not flag it, which is correct and could still
  surprise a user reading the board.
- **A relabelled terminal state confusing a reader.** `file-defect halt` on a store with no file. Chosen
  over a rename to avoid churning the six-state table, the report list, the command file, and the spec;
  residual: two labels for one rung, which is why both are named in exactly one place.
- **A backend that degrades mid-run.** The preflight is resolved once, not per epic, so a token expiring
  mid-run surfaces as a write failure or a store-defect halt, never as a re-preflight. Deliberate: a
  per-epic preflight would double the round trips and still not close the window.
- **Read cost across iterations.** Recompute-before-every-iteration means a full board read per
  iteration, O(items × fields). **Reported, not capped**, mirroring `0041_05` § 4; no caching, because a
  mid-run hand edit is *more* likely on a board than on a file and re-reading is what catches it.
- **A wider undetected-edit window.** The runner's own scoping ("shrinks the window to a single
  iteration; it does not close it") becomes *a single iteration plus the duration of a write group*, since
  a group is many round trips. Rule R narrows it for the merge-written collection fields and `status` and
  closes it for nothing. The count of those fields is the backend's, not this slice's: with
  `dependencyTracking: false` the three dependency collections are not tracked, so only `changeEpics`,
  `attributionWarnings`, and `runBaseline` remain — which is why this slice cites the set by name rather
  than by a number.
- **A team member moving a card mid-run.** Rule R's pre-write check catches a change to `status` or to a
  merge-written field and halts before dispatching over it; the TOCTOU window is inherited and
  acknowledged, not claimed closed. The attestation rule extends unchanged: invoking the runner is the
  user's attestation that no human is concurrently editing the board.
- **Blast-radius surprise.** Backlog writes are outside git and outside the feature branch, so discarding
  the branch does **not** undo them and the whole team sees them immediately. Mitigated by the sixth
  announcement item; it stays an announcement rather than a gate because scope is still bounded by the
  round cap and the ready set.
- **A failed `resume-done` write being read as success.** Guard 4 permits `done` only as the invocation's
  own result. Stated as a hard rule so an `uncommitted-partial` `resume-done` can never be reported as a
  finished epic.
- **Fewer surfacing paths on a backend with no dependency tracking.** With `dependencyTracking: false`
  the empty ready set can only mean "no `pending` entries remain", so **blocked-predecessor starvation is
  unreachable** and one of the two pre-existing clauses that name a lingering `in-progress` entry never
  fires. Mitigated by the fact that the surviving under-supply clause is exactly the one that fires when
  the stale entry *is* the remaining work, by the added backend-scoped listing that names it on **every**
  terminal state, by the halting invocation's own report, and by `/ptp:backlog`'s stale-`in-progress`
  Attention flag, which is backend-agnostic. Residual: a lingering entry no longer *blocks* anything on
  such a backend, so a user can keep running unrelated epics indefinitely while it sits un-reconciled —
  which is why the added listing prints on every rung rather than only on exhaustion.
- **Cross-slice drift.** Five siblings were planned concurrently and disagree on names (see *Context*).
  Tasks 1.1–1.7 are STOP-gated precondition checks, so a mismatch halts rather than producing a second,
  divergent copy of a sibling's contract.

## Impact

- **Modified (additively, plus five scoping edits):** `skills/ptp-backlog-run/SKILL.md` — the precondition
  order gains a step; the write protocol gains the per-write-point stage mapping and the three halt rules;
  the terminal-state table gains `store-write halt` and the `store-defect halt` relabel; the bucket table
  gains `take-failed`; the announcement gains a sixth item; the recomputation window is amended by one
  clause. The two **closed-count** sentences — the six-state set and the three-bucket report — are
  **scoped** to a backend with an atomic whole-document write rather than left asserting a closed count
  beside an extra row, and the skill's YAML frontmatter `description` ("the six loop-terminal states…the
  three-bucket terminal report") is scoped the same way so the discovery text cannot contradict the
  body. Three further **scoping** edits, each a noun generalized or a condition attached and each inert on
  the `local-files` path: the skill's **count of aborting preconditions** wherever it appears (the
  load-and-validate section says *two*, which the five-step order makes three) together with that section's
  pre-guard "no write to `openspec/backlog.json`" guarantee read as the resolved store; the
  convergence-decision section's "a non-converged epic is marked `blocked`", scoped to a **completed**
  WRITE 2 group; and the **file→store** / **write→write-group** reading rules in the sections whose
  pre-change text this slice carries forward.
- **Modified (additively, plus one scoping edit — the file→store reading of its mandated pre-write
  re-read, and the "both aborting preconditions" count that becomes three):**
  `skills/ptp-backlog-continue/SKILL.md` — the precondition order gains the
  preflight gate; the row-8 write's stage mapping and the *retain by planning no write* clarification;
  one hard rule about a failed `resume-done` write.
- **Modified:** `commands/backlog-run.md` and `commands/backlog-continue.md` — the precondition list and
  the citation pointers only; the argument grammar, the unwrapped-outer-session contract, the residual
  refusal, and the autonomy rules are untouched.
- **Modified:** `skills/ptp-backlog/SKILL.md` — **one clause** scoping "only a hand edit can produce this
  state" to backends with an atomic whole-document write. No rule, guard, table row, or enumeration
  changes.
- **Added:** `openspec/changes/0041_06_github-projects-runner-wiring/specs/backlog-run/spec.md` and
  `.../specs/backlog-continue/spec.md` — **twelve** MODIFIED requirements plus sixteen ADDED backend-scoped
  ones in the first (the last being the no-dependency-tracking requirement, and one of them the
  store-scope reading rule that keeps every pre-change "nothing written to `openspec/backlog.json`"
  guarantee from going vacuous), **two** MODIFIED plus six
  ADDED in the second (one of the six being the `blocked`-provenance clause). The MODIFIED set is exactly
  the set of requirements whose pre-change text is **unconditionally** false after this change, in three
  kinds: two **shape** changes (the precondition order, the announcement); two **closed-count
  enumerations** — the six-state terminal-state requirement and the three-bucket terminal-report
  requirement — whose counts, `halted` ladder priority, and `halted` entry status are stated
  unconditionally, so the seventh state and the fourth bucket cannot be introduced by ADDED requirements
  alone without archiving a self-contradictory spec; and **ten store-genericity / consequence
  carry-forwards** — the load-and-validate gate (which also counts *two* aborting preconditions and rests
  its stricter posture on a `dependsOn` graph), the recomputation requirement (the whole-file no-locking
  window and the promotion worked example), the runner's two-write write-back protocol and
  `/ptp:backlog-continue`'s target-selection and bare-flow requirements (each naming
  `openspec/backlog.json`, the whole-file IO protocol, or a durable **write** that is a write **group**
  here), the non-convergence requirement (whose unconditional "SHALL be marked `blocked`" is false
  exactly when the settle write group does not complete), the `rounds:{count}` token (whose "counting epics
  **started**" would leave an attempted-but-incomplete take outside the counting rule), the
  no-fan-out requirement (whose structural ground rests partly on dependency edges that have no referent
  here), the ready-set-consumption requirement (whose antichain reading note reasons over unmet
  edges), and the README requirement (which obliges the catalog entry to promise **dependency order**). See `design.md` § 6.
- **Modified:** `README.md` (quick reference), `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` (patch version bump).
- **Not modified:** the resolved backend's read and write path skills, `ptp-parallel-fanout`,
  `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, `ptp-agent-roles`, `ptp-change-selector`,
  `ptp-telemetry`, `commands/backlog.md`, `commands/backlog-add.md`, `commands/backlog-edit.md`,
  `agents/`, `workflows/`.
- **No schema change, no new config key, no new store operation, no new command, no new token.**

## Success criteria

1. Every one of the four write points has its **stage mapping stated exactly once**, and each names its
   Rule W stage-W3 payload fields and whether it has a stage-W4 commit at all.
2. WRITE 1's absence of a commit stage is stated explicitly, and the halt-before-WRITE-2 rule is written
   as a **requirement**, not a recommendation.
3. The partially-landed-WRITE-1 shape is shown to reach a resuming `/ptp:backlog-run` through **existing**
   clauses — the `pending`-only ready set, under-supply's un-reconciled clause on every backend, and
   blocked-predecessor starvation's statuses where the backend tracks dependencies — plus the one added
   backend-scoped listing, with **no new recovery machinery added** and the § 2.3 residual recorded.
   Every citation of a starvation state is marked `dependencyTracking: true`-only.
4. A desk-simulated failure at each dispatch of each of the four write groups yields the correct terminal
   state, the correct bucket, the entry's **actual** status, and a repair path; **no** case yields `done`
   or `blocked` on a non-`complete` group, and **no** case yields `committed-partial`.
5. `store-write halt` is at rung 0 with the reason recorded (the `halted` bucket asserts `blocked`), and
   its report names the non-convergence when one applies.
6. `take-failed` is defined, mutually exclusive with `halted`, and shown not to fit any of the three
   existing buckets.
7. The precondition order is a **five**-step list with the preflight as step 3, all three aborting steps
   before the branch guard, and `read-only` STOPping in both commands.
8. The blast-radius announcement has **six** items, the sixth naming the shared board, immediacy,
   outside-git, and not-undone-by-discarding-the-branch.
9. The recovery machinery — stale definition, change-prefix set, additive reconciliation, the gate, the
   availability table, the dispositions, every-settling-edit-clears-`runBaseline`, never-yields-`done` —
   appears **only** as citations to `0041_02`/`ptp-backlog`, with **zero** restated copies in this slice's
   output, and each citation is labelled **generic** or **`dependencyTracking: true`-only** so a reader
   cannot mistake a dependency rule for one that applies to a GitHub-Projects backlog.
   - **And no dependency claim survives anywhere:** no artifact of this slice asserts that a
     GitHub-Projects-backed backlog tracks `dependsOn`, `dependencyEvidence`, or `dependencyRejected`, or
     that the runner filters its take by a dependency graph on such a backend. The take step resolves to
     the next `pending` entry in ascending `BK-NNNN` order, and both starvation states are stated as
     unreachable there.
10. No-fan-out, per-epic `parallel.mode`, and no-commit/no-archive are each **confirmed** in text, with
    the no-fan-out ground extended and the announcement's meaning corrected.
11. `git diff skills/ptp-backlog/SKILL.md` is **one clause**; the guards, the transition table, the
    availability table, and every enumeration are byte-identical.
12. With `backlog.system` unset or `local-files`, both commands' behavior is byte-identical to today, and
    the only textual difference in their output is the announcement's sixth item naming that system — every
    other line, decision, refusal, terminal state, and bucket is unchanged.
13. `npx -y openspec validate 0041_06_github-projects-runner-wiring --strict` passes.
14. The two existing **closed-count** requirements — "exactly one of the **six**" terminal states (with
    its "SHALL enumerate all six" instruction and `halted`'s unqualified "full stop") and "exactly three
    buckets" (with the `halted` row's `blocked` entry status) — are carried forward **MODIFIED**, with
    their counts, ladder ordering, table rows, and that status cell made backend-conditional and nothing
    else changed, so the archived spec never asserts a closed count alongside an extra member. The
    substance of `store-write halt` and `take-failed` stays in the ADDED requirements and is not
    duplicated into the carry-forward.
15. **No existing requirement of either capability is left unconditionally false by an ADDED
    requirement.** A sweep over both pre-change specs finds every requirement whose text names
    `openspec/backlog.json`, the whole-file IO protocol, a durable **write** that is a write group here, a
    `dependsOn` graph that has no referent under `dependencyTracking: false`, a count of aborting
    preconditions, or a `blocked` marking that a failed settle group does not produce — and each one is in
    the MODIFIED set with a verbatim carry-forward plus a reading rule or a backend condition, never
    "repaired" by an ADDED requirement alone.

## Source

Autonomous-mode `superpowers:brainstorming` output at
`openspec/changes/0041_06_github-projects-runner-wiring/brainstorm.md`, then
`superpowers:writing-plans` feeding `tasks.md`. Planned inline as beat-3 member of
`/ptp:plan-multiple` on branch `ptp/backlog-github-projects`.

Contract sources, read in full: `skills/ptp-backlog-run/SKILL.md` (the `rounds:` token, the unwrapped
execution contract, the precondition order, the load-and-validate gate, recomputation, the six terminal
states and their ladder, the blast-radius announcement, the three-write protocol, the convergence
decision, the crash-shape table, the terminal report and its buckets, no-fan-out, the v2 seam) and
`skills/ptp-backlog-continue/SKILL.md` (target selection, the invocation-shape split, the bare and
issue-text flows, the row-8 write under guard 4, the four report shapes). Plus
`skills/ptp-backlog/SKILL.md` § *Schema (v1)* (the canonical thirteen-field order), § *Status transitions
and their guards* (the eight rows and guards 1–4), and § *Recovery and reconciliation* in full.

Sibling designs read directly rather than assumed:
`openspec/changes/0041_02_backlog-store-abstraction/design.md` (the two primitives, the four operations,
the closed six-write-point table, the resolution seam, and § 6.3's decision to keep the change-prefix set
in the storage-independent core) and `openspec/changes/0041_05_github-projects-write-path/design.md`
(Rule W's four stages, the `status`-last derivation table, the status-commit invariant and its backstop
refusal, Rule R's two re-reads, the journal's five outcomes and four verdicts, the re-run asymmetry, and
§ 8's promise that this slice is *provided* those primitives). `0041_01`'s proposal fixes the
`backlog.system` enum; `0041_03`'s design fixes the preflight verdict record; `0041_04`'s design fixes
the read path, the capability-placement precedent, and § 6.3's named seams.

Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch,
0041_04_github-projects-read-path, 0041_05_github-projects-write-path,
0041_06_github-projects-runner-wiring. This slice depends on 0041_05_github-projects-write-path.
