# 0034_03_full-plan-fanout

## Why

Per-slice plan review is the second `N ×` `opus.high` stage in ptp's planning phase, and it is
write-disjoint for the same structural reason per-slice planning is — yet `/ptp:full-plan` still runs
it one slice at a time. This slice fans it out under the `ptp-parallel-fanout` contract and moves the
convergence gate from fail-fast to join-then-gate on the parallel path, without weakening the rule
that no code is applied from a plan that did not converge.

## What Changes

- Fan out `/ptp:full-plan` step 2's per-slice `review-plan-full` runs concurrently under
  `ptp-parallel-fanout`, capped by `parallel.maxConcurrency`, and apply the same change to
  `skills/ptp-full/SKILL.md` Phase A.
- Replace fail-fast with **join-then-gate on the parallel path only**: join every slice's plan
  review, run a bounded post-join cross-slice recheck, then apply the convergence gate over the whole
  joined set. The serial path keeps today's fail-fast STOP, because fail-fast is free and correct
  there.
- Add that **post-join cross-slice recheck** to the parallel path: fan-out removes the serial path's
  incidental guarantee that a dependent slice is reviewed *after* its dependencies were fixed, so any
  slice whose concurrently-running dependency received inline fixes gets one further
  `review-plan-full` pass before the gate. The recheck is a single **ascending walk** and is
  therefore transitive — a recheck that itself applies fixes marks its slice dirty for the slices
  later in the walk — which terminates in one pass because `0034_02` guarantees strictly ascending
  ids with no forward dependencies. Per-slice greenness alone is no longer treated as evidence that
  the slice set is mutually coherent.
- Parse and strip `parallel:` in `commands/full.md` too, threading the resolved posture into
  `ptp-full` and from Phase A into `plan-multiple` — because Phase A forwards `$ARGUMENTS` to
  `plan-multiple`, which parses the token itself, so leaving `/ptp:full` unaware would reproduce the
  half-effect this change exists to prevent. Phase B receives no parallel input.
- Keep the convergence gate's **decision rule identical on both paths** — every slice must be green
  (`BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`); any `ITERATION CAP REACHED` or
  `PHASE 2 ITERATION CAP REACHED` fails it and, in `/ptp:full`, prevents Phase B entirely.
- Parse and strip `parallel:on|off` in `/ptp:full-plan`'s outer session alongside `fast:`, and
  **thread the resolved parallel posture into the delegated `/ptp:plan-multiple`** so one token
  governs both fan-outs; carry the matching "accepts a pre-resolved posture, does not re-parse" rule
  as a **`MODIFIED`** delta over `0034_02`'s fan-out requirement, giving `plan-multiple` a single
  three-level precedence (supplied posture, then token, then `parallel.mode`) rather than two
  competing resolution rules after aggregation.
- Consume `/ptp:plan-multiple`'s **step-6 report** (ids plus one-line scopes, sorted by ascending
  change id) instead of re-deriving the slice set, and add the matching "the report exposes ids and
  scopes to an orchestrating caller" clause to `plan-multiple`'s contract. The
  `PLAN-MULTIPLE-SLICES` / `PLAN-MULTIPLE-FALLBACK` sentinels stay `0034_02`'s **internal**
  beat-2 → beat-3 handoff and are not parsed by `full-plan`.
- Emit a plan-review report sorted by ascending change id, byte-stable with respect to member
  completion order, listing every reviewed slice's terminal state without collapsing a mode-skipped
  slice into a plain both-phases label.

## Context

`commands/full-plan.md` step 2 loops `review-plan-full` over the captured slice ids and, on the first
non-green terminal state, STOPs without reviewing any later slice (line 45, restated as a hard rule
at line 61). `skills/ptp-full/SKILL.md` Phase A step 3 mirrors that logic and carries the extra duty
that its plan-convergence gate is what decides whether Phase B — the apply phase — may start at all.

Each per-slice `review-plan-full` edits only that slice's `proposal.md` / `design.md` / `tasks.md` /
spec deltas and writes its convergence marker under that slice's own
`openspec/changes/<id>/reviews/` (telemetry ledger appends being `0034_01`'s closed shared-store
exception). The runs are therefore write-disjoint by construction, exactly like
the per-slice `/ptp:plan` runs that slice `0034_02` parallelized. The only thing standing between
them and concurrency is the fail-fast STOP, which is an economy mechanism rather than a safety one:
its purpose is to avoid spending tokens on later slices once the run is doomed, not to prevent
anything unsafe.

Slice `0034_01` supplied the contract (four safety conditions, `parallel.mode` /
`parallel.maxConcurrency`, the `parallel:` token, the `run-at-model` amendment) and slice `0034_02`
supplied both the first consumer and the deterministic step-6 report this command should consume. Nothing
in the planning phase's second `N ×` stage uses either yet.

## Source

Part of splitting the parallel/fast-delivery request into slices `0034_01_parallel-fanout-contract`,
`0034_02_plan-multiple-fanout`, `0034_03_full-plan-fanout`, and `0034_04_latency-non-parallel-pass`.
This slice depends on `0034_01_parallel-fanout-contract` and `0034_02_plan-multiple-fanout`.

- Slice brainstorm: `openspec/changes/0034_03_full-plan-fanout/brainstorm.md`
- Epic brainstorm (Option A; the `full-plan` fan-out and the join-then-gate move):
  `openspec/brainstorms/0033_01_parallel-fast-delivery-brainstorm.md`
- Consumed: `openspec/changes/0034_01_parallel-fanout-contract/`,
  `openspec/changes/0034_02_plan-multiple-fanout/`

## Goals

- With `parallel.mode` on and all four safety conditions established, `/ptp:full-plan` runs its
  per-slice `review-plan-full` members concurrently, capped by `parallel.maxConcurrency`, and applies
  the convergence gate only after every member has returned.
- With `parallel.mode` off — the shipped default — or with any condition unestablished,
  `/ptp:full-plan` behaves exactly as it does today, including the fail-fast STOP after the first
  non-green slice.
- The convergence gate's decision is the same on both paths: every slice green ⇒ pass; any non-green
  slice ⇒ fail, and in `/ptp:full` Phase B is not entered.
- One `parallel:on|off` token governs both the decompose fan-out and the review fan-out: it is parsed
  and stripped once in `/ptp:full-plan`'s outer session, and the resolved posture is threaded into
  the delegated `/ptp:plan-multiple`.
- `/ptp:full-plan` obtains its slice ids and one-line scopes from `/ptp:plan-multiple`'s structured
  return, with no `openspec list` re-derivation and no possibility of the two commands disagreeing
  about the slice set.
- The plan-review report is sorted by ascending change id and is byte-stable with respect to member
  completion order, and a mode-skipped slice remains visibly distinct from a both-phases slice.

## Non-goals

- `/ptp:plan-multiple`'s own three-beat restructure — slice `0034_02`.
- Anything in the apply phase: `skills/ptp-full/SKILL.md` Phase B, `ptp-full-apply`, `/ptp:apply`, and
  `workflows/ptp-full-apply.js` remain strictly serial and are not edited.
- Running a single slice's `review-plan-full` Phase 1 and Phase 2 concurrently. Phase 2 reviews
  Phase 1's fixes; making them concurrent changes what review means. The epic brainstorm defers this
  to its own future brainstorm and so does this slice.
- Changing the four-state terminal vocabulary (`BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED`,
  `ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`) or the `codex.mode` gate semantics.
- Flipping the `parallel.mode` default to `on`.
- Implementing `0034_01`'s reserved dependency-wave fan-out, which would remove the need for the
  post-join recheck.
- Threading the parallel posture into `ptp-full` Phase B or anywhere in the apply phase.
- Redefining any part of the `ptp-parallel-fanout` contract.
- The non-parallel latency techniques — slice `0034_04`.
- Pipelining planning into reviewing (starting a slice's review before all slices are planned).

## Alternatives considered

**Give up fail-fast uniformly on both paths.** One gate semantic instead of two, and the report would
be byte-identical between a serial and a parallel run — the same property slice `0034_02`
guarantees. Rejected because it pays the fan-out's cost on a path that receives none of its benefit:
on the serial path fail-fast is free and correct, so abandoning it means every later slice's
`opus.high` two-phase review burns even though the run is already doomed. The decisive observation is
that the gate's *decision rule* is identical either way — "every slice must be green" — and only the
information gathered before deciding differs. Risk: none to safety, real to cost; effort: slightly
lower; reversibility: equal; blast radius: equal. The accepted price of the chosen option is that the
report differs between paths, which is documented rather than glossed.

**Run each slice's `review-plan-full` Phase 1 and Phase 2 concurrently as well.** The largest
remaining overlap inside the planning phase. Rejected as a semantic change disguised as a scheduling
change: Phase 2 today reviews *Phase 1's fixes*, so concurrency loses the very property that makes
the two-phase loop meaningful. The epic brainstorm raises it and explicitly defers it to its own
brainstorm. Risk: high (silent review-quality regression); effort: moderate; reversibility: poor once
users rely on the faster loop; blast radius: every `-full` reviewer, not just plan review.

**Pipeline planning into reviewing — start a slice's `review-plan-full` as soon as its `/ptp:plan`
returns.** The theoretical minimum wall time. Rejected on coupling: it fuses `/ptp:plan-multiple` and
`/ptp:full-plan` into a single scheduler, destroys the clean command boundary (`full-plan` currently
*chains* two commands and owns only the glue), and turns the beat-2/beat-3 handoff that `0034_02`
just established into a streaming interface. The marginal gain over the chosen option is modest
because per-slice review is already the long pole. Risk: high; effort: high; reversibility: poor;
blast radius: both commands plus the handoff contract. The chosen option leaves it available later.

## Design

**Preconditions (`commands/full-plan.md`).** Order is unchanged: the `codex.mode` guaranteed abort
first, then token parsing. The `parallel:` parse joins `fast:` in precondition 2, using the same
outer-session strip-before-use ordering and the same refuse-before-the-branch-guard rule; the grammar
is cited to `ptp-parallel-fanout`, never restated. Precondition 3 is amended: delegated sub-steps
still receive stripped text, `fast` still threads nowhere, and the **resolved parallel posture is
threaded into `ptp:plan-multiple`** as an explicit input. This is what keeps one user token from
producing a half-effect — without it, `full-plan parallel:on` would parallelize the reviews while
silently leaving the decompose's per-slice planning serial. The delegated `plan-multiple` accepts the
pre-resolved posture and does not re-parse; a pre-resolved posture and a token can never both be
present, because the token was stripped upstream.

**Step 1 — decompose.** Invoke `ptp:plan-multiple` with the stripped text plus the resolved posture.
Consume its **step-6 report** — ids in ascending change id order together with the one-line scopes
the plan-review report already needs. Its single-change-fallback report names one id, which maps to a
one-element slice set and preserves today's fallback behavior verbatim. A refusal, or any slice
reported as failed or cross-reference-unverified, stops the run before step 2. Do not re-derive the
slice set from `npx openspec list`, and do not parse `PLAN-MULTIPLE-SLICES` /
`PLAN-MULTIPLE-FALLBACK` — those are `plan-multiple`'s internal beat-2 → beat-3 handoff, not its
return to a caller.

**Step 2 — plan-review the slices.** Assert the four `ptp-parallel-fanout` conditions and name where
each is established: each `review-plan-full` writes only within its own
`openspec/changes/<id>/` (artifacts **and** the `reviews/` convergence marker), with telemetry-store
appends covered by `0034_01`'s closed exception; the branch guard ran once in this command's outer
session; results are sorted by ascending change id; the gate is applied after the join. Each member
is exactly one `ptp-run-at-model` main run at `opus.high` and starts no further main run — the
per-direction mechanism is `0034_01`'s `run-at-model` amendment, cited rather than restated. Then
resolve the effective decision and take one of two paths:

- **Parallel** (`on` and all conditions hold): fan out one `review-plan-full` member per slice at the
  `opus.high` target, capped by `parallel.maxConcurrency` and batched per the contract; join **every**
  member, recording failures rather than dropping them; then apply the convergence gate over the
  whole joined set.
- **Serial** (`off`, or any condition unestablished): today's behavior unchanged — review in
  ascending story order and STOP after the first non-green slice without reviewing any later one.

**The gate.** Its decision rule is single-sourced and identical on both paths: pass only if every
slice reached `BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`; any
`ITERATION CAP REACHED` or `PHASE 2 ITERATION CAP REACHED` fails it. Only the join point moves — and
on the parallel path the bounded cross-slice recheck runs between the join and the gate. In
`skills/ptp-full/SKILL.md` Phase A this gate additionally blocks Phase B, and under fan-out its
blocking effect is **strengthened** rather than weakened: it now sees every slice's outcome before
deciding, instead of only the first failure.

**Step 3 — report.** Sorted by ascending change id, byte-stable with respect to completion order,
listing every reviewed slice's one-line scope and terminal state, never collapsing
`PHASE 1 DONE — CODEX SKIPPED` into a plain both-phases label. On the serial fail-fast path the
report covers the slices actually reviewed, exactly as today.

**Untouched.** `skills/ptp-full/SKILL.md` Phase B, the workflow launch, the apply-convergence gate,
the `codex.mode` decision contract, the four-state terminal vocabulary, and every hard rule about
never applying code from a non-converged plan and never archiving or auto-committing.

## Risks & edge cases

- **Wasted tokens on the parallel path** when an early slice caps out and later members are already
  running. This is the acknowledged trade (epic brainstorm Assumption 6), bounded by
  `parallel.maxConcurrency` and by `parallel.mode` shipping `off`.
- **Two gate behaviors to keep straight.** Mitigated by keeping the decision rule identical and
  single-sourced, and varying only the join point.
- **Report divergence between paths** — parallel reports every slice, serial reports up to the first
  non-green slice. Deliberate and documented; the two runs did different amounts of work, so
  identical reports would be the wrong outcome. This is a conscious divergence from slice `0034_02`'s
  byte-identical-report property, where every member always runs.
- **Accidentally weakening the Phase-B block** — the most dangerous possible error here. Mitigated by
  an explicit requirement and scenario that a non-green slice anywhere in the joined set prevents
  Phase B entirely, and by leaving Phase B's own text untouched.
- **Shared-write misconception about the `reviews/` marker.** Each `review-plan-full` writes its
  marker under its own slice folder, so disjointness holds; stated explicitly so no reader assumes a
  shared review store.
- **Single-slice and fallback sets.** A one-element slice set makes fan-out degenerate to one member,
  which is the serial path; `plan-multiple`'s single-change-fallback report behaves exactly as
  today's fallback.
- **Cross-slice coherence, the one property fan-out actually costs.** Condition 1 governs writes and
  holds — no member can corrupt another's artifacts. But a plan review *reads* its dependency slices,
  and the serial path incidentally guaranteed a dependent slice was reviewed after its dependencies
  were fixed. Fan-out destroys that ordering, so per-slice greenness stops being evidence that the
  slice set is coherent. Mitigated by the bounded post-join cross-slice recheck (one further pass per
  affected dependent, before the gate), not by asserting the risk away. `0034_01`'s reserved
  dependency-wave variant is the eventual structural remedy.
- **A member that fails or refuses** (as distinct from capping out) is recorded in the join and
  reported; the run is not reported as successful, and the gate fails.
- **`codex.mode=required` with `codex` missing** still aborts up front, before any fan-out — the
  guaranteed abort precedes token parsing and is unchanged, which matters more under fan-out because
  a wrong spawn now multiplies.
- **Cross-slice seam:** if `0034_02` ships without this slice, `plan-multiple` simply parses its own
  token as specified; if this slice ships after it, the pre-resolved posture takes precedence. Neither
  order breaks.

## Impact

- **Spec capabilities:** `plan-multiple`
  (`openspec/changes/0034_03_full-plan-fanout/specs/plan-multiple/spec.md`) gains the pre-resolved
  posture passthrough (as a `MODIFIED` delta over `0034_02`'s fan-out requirement) and the
  caller-facing "report exposes ids and scopes" clause (`ADDED`) — both implemented
  in `commands/plan-multiple.md`; `run-at-model` and `parallel-fanout` are consumed as defined by
  `0034_01`, not modified. No capability governing the apply phase is touched.
- **Backwards compatibility:** preserved at the default. `parallel.mode` ships `off`, under which
  `/ptp:full-plan` and `ptp-full` Phase A behave exactly as before, fail-fast included.
- **Files:** `commands/full-plan.md`, `skills/ptp-full/SKILL.md` (Phase A and its Inputs table),
  `commands/full.md` (token parse + posture threading only), and `commands/plan-multiple.md` (two
  clauses only).
- **Docs:** README version-history entry; the `parallel.mode` subsection gains `/ptp:full-plan` and
  `/ptp:full` Phase A as consumers, and the `parallel:` token gains `/ptp:full` as an accepting
  entrypoint.
- **Telemetry:** no change. Concurrent members bracket their own ledger runs using the protocol
  verified concurrent-safe in `0034_01`.
- **Migration:** none.

## Success criteria

- `commands/full-plan.md` and `skills/ptp-full/SKILL.md` Phase A describe both paths, with
  join-then-gate on the parallel path and fail-fast retained on the serial path.
- The convergence gate's decision rule appears once and is identical on both paths; a non-green slice
  anywhere in the joined set prevents `/ptp:full` from entering Phase B.
- On the parallel path, a slice whose dependency received inline fixes during the fan-out gets one
  post-join `review-plan-full` pass before the gate runs, and that pass is named in the report; the
  serial path runs no recheck.
- `/ptp:full <request> parallel:on` fans out both plan-phase stages: the token is parsed and stripped
  once in `commands/full.md`, the posture reaches `plan-multiple` through Phase A, and Phase B still
  receives no parallel input.
- The post-join recheck is transitive: an `A → B → C` chain in which a fix to `A` causes `B`'s recheck
  to apply fixes results in `C` being rechecked too, with each slice rechecked at most once.
- A `parallel:on` token supplied to `/ptp:full-plan` results in both the decompose's per-slice
  planning and the per-slice reviewing running in parallel — not one without the other — whenever
  each stage's own four safety conditions hold; if a stage cannot establish them it runs serially,
  and the token never overrides that.
- `/ptp:full-plan` obtains slice ids and scopes from `/ptp:plan-multiple`'s step-6 report, with no
  `openspec list` call used to derive the slice set and no parsing of the internal
  `PLAN-MULTIPLE-*` beat sentinels.
- `commands/plan-multiple.md` carries both new clauses this slice adds to the `plan-multiple`
  capability: it accepts a pre-resolved parallel posture instead of re-parsing, and its step-6 report
  exposes each slice's id and one-line scope to an orchestrating caller.
- With no `parallel` config and no token, `/ptp:full-plan` produces the same reviews, the same STOP
  behavior, and the same report as before this change.
- A parallel run's report is sorted by ascending change id and is byte-stable across repeated runs
  with different member completion orders.
- `skills/ptp-full/SKILL.md` Phase B, `skills/ptp-full-apply/SKILL.md`, `commands/apply.md`, and
  `workflows/ptp-full-apply.js` are unchanged by this slice.
- `npx -y openspec validate 0034_03_full-plan-fanout --strict` passes.
