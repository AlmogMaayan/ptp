# Brainstorm — 0034_02_plan-multiple-fanout

Autonomous brainstorm (run inline from `/ptp:plan` under `/ptp:plan-multiple` step 5; **no clarifying
questions asked** — judgement calls tagged **[ASSUMPTION]** and repeated in *Assumptions*). Scope is
slice 2 of epic 0034 only.

## Source

- Epic brainstorm (converged, dual-reviewed): `openspec/brainstorms/0033_01_parallel-fast-delivery-brainstorm.md`
  — Option A ⭐, specifically the three-beat restructure of `/ptp:plan-multiple`.
- Sibling slice already planned: `openspec/changes/0034_01_parallel-fanout-contract/` — defines
  `ptp-parallel-fanout` (four safety conditions, cap/batching, aggregation, join-then-gate), the
  `parallel.mode` / `parallel.maxConcurrency` config keys, the `parallel:on|off` token grammar, and
  the `run-at-model` sequencing amendment. **This slice consumes that contract; it does not redefine
  any part of it.**

## The slice's question

`commands/plan-multiple.md` today spawns exactly one `opus.high` subagent that runs steps 2-6, and
inside that subagent step 5 loops `N × ptp:plan` **inline and sequentially** (lines 46-62, 87-94).
The loop is mandated to stay inline because of the one-level Agent nesting rule: the subagent cannot
spawn, so per-slice planning cannot fan out from where it currently lives.

So the question is: **how does `/ptp:plan-multiple` get its per-slice planning into a place that
*can* fan out, without breaking the nesting rule, the branch guard, the guaranteed-abort STOP, or
the fallback-to-single-plan path?**

## Current structure and the constraint that shapes the answer

```
outer session:  branch guard (once)  +  epic allocation  +  step 1 gather-and-gate (STOP lives here)
      |
      +-- ONE opus.high subagent  ->  steps 2,3,4,5,6
                                        step 5 = inline loop: plan(s1); plan(s2); plan(s3); ...
```

The subagent is level 1. Anything it spawns is level 2 — forbidden. Therefore the per-slice runs
must be lifted **out** of the subagent and back into the outer session, which is the only place that
can legitimately spawn N concurrent members. The epic brainstorm names this the *three-beat
restructure*:

```
beat 1  outer session:  branch guard + epic allocation + step 1 gather-and-gate   [unchanged]
beat 2  ONE opus.high subagent:  steps 2,3,4  ->  returns the ordered slice list (structured output)
beat 3  outer session:  fan out N members (one per slice), join, verify cross-refs, report (step 6)
```

Each beat-3 member **is** one `ptp-run-at-model` main run: the outer session spawns it directly at
the slice's target with the effort directive injected, and the member runs `/ptp:plan`'s steps 2-6
**inline in its own context**. The member never spawns again. Exactly one Agent level is consumed per
member, the one-main-run-per-invocation rule holds per member, and only the *sequencing* of those
invocations changes — which is exactly the relaxation slice `0034_01` amended into the `run-at-model`
spec.

**[ASSUMPTION]** Plan for the restructure shape regardless of whether Agent nesting turns out to be
permitted in practice (epic brainstorm Assumption 2 and its "spike" section). The restructure works
under either answer; "nesting works, so beat 2 could fan out from inside itself" is an optimization
to discover later, never a blocker for this slice.

## Options considered

### Option 1 — Three-beat restructure, outer-session fan-out ⭐ recommended

Exactly as above. Beat 2 returns a machine-parseable slice list; beat 3 fans out, joins, verifies,
reports.

- **Speedup:** an epic of N slices collapses from N × `/ptp:plan` to ≈ 1 × `/ptp:plan` plus the
  decompose beat. `/ptp:plan` at `opus.high` is the most expensive repeated stage in ptp, so this is
  the largest safe win available.
- **Safety:** all four conditions hold structurally — per-slice `openspec/changes/<id>/` folders with
  **ids pre-allocated in beat 2** are disjoint by construction; the branch guard ran once in beat 1
  so every member hits only the no-op path; beat 3 sorts by ascending change id; beat 3 joins before
  it verifies or reports.
- **Blast radius:** `commands/plan-multiple.md` and `openspec/specs/plan-multiple/spec.md`. No other
  command, no source-writing stage.
- **Reversibility:** excellent. With `parallel.mode` off (the shipped default) beat 3 runs its members
  serially — the same work in the same order — so the serial path is a **live code path**, not a
  claim.
- **Cost:** the restructure is a real edit even when parallelism is off, because beats 2 and 3 must
  be split apart regardless. That is the honest price of the nesting rule.

### Option 2 — Keep the single subagent and fan out from inside it

Leave the command's shape alone; have the step-5 loop spawn N Agent-tool subagents.

- **Pro:** a tiny diff — one paragraph in step 5.
- **Con:** it requires level-2 nesting, which `skills/ptp-run-at-model/SKILL.md` and
  `skills/ptp-branch-guard/SKILL.md` both forbid, and which `commands/plan-multiple.md:57-62`
  *explicitly* pre-empts ("Do **not** 'fix' it by converting any per-slice plan into a nested
  Agent/Workflow spawn"). Shipping it would contradict a rule the file states in its own body.
- **Verdict:** rejected. If a later spike proves nesting works, this becomes a legitimate
  *simplification* of Option 1 — but it cannot be the basis of the design today.

### Option 3 — Move the per-slice loop into a Workflow script (`workflows/*.js`) and use `Promise.all`

- **Pro:** workflows already have an injected `agent()`; `workflows/ptp-full-apply.js` is the
  precedent for driving multiple agents.
- **Con:** whether the workflow sandbox tolerates *concurrent* `agent()` calls is **unverified** —
  every ptp workflow to date awaits them one at a time. It also moves high-judgment planning logic
  out of prose and into a script, adds a new packaging surface (`.gitattributes` LF pin,
  `ptp-workflow-cache-heal` CRLF glob), and makes the serial fallback a second code path rather than
  the same one.
- **Verdict:** rejected — speculative premise, larger surface, worse fallback story.

## Design of the recommended option

### Beat 1 (outer session) — unchanged, plus token parsing

Branch guard once; epic allocation via `ptp-change-selector` §4; step 1 gather-and-gate including the
guaranteed-abort "implementation already started" STOP. All of this already lives in the outer
session precisely because a guaranteed abort must never spawn — that reasoning is unchanged and
strengthened (now it must never *fan out*, which multiplies the cost of getting it wrong).

Added: parse and strip the `parallel:on|off` token per the `ptp-parallel-fanout` contract, alongside
the `fast:` switch this command already recognizes. Strip-before-use ordering is inherited: parse
**before** the change-id/request classification and **before** any branch-name derivation, so an
invalid token refuses before a branch is cut. **[ASSUMPTION]** `/ptp:plan-multiple` does *not* gain
the `model:` token in this slice — that token is opt-in per command and unrelated to fan-out.

### Beat 2 (one `opus.high` subagent) — steps 2, 3, 4 and a structured return

Unchanged in content: the autonomous decompose brainstorm, the split-or-fall-back decision, and the
preserve-then-delete of the monolith. Changed in **contract**: it now ends by returning the ordered
slice list as structured output rather than continuing into step 5.

Return shape — **[ASSUMPTION]** a single fenced block, one line per slice, pipe-delimited, because it
must survive being relayed back as subagent prose:

```
PLAN-MULTIPLE-SLICES
XXXX_01_<desc> | depends: - | scope: <one paragraph, single line>
XXXX_02_<desc> | depends: XXXX_01_<desc> | scope: <…>
```

or, when step 3 decides not to split:

```
PLAN-MULTIPLE-FALLBACK
<the id or request to pass to a single /ptp:plan>
```

The outer session treats an unparseable or empty return as a **refusal**, not as "zero slices" —
silently proceeding with no members would look like success while having planned nothing.

Beat 2 keeps the deletion (a write) because it is a single serial subagent; nothing about deletion
benefits from fan-out, and doing it before ids are handed out keeps the monolith's folder from
colliding with anything.

### Beat 3 (outer session) — fan out, join, verify, report

1. **Assert the four conditions** (per `ptp-parallel-fanout`), stated explicitly in the command so a
   reader can check them:
   - *disjoint writes*: each member writes only `openspec/changes/<its own pre-allocated id>/`;
   - *no git in members*: the guard ran in beat 1; members reach only the no-op path;
   - *order-independent aggregation*: results sorted by ascending change id before reporting;
   - *join-then-gate*: verification and reporting happen only after every member has returned.
2. **Resolve the effective decision**: valid `parallel:` token, else resolved `parallel.mode`. If
   `off`, or if any condition fails, run the members **serially in ascending story order** — today's
   behavior exactly.
3. **Fan out**, capped by `parallel.maxConcurrency`, batching per the contract. Each member is spawned
   directly at the slice's target with the effort directive injected, and its prompt MUST carry:
   *you are already the `ptp-run-at-model` main run for this slice — run `/ptp:plan`'s steps 2-6
   inline in your own context; do NOT invoke `ptp-run-at-model`; do NOT spawn any Agent or Workflow;
   your branch guard is a no-op.* **[ASSUMPTION]** Members run at `opus.high` — the target
   `/ptp:plan` states for its own steps 2-6 — because a slice's `effort.md` does not exist yet at
   planning time (that is an apply-stage input).
4. **Join** every member (including failures — a failed member is recorded, never dropped).
5. **Verify cross-references** serially in the outer session: read each slice's `proposal.md`,
   confirm the split cross-reference line, append it if missing. This is cheap I/O and keeps the one
   sanctioned proposal-edit exception in one place.
6. **Report** (step 6) sorted by ascending change id, including any member failures, and never
   invoking `/ptp:apply`.

### What stays exactly as it is

The hard rules block, the fallback-to-single-`/ptp:plan` path, the no-umbrella-doc rule, the
preserve-then-delete ordering, the autonomous no-questions contract, and the never-chain-`/ptp:apply`
rule. This slice changes *where* work runs and *whether it overlaps* — not *what* the command decides.

## Risks

- **Beat 2 → beat 3 handoff is now a parsing boundary.** Previously the slice list stayed in one
  agent's head. Mitigated by a strict fenced format, an explicit sentinel line, and treating an
  unparseable return as a refusal.
- **Loss of implicit ordering feedback.** Serially, slice 2's `/ptp:plan` could in principle have
  read slice 1's output. Epic brainstorm Assumption 5 states it never needs to (each slice is handed
  its scope + dependency notes), and the fallback if that is ever false is dependency-**wave**
  fan-out, which `ptp-parallel-fanout` already reserves.
- **N concurrent `opus.high` planning agents raise peak burn and can trip rate limits.** Bounded by
  `parallel.maxConcurrency` (default 3) and by `parallel.mode` shipping `off`.
- **Partial failure is newly possible.** Serially, a failing slice stopped the rest. Now later slices
  have already run. Join-then-gate means the report lists every member's outcome; the command must
  not present a partial success as success.
- **The restructure lands even with parallelism off**, so a bug in the beat split would regress the
  serial path too. Mitigated by keeping beat 2's and beat 3's content identical to today's steps 2-4
  and 5-6 and changing only their location and the handoff.

## Observed pre-existing defect (recorded, not fixed here)

`openspec/specs/plan-multiple/spec.md` requires the preserved brainstorm to be written to
`openspec/brainstorm/` (**singular**) and even asserts a scenario that this is deliberately distinct
from `openspec/brainstorms/` (plural), while `commands/plan-multiple.md:80-82` writes to
`openspec/brainstorms/` (plural) — and the repository's actual `openspec/brainstorms/` directory
holds the preserved files. Spec and implementation contradict each other.

**[ASSUMPTION]** This slice does **not** fix it: it is a correctness bug in brainstorm preservation,
entirely unrelated to parallelism, and folding it in would mix two unrelated changes in one review.
It is recorded here and in `proposal.md > Risks & edge cases` so it is not silently carried past a
restructure of the very file that contains it, and it warrants its own small change.

## Assumptions

1. Plan for the restructure shape regardless of whether Agent nesting is permitted; treat "nesting
   works" as a later simplification, not a blocker.
2. Beat 2 returns a fenced, sentinel-prefixed, pipe-delimited slice list; an unparseable or empty
   return is a refusal, not zero slices.
3. Beat 3's members run at `opus.high` (the target `/ptp:plan` states for its own steps 2-6), because
   no slice `effort.md` exists yet at planning time.
4. `/ptp:plan-multiple` gains `parallel:` parsing only; it does not gain the `model:` token.
5. The fallback-to-single-`/ptp:plan` path returns from beat 2 with a distinct sentinel and skips
   beat 3 entirely.
6. Beat 2 retains the monolith deletion; only per-slice planning moves out.
7. The `openspec/brainstorm` vs `openspec/brainstorms` spec/implementation contradiction is recorded
   as out of scope and left for its own change.
8. A failed member is reported, never dropped, and a partial result is never reported as success.
