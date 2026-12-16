# Brainstorm — 0033_01_parallel-fast-delivery

Autonomous brainstorm (run from `/ptp:brainstorm-full` Phase A; **no clarifying questions were
asked** — every judgement call is tagged **[ASSUMPTION]** and listed again in *Assumptions* at the
end). Target repo is the `ptp` plugin itself, so "the codebase" here means `commands/`, `skills/`,
`workflows/`, and `agents/`.

## The request

> "i want the ptp skills and command strive to fast delivery. parallelism (if possible) and other
> ways to complete fast. in the plan-decompose, in other commands, open multiple agents (if
> possible), plan for multiple agents, etc."

Read as: **reduce wall-clock time of a ptp run**, primarily by fanning work out across concurrent
agents, and secondarily by other latency techniques — *without* weakening ptp's safety invariants.

**[ASSUMPTION] The optimization target is wall-clock latency, not token cost.** Fan-out does not
reduce tokens; it usually increases peak burn and can trip rate limits. Anything proposed here is
justified by "the user waits less", never by "it costs less".

## What is serial in ptp today, and why

Walking the pipeline, every ptp stage is currently serial. The reasons differ, and the difference is
the whole design:

| Stage | Serial point | Why it is serial today | Load-bearing? |
|---|---|---|---|
| `/ptp:plan-multiple` step 5 | N × `ptp:plan`, one slice at a time (`commands/plan-multiple.md:89`) | Convention + the nesting rule below | **No** — slices write disjoint folders |
| `/ptp:full-plan` step 2 | N × `review-plan-full`, "STOP after the first non-converged slice" (`commands/full-plan.md:45`) | Fail-fast economy, not correctness | **No** — read-write, but per-slice-disjoint |
| `/ptp:apply`, multi-change selector | one `ptp-run-at-model` per change, in ascending story order (`openspec/specs/run-at-model/spec.md`, *Multi-change selector spawns a separate subagent per change sequentially*) | Slices share source files and depend on lower stories | **Yes** |
| `workflows/ptp-full-apply.js` | `for` loop over `args.stories`, `await agent(apply)` then `await agent(review)` | Same: shared source tree, TDD, dependency order | **Yes** |
| `-full` reviewers | Phase 1 must converge before Phase 2 starts | Both phases *edit the same file*; Phase 2 reviews Phase 1's fixes | **Yes** for the fixes; **No** for the reading |
| `ptp-review-loop` | iteration N+1 reads iteration N's edits | Inherent to a fix loop | **Yes** |
| `ptp-branch-guard` | one feature branch per change, cut once, before any write | The core safety invariant | **Yes** |

The pattern: **planning-stage serialization is habit; apply-stage serialization is correctness.**
That is where the leverage is.

## The one structural constraint that shapes every option

`ptp-run-at-model` runs a command's real work inside **one foreground Agent-tool subagent**, and ptp
documents Agent nesting as **one level only** (`skills/ptp-run-at-model/SKILL.md` *Nesting caveat*;
`skills/ptp-branch-guard/SKILL.md` "Workflow agents must reach only the no-op path"). That is
precisely why `plan-multiple` step 5's per-slice `ptp:plan` is mandated to stay an **inline Skill
invocation** rather than a spawn — an inline Skill call creates no new sub-context, so it is not a
second level.

Consequence: **a wrapped command cannot fan out from inside its own subagent.** Any fan-out has to
happen in one of exactly two places:

1. **The outer session** — which can spawn N Agent-tool subagents concurrently (multiple `Agent`
   calls in one message, or `run_in_background`).
2. **A Workflow script** — `workflows/*.js`, whose sandbox injects `agent()`. Whether that sandbox
   permits *concurrent* `agent()` calls (e.g. `Promise.all`) is **unverified** — every ptp workflow
   today `await`s them one at a time.

There is also a live contradiction worth settling before designing around it: ptp asserts one-level
nesting, yet the `Agent` tool is in fact exposed to at least some ptp-spawned subagents. **[ASSUMPTION]
Treat the documented one-level rule as binding until a spike proves otherwise** — the recommended
option is deliberately built so it works either way.

Finally, the hard rule that any fan-out collides with, verbatim from
`skills/ptp-run-at-model/SKILL.md`:

> **One foreground main run per `ptp-run-at-model` invocation** — not a fan-out, not a background
> Workflow.

This is a *spec-level* rule (`openspec/specs/run-at-model/spec.md`, *Run work in a single foreground
subagent via the Agent tool*: "SHALL NOT fan out to multiple subagents for a single command
invocation"). No option below can be shipped without amending it, so how *narrowly* each option must
amend it is a real differentiator.

## The safety property parallel writers must preserve

Two concurrent agents on **one shared working tree and one shared branch** are safe if and only if:

1. **Write sets are provably disjoint.** Not "unlikely to overlap" — disjoint *by construction*.
2. **Neither performs a git state change.** No branch cut, no stash, no checkout, no commit. The
   branch guard's existing "workflow agents reach only the no-op path" rule already says this; it
   simply has to be restated for fan-out members.
3. **Aggregation is order-independent.** Results are joined and then sorted by story order, so the
   report is byte-stable regardless of which agent finished first.
4. **Gate semantics survive the loss of fail-fast.** Today a non-converged slice stops later slices
   from *starting*. Under fan-out they have already started. The gate must therefore move from
   "stop before the next slice" to "join all, then gate" — which preserves the *safety* property
   (never enter apply on a non-converged plan) while giving up the *economy* property (don't burn
   tokens on later slices).

Per-slice OpenSpec change folders satisfy (1) **by construction**: `/ptp:plan` for slice `XXXX_02_*`
writes only under `openspec/changes/XXXX_02_*/`. Slice ids are pre-allocated by the decompose step,
so there is no id-allocation race. Spec deltas live per-slice even when two slices touch the same
capability — they only converge at archive time, which is already serial and already gated.

**Source code does not satisfy (1)**, which is why apply must stay serial.

---

## Options considered

### Option A — Outer-session fan-out for the planning stages ⭐ recommended

Introduce one shared skill, `ptp-parallel-fanout`, that owns the safety contract above, and adopt it
at the two places where write-disjointness is structural:

- **`/ptp:plan-multiple`** — restructure into three outer-session beats:
  1. outer session: branch guard + epic allocation + step 1 gather-and-gate (unchanged);
  2. **one** `opus.high` subagent runs steps 2–4 (decompose, split/fallback decision, preserve +
     delete the monolith) and **returns the ordered slice list** as structured output;
  3. outer session fans out **N concurrent `/ptp:plan` subagents**, one per slice, then joins,
     verifies each slice's cross-reference line, and emits step 6's report in story order.

  **How this avoids the nesting ceiling (the crux of beat 3).** Each fan-out member **is** one
  `ptp-run-at-model` main run, not a subagent that then performs one: the outer session spawns the
  member directly at the target model with the effort directive injected, and the member runs
  `/ptp:plan`'s work **inline** (the same inline-Skill discipline step 5 uses today). So the member
  never spawns again, exactly one Agent level is consumed, and the "one foreground main run per
  `ptp-run-at-model` invocation" rule holds per member — what changes is only that N such invocations
  overlap in time instead of queueing. This is why the amendment below relaxes *sequencing* and not
  *one-run-per-unit-of-work*.
- **`/ptp:full-plan` step 2** — fan out the per-slice `review-plan-full` runs, join, then apply the
  plan-convergence gate over the whole joined set.

Add a `parallel.*` config family in the house style already used by `codex.mode` / `telemetry.mode`
(layered global→project, forgiving reader, never STOP on a typo): `parallel.mode` (`on`/`off`,
**[ASSUMPTION] default `off` for the first slice, flipped to `on` once measured**) and
`parallel.maxConcurrency` (**[ASSUMPTION] default 3** — enough for the common 2–4 slice
decomposition, low enough not to trip rate limits). Mirror the existing per-invocation switch
pattern with a `parallel:on` / `parallel:off` token parsed and stripped in the outer session exactly
like `fast:` and `model:`.

**Spec amendment required (narrow).** `run-at-model`'s single-run rule already carves out
"a command that processes a multi-item selector invokes `ptp-run-at-model` once **per item in
sequence**". Option A widens exactly that clause: *per item, and — when the items' write sets are
provably disjoint and `parallel.mode` is on — concurrently.* The invariant "one main run per unit of
work" is untouched; only "units must be sequenced" relaxes.

- **Speedup:** planning a 4-slice epic goes from ~4× a slice to ~1× plus the decompose step. This is
  the single largest wall-clock win available, because per-slice `/ptp:plan` is an expensive
  `opus.high` stage that runs N times.
- **Blast radius:** `commands/plan-multiple.md`, `commands/full-plan.md`, `skills/ptp-full/SKILL.md`
  (Phase A), `skills/ptp-run-at-model/SKILL.md`, one new skill, `ptp-config`, and the `run-at-model`
  + `plan-multiple` specs. No source-writing agent ever runs concurrently. `/ptp:apply`,
  `ptp-full-apply`, the review loops, and the branch guard are **untouched**.
- **Effort:** medium. Two slices' worth: (1) the `ptp-parallel-fanout` skill + config + spec
  amendment; (2) adoption in `plan-multiple` and `full-plan`.
- **Reversibility:** excellent — `parallel.mode: off` restores today's exact serial behavior, and
  the restructured `plan-multiple` still works serially, so the off-path is a real code path rather
  than a claim.
- **Risk:** the loss of fail-fast in `full-plan` (wasted tokens when an early slice fails to
  converge) and a report that must be explicitly sorted. Both are stated, bounded, and cheap.
- **Interaction with existing specs:** requires the `run-at-model` amendment above and a
  `plan-multiple` spec addition. It does **not** touch `ptp-branch-guard` (the guard still runs
  once, up front, in the outer session — fan-out members hit only the no-op path), `codex-mode`,
  `review-loop`, or `fast-mode`. It **does** touch `telemetry` in one narrow way: concurrent fan-out
  members become the first concurrent ledger writers (see Assumption 7), so slice 1 must re-check
  `ptp-telemetry`'s append protocol under concurrency — no spec change is expected, only a
  confirmation that the existing single-append-per-line guarantee is sufficient.

**A companion sub-pattern, same slice family: concurrent read-only review, serial single-writer
fix.** The `-full` reviewers serialize because both phases *edit* the same artifact. But the
*reading* half — main-agent review and reviewer-agent review producing finding lists — is read-only
and independent. Running the two reviewers concurrently and then applying confirmed fixes through
one serial writer preserves the "Phase 1 gates Phase 2" *safety* purpose only partially, so it is
listed as a **follow-on slice, not part of the recommendation** — Phase 2 today reviews *Phase 1's
fixes*, and concurrency loses that. Worth its own brainstorm; explicitly out of scope here.

### Option B — Dependency-aware waves inside `workflows/ptp-full-apply.js`

Teach the apply workflow that slices declare `depends on XXXX_NN_…`, compute dependency waves, and
run same-wave slices concurrently (`Promise.all` over `agent()`), keeping integration serial. This is
the `execute-fleet` pattern already visible in a neighbouring plugin (waves, a frontier, sequential
integration merges).

- **Speedup:** the largest *potential* win, because apply+review is the longest stage. But real
  epics are mostly a dependency chain (`_02` depends on `_01`, `_03` on `_02`), so the actual
  achievable wave width is often 1. **The theoretical ceiling is high and the realized speedup is
  probably small.**
- **Blast radius: severe.** Two apply agents on one branch and one working tree edit the same source
  files with no disjointness proof — exactly the case the safety property forbids. Making it safe
  needs either per-slice git worktrees (colliding with `ptp-branch-guard`'s one-branch invariant and
  requiring commits to integrate, colliding with never-auto-commit) or a per-slice declared
  file-surface manifest that no ptp artifact produces today.
- **Effort:** high, and gated on an **unverified** premise: that the workflow sandbox supports
  concurrent `agent()` at all.
- **Reversibility:** poor once landed — the workflow script is the load-bearing sequencing mechanism
  for the whole apply phase, and its `halted` gate ("a non-converged review halts the whole run")
  has no obvious wave-aware equivalent.
- **Interaction with existing specs:** the widest of the three. It rewrites the `full-apply`
  sequencing contract, forces the same `run-at-model` amendment Option A needs *plus* a fan-out
  variant for the workflow `agent()` path, and needs a new dependency-declaration field that no
  OpenSpec artifact emits today. `ptp-branch-guard`'s one-branch invariant survives only because all
  waves share the branch — which is exactly what makes it unsafe.
- **Verdict:** wrong risk/reward. Highest danger, most speculative payoff.

### Option C — Full fleet: worktree isolation + integration merges

Give every slice its own git worktree and branch (`Agent` supports `isolation: "worktree"`), let all
slices run truly concurrently end-to-end, then merge verified branches into an integration branch one
at a time.

- **Speedup:** the maximum possible. Genuinely parallel implementation.
- **Blast radius: total.** It contradicts two stated ptp invariants head-on: one feature branch per
  change (`ptp-branch-guard`), and never auto-commit (integration merges *are* commits — ptp confines
  committing to the deploy family alone, deliberately). It also needs conflict resolution, a
  verification-card protocol, and per-worker inbox reporting — an entire subsystem.
- **Effort:** very high; a multi-epic rewrite of ptp's execution model.
- **Reversibility:** effectively none.
- **Interaction with existing specs:** contradicts `run-at-model` (one foreground main run),
  `ptp-branch-guard` (one feature branch per change, cut once), and the deploy-family-only committing
  rule at once, and would need new specs for worktree lifecycle, integration merges, and per-worker
  verification reporting. Not an amendment — a replacement of ptp's execution model.
- **Verdict:** the right architecture for a different product. ptp's value proposition is a
  *reviewed, spec-anchored, safe* pipeline; trading that for wall-clock time inverts its premise.

---

## Non-parallel speed techniques (cheap, and worth folding into the recommended slice)

Parallelism is not the only lever, and some of these are near-free:

1. **Batch independent tool calls.** ptp's command/skill prose never tells its agents to issue
   independent reads/greps in one message. A single line in `ptp-run-at-model`'s prompt construction
   ("issue independent tool calls in one message") applies to every wrapped command at once.
2. **Pass context down instead of re-deriving it.** `openspec list` / `openspec list --specs` are run
   in the outer session *and* again inside subagents; each is an `npx` cold start. Have the outer
   session capture them once and inline the results into the subagent prompt.
3. **Cheapest-model-that-suffices, already proven.** `ptp-branch-prep` runs at `haiku` precisely
   because it is mechanical git plumbing. The same reasoning applies to other mechanical stages
   (cross-reference verification in `plan-multiple` step 5; the `ptp-workflow-cache-heal` step).
4. **Never spawn ahead of a guaranteed abort** — already ptp's rule, and worth preserving loudly,
   since fan-out multiplies the cost of getting it wrong.
5. **`fast:on` already exists** (`openspec/specs/fast-mode/spec.md`) and is orthogonal: it speeds up
   each agent, fan-out speeds up the set. They compose.

**[ASSUMPTION]** Items 1–3 ship inside the recommended option's first slice as documentation/prompt
changes; they carry no new invariants and need no spec amendment beyond a `run-at-model` note.

---

## Recommendation — Option A

**Adopt outer-session fan-out for the planning stages, gated by `parallel.mode`, and leave every
writing-source-code stage serial.**

Why:

- **It targets the biggest safe win.** Per-slice `/ptp:plan` at `opus.high`, N times, is the most
  expensive repeated stage in ptp that is also provably write-disjoint. An epic of 4 slices is where
  users feel the wait, and it is exactly the case the user named ("in the plan-decompose").
- **The safety argument is structural, not probabilistic.** Change folders are disjoint by
  construction; slice ids are pre-allocated so there is no allocation race; no fan-out member touches
  git. Option B and C both require a *new* mechanism to become safe. Option A requires only that an
  existing structural fact be written down.
- **It amends exactly one spec clause, narrowly.** `run-at-model` already contemplates "once per item
  in sequence" for multi-item selectors. Relaxing "in sequence" to "concurrently when write sets are
  disjoint" is the minimum viable change; "one main run per unit of work" survives intact.
- **It is reversible on a config flip**, and the serial path remains a live code path rather than a
  dead claim.
- **It leaves every hard invariant untouched:** branch guard (one branch, cut once, outer session),
  no auto-commit, no auto-archive, sequential TDD apply, and the review loops' fix-then-re-review
  semantics.

**Deliberate non-goals of this change:**

- Parallel *apply*. Not now, and not without a per-slice file-surface manifest that does not exist.
- Worktree isolation, integration branches, or anything that commits.
- Concurrent `-full` reviewer phases (the read-only-review / serial-writer idea) — a separate
  brainstorm.
- Any change to `ptp-review-loop`'s iteration cap, convergence counting, or rejection carry-over.

**Suggested slicing** (for the `/ptp:plan-multiple` that follows):

1. **`ptp-parallel-fanout` contract + config + spec amendment.** New skill owning the four safety
   conditions, the concurrency cap, the deterministic-aggregation rule, and the join-then-gate rule;
   `parallel.mode` / `parallel.maxConcurrency` in `ptp-config`; the `run-at-model` amendment; and the
   `parallel:on|off` token's **grammar and strip rule defined** (where it is parsed, what it
   overrides, that it is stripped before the residual argument is resolved) — but **not parsed by any
   command yet**. No consumer wiring — contract only, mirroring how `ptp-agent-roles` was introduced
   in `0027_01`; slice 2 is the first command to actually honor the token.
2. **Adopt in `plan-multiple`** (the three-beat restructure + fan-out of step 5) — the headline win.
3. **Adopt in `full-plan` / `ptp-full` Phase A** (fan-out of per-slice `review-plan-full`, gate moved
   to join-then-gate).
4. *(optional, cheap)* **Non-parallel latency pass** — prompt-level tool batching, context pass-down,
   cheapest-model for mechanical sub-steps.

**How the `parallel.mode` default flip is decided.** Assumption 3 defaults `parallel.mode` to `off`
and flips it on "after measurement", so the measurement must be a real step rather than an intention.
It is **not** a fifth slice: slice 2 lands with `parallel.mode: off` as shipped default, and the
evidence for flipping it comes from the `0032` telemetry pipeline already in the repo — run one
multi-slice epic's planning stage with `parallel:on` and one with `parallel:off` and compare
`/ptp:telemetry report`'s *elapsed wall time* (not aggregate work time, which fan-out does not reduce)
and its `concurrency_factor`. The flip is then a one-line config-default change, proposed only if that
comparison shows a material wall-clock win with no increase in non-converged plan reviews.

---

## Spike to run before slice 1 is planned

One empirical question is worth ~15 minutes and changes slice 2's shape materially:

**Can an Agent-tool subagent spawn Agent-tool subagents?** ptp's docs say no (one level), but the
`Agent` tool is demonstrably exposed to ptp-spawned subagents. If nesting *does* work, `plan-multiple`
keeps its current single-subagent shape and simply fans out from inside it — a much smaller diff than
the three-beat outer-session restructure. If it does not, the restructure is required.

**[ASSUMPTION]** Rather than block, plan slice 2 for the **restructure** (the shape that works under
either answer) and treat "nesting works, so we can simplify" as an optimization discovered during
apply. A secondary spike — whether the Workflow sandbox tolerates concurrent `agent()` — is only
needed if Option B is ever revisited, so it is **not** scheduled here.

---

## Assumptions (no clarifying questions were asked)

1. The optimization target is **wall-clock latency**, not token cost; higher peak burn is acceptable.
2. The documented **one-level Agent nesting** rule is binding until a spike says otherwise; the
   recommendation is built to work either way.
3. `parallel.mode` defaults to **`off`** in the first slice and is flipped on after measurement
   (the repo's `0032` telemetry pipeline can supply that measurement).
4. `parallel.maxConcurrency` defaults to **3**.
5. Per-slice `/ptp:plan` runs are genuinely independent given the decomposition — a later slice's
   plan does not need to read an earlier slice's `tasks.md`, because `plan-multiple` already hands
   each slice its scope paragraph and dependency notes. *If this turns out false, the fallback is
   dependency-**wave** fan-out rather than full fan-out, which the `ptp-parallel-fanout` contract
   should leave room for.*
6. Losing fail-fast in `full-plan` (later slices' plan-reviews already running when an earlier one
   caps out) is an acceptable token cost for the latency win, given the safety gate is preserved.
7. Concurrent appends to the telemetry ledger from parallel agents are safe enough under
   `ptp-telemetry`'s existing fire-and-forget, run-id-reconciling append protocol — but this should
   be **explicitly re-checked** during slice 1, since every ledger writer to date has been serial.
8. The non-parallel latency techniques (tool batching, context pass-down, cheapest-model) are
   documentation/prompt changes carrying no new invariants.
