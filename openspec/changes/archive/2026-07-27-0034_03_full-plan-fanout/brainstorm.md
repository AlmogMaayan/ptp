# Brainstorm — 0034_03_full-plan-fanout

Autonomous brainstorm (run inline from `/ptp:plan` under `/ptp:plan-multiple` step 5; **no clarifying
questions asked** — judgement calls tagged **[ASSUMPTION]** and repeated in *Assumptions*). Scope is
slice 3 of epic 0034 only.

## Source

- Epic brainstorm: `openspec/brainstorms/0033_01_parallel-fast-delivery-brainstorm.md` — Option A ⭐,
  the `/ptp:full-plan` step 2 fan-out and the fail-fast → join-then-gate move.
- Consumed contract: `openspec/changes/0034_01_parallel-fanout-contract/` — the four safety
  conditions, `parallel.mode` / `parallel.maxConcurrency`, the `parallel:on|off` token, and the
  `run-at-model` sequencing amendment.
- Consumed producer: `openspec/changes/0034_02_plan-multiple-fanout/` — the restructured
  `/ptp:plan-multiple` that now returns an ordered slice list as structured output
  (`PLAN-MULTIPLE-SLICES` / `PLAN-MULTIPLE-FALLBACK`).

## The slice's question

`commands/full-plan.md` step 2 runs `N × review-plan-full`, one slice at a time, and **stops after
the first non-converged slice** (line 45; restated as a hard rule at line 61 and mirrored in
`skills/ptp-full/SKILL.md` Phase A step 3 and its hard rules). Per-slice plan review is the second
`N ×` `opus.high` stage in ptp — after per-slice planning, which slice `0034_02` just parallelized —
and it is write-disjoint for the same structural reason: each `review-plan-full` edits only its own
slice's `openspec/changes/<id>/` artifacts.

So: **how does `/ptp:full-plan` (and `ptp-full` Phase A) fan out its per-slice plan reviews, and what
happens to the fail-fast STOP that fan-out makes impossible?**

## Current structure

```
full-plan outer session:
  precond 1  codex.mode  (guaranteed abort under `required`)
  precond 2  parse+strip `fast:`  (invalid -> STOP before handoff and before branch guard)
  precond 3  posture stays outer; delegated sub-steps get STRIPPED text and no `fast` input
  branch guard (once)
  step 1     invoke ptp:plan-multiple, capture the ordered id list
  step 2     for each id, in order: review-plan-full
             |-- non-green terminal state -> STOP, do not review any later slice
  step 3     report
```

`skills/ptp-full/SKILL.md` Phase A is the same flow, with the extra duty that its plan-convergence
gate also decides whether Phase B (apply) may start at all.

Two green terminal states count as converged (`BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED
(mode=…)`); two non-green ones do not (`ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`).
That four-state vocabulary is load-bearing and this slice must not disturb it.

## The three real design questions

### Q1 — Is fail-fast given up uniformly, or only on the parallel path?

This is the question the fan-out forces, and it has a genuinely non-obvious answer.

- **Uniformly** (both paths join-then-gate): one gate semantic to reason about, and the report is
  byte-identical between a serial and a parallel run — the same property slice `0034_02` guarantees
  for planning. But it *throws away real economy for nothing*: on the serial path, fail-fast is free
  and correct, and abandoning it means every later slice's `opus.high` two-phase review burns even
  though the run is already doomed.
- **Parallel path only** (serial keeps fail-fast): each path is optimal for its own physics. The
  parallel path *cannot* fail fast — later members already started — so it joins; the serial path
  can, so it does.

**[ASSUMPTION] Chosen: parallel path only.** The decisive argument is that the *gate's decision* is
identical on both paths — "enter the next stage only if **every** slice is green" — and only the
*information gathered before deciding* differs. Nothing about safety changes; only cost does. Giving
up economy on a path where it is free would be paying the fan-out's price without receiving its
benefit.

The honest cost of this choice, which must be documented rather than glossed: **the report differs
between paths.** A serial run reports slices up to and including the first non-converged one; a
parallel run reports every slice. This is a deliberate divergence from slice `0034_02`'s
byte-identical-report property — and it is *not* an inconsistency in the contract, because
`ptp-parallel-fanout`'s condition 3 requires order-independence *within* a fan-out, which the
parallel path satisfies exactly. Two different amounts of work were done, so two different reports
are correct.

### Q2 — Does `full-plan` strip the `parallel:` token, and if so how does `plan-multiple` learn the posture?

`commands/full-plan.md` precondition 3 is explicit that delegated sub-steps get **stripped** text and
**no** `fast` input — stripping plus one outer preflight is sufficient for `fast:` because the
posture is only ever *this* command's business.

`parallel:` is different: it governs **two** fan-outs — `/ptp:plan-multiple`'s own per-slice planning
(slice `0034_02`) and `/ptp:full-plan`'s per-slice reviewing (this slice). If `full-plan` strips the
token and threads nothing, then `full-plan parallel:on` would parallelize the reviews but silently
leave the planning serial, because the delegated `plan-multiple` never sees the token. That is a
surprising, hard-to-diagnose half-effect.

Options:

- **(a) Strip, then thread the resolved posture down** as an explicit input, exactly as
  `skills/ptp-full/SKILL.md` threads its resolved `fast` boolean into the workflow launch. The
  delegated `plan-multiple` accepts a pre-resolved posture and does not re-parse.
- **(b) Do not strip** — leave the token in the text so `plan-multiple` re-parses it. Rejected: it
  violates the strip-before-use rationale (a leftover token can contaminate a derived slice
  description or branch name), and it means two independent parses of one user token, so an invalid
  token could refuse in two places.

**[ASSUMPTION] Chosen: (a).** `full-plan` parses and strips once, resolves the effective decision
once, and threads the resolved boolean into the delegated `ptp:plan-multiple`. This slice therefore
also adds the small "accepts a pre-resolved parallel posture and does not re-parse when given one"
clause to `plan-multiple`'s contract — the orchestrator seam is this slice's to own, and adding it
here rather than in `0034_02` keeps `0034_02` shippable on its own.

### Q3 — What exactly does `full-plan` consume from `plan-multiple`?

Today step 1 says "Capture that ordered id list". After `0034_02`, `plan-multiple` returns a
structured `PLAN-MULTIPLE-SLICES` block (id | depends | scope) or a `PLAN-MULTIPLE-FALLBACK`
sentinel. `full-plan` SHOULD consume that structure directly — ids **and** the one-line scopes it
already needs for its report — instead of re-deriving anything from `npx openspec list`. That removes
an `npx` cold start and, more importantly, removes a place where the two commands could disagree
about the slice set.

**[ASSUMPTION]** The fallback sentinel maps to a one-element slice set, preserving today's
single-change-fallback behavior verbatim (step 1's existing bullet).

## Options considered for the fan-out itself

### Option 1 — Fan out step 2's per-slice `review-plan-full`, join, then gate ⭐ recommended

The direct application of the contract. Members are `review-plan-full` runs, one per slice, each
editing only its own slice's artifacts.

- **Speedup:** removes the second `N ×` `opus.high` stage. Combined with `0034_02`, an N-slice epic's
  entire planning phase approaches the cost of its slowest slice rather than the sum of all slices.
- **Safety:** conditions hold structurally — each `review-plan-full` writes only
  `openspec/changes/<its slice>/` (proposal/design/tasks/spec deltas plus the `reviews/` convergence
  marker); the branch guard ran once in `full-plan`'s outer session; the report sorts by change id;
  the gate applies after the join.
- **Blast radius:** `commands/full-plan.md`, `skills/ptp-full/SKILL.md` Phase A, and the
  `plan-multiple` posture-passthrough clause. Phase B, `ptp-full-apply`, `/ptp:apply` and the
  workflow are untouched.
- **Reversibility:** `parallel.mode: off` restores today's serial, fail-fast behavior exactly.

### Option 2 — Also run each slice's `review-plan-full` Phase 1 and Phase 2 concurrently

The epic brainstorm raises and then explicitly defers this ("concurrent read-only review, serial
single-writer fix … listed as a follow-on slice, not part of the recommendation"). Phase 2 today
reviews *Phase 1's fixes*; running them concurrently loses that, which is a semantic change to what
review means, not a scheduling change.

- **Verdict:** rejected, and named as out of scope. It is a different question deserving its own
  brainstorm, and folding it in would let a real semantic regression ride along with a scheduling
  change.

### Option 3 — Fan out across slices *and* pipeline planning into reviewing (start slice 1's review while slice 2 is still planning)

Maximum overlap: begin a slice's `review-plan-full` the moment its `/ptp:plan` returns.

- **Pro:** the theoretical minimum wall time.
- **Con:** it fuses `plan-multiple` and `full-plan` into one scheduler, destroying the clean
  command boundary (`full-plan` currently *chains* two commands and owns only the glue), and it makes
  the beat-2/beat-3 handoff `0034_02` just established into a streaming interface. Large increase in
  coupling for a modest marginal gain over Option 1, since the per-slice review is already the
  long pole.
- **Verdict:** rejected on coupling. Option 1 leaves it available later.

## Design of the recommended option

**Preconditions.** Unchanged order: `codex.mode` guaranteed abort first, then token parsing. The
`parallel:` parse joins the `fast:` parse in precondition 2, with the same outer-session
strip-before-use ordering and the same refuse-before-branch-guard rule. Precondition 3 is amended:
stripped text still goes down, `fast` still threads nowhere, and the **resolved parallel posture is
threaded into `ptp:plan-multiple`** as an explicit input.

**Step 1 — decompose.** Invoke `ptp:plan-multiple` with the stripped text plus the resolved parallel
posture; consume its `PLAN-MULTIPLE-SLICES` block (ids in ascending story order, with the one-line
scopes the report needs) or its `PLAN-MULTIPLE-FALLBACK` sentinel (a one-element slice set). Do not
re-derive the slice set from `openspec list`.

**Step 2 — plan-review the slices.** Assert the four conditions, resolve the effective decision, then:

- **parallel** (`on` + all conditions): fan out one `review-plan-full` per slice, capped by
  `parallel.maxConcurrency` and batched per the contract; **join every member**; then apply the
  convergence gate over the whole joined set.
- **serial** (`off`, or any condition unestablished): today's behavior, fail-fast intact — stop after
  the first non-green slice and do not review any later slice.

The gate's *decision rule* is identical on both paths and is the existing one, unchanged: every slice
must be green (`BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`); any
`ITERATION CAP REACHED` or `PHASE 2 ITERATION CAP REACHED` fails it. Only *when* the decision is made
and *how much* was run first differ.

**Step 3 — report.** Sorted by ascending change id, byte-stable with respect to member completion
order, listing every slice's scope and terminal state — and never collapsing
`PHASE 1 DONE — CODEX SKIPPED` into a plain both-phases label (an existing rule that matters more
under fan-out, where more states are visible at once). On the serial fail-fast path, the report
covers the slices actually reviewed, exactly as today.

**`skills/ptp-full/SKILL.md` Phase A.** Same three changes, plus the one that matters most: its
plan-convergence gate is what blocks Phase B. Under fan-out that gate becomes join-then-gate — and
its blocking effect is **strengthened**, not weakened, because it now sees every slice's outcome
before deciding rather than the first failure. Phase B, the workflow launch, the apply-convergence
gate, and every hard rule about never applying on a non-converged plan are untouched.

## Risks

- **Wasted tokens on the parallel path** when an early slice caps out — the acknowledged trade
  (epic brainstorm Assumption 6). Bounded by `parallel.maxConcurrency` and by `parallel.mode`
  shipping `off`.
- **Two gate behaviors to keep straight.** Mitigated by keeping the *decision rule* single-sourced
  and identical, and varying only the join point.
- **Report divergence between paths.** Documented explicitly rather than papered over.
- **Weakening the Phase-B block by accident.** The single most dangerous possible error in this
  slice. Mitigated by an explicit requirement and scenario that a non-green slice anywhere in the
  joined set prevents Phase B entirely, and by leaving Phase B's own text untouched.
- **The `reviews/` marker as a shared write.** Each `review-plan-full` writes its convergence marker
  under its **own** `openspec/changes/<id>/reviews/`, so disjointness holds; this must be stated so a
  reader does not assume a shared review store.
- **Cross-slice seam with `0034_02`.** The posture-passthrough clause is added here; if `0034_02`
  ships alone, `plan-multiple` simply parses its own token as specified — no breakage either way.

## Assumptions

1. Fail-fast is given up **only on the parallel path**; the serial path keeps it. The gate's decision
   rule is identical on both paths.
2. The report therefore differs between paths (parallel: all slices; serial: up to the first
   non-green), and this is documented as deliberate.
3. `full-plan` parses and strips `parallel:` once and **threads the resolved posture** into the
   delegated `ptp:plan-multiple`; this slice adds the matching "accepts a pre-resolved posture,
   does not re-parse" clause to `plan-multiple`.
4. `full-plan` consumes `plan-multiple`'s structured slice list (ids + one-line scopes) rather than
   re-deriving it; `PLAN-MULTIPLE-FALLBACK` maps to a one-element slice set.
5. Concurrent Phase 1 / Phase 2 *within* one `review-plan-full` stays out of scope.
6. Members run at `opus.high` — `full-plan`'s stated posture for every stage it runs.
7. Each `review-plan-full` writes only within its own slice folder, including its `reviews/` marker.
8. `ptp-full` Phase B, `ptp-full-apply`, `/ptp:apply`, and `workflows/ptp-full-apply.js` are not
   touched by this slice in any way.
