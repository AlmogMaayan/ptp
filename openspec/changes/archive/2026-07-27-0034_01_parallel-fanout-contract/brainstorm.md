# Brainstorm — 0034_01_parallel-fanout-contract

Autonomous brainstorm (run inline from `/ptp:plan`, itself running under `/ptp:plan-multiple` step 5;
**no clarifying questions were asked** — judgement calls are tagged **[ASSUMPTION]** and repeated in
*Assumptions*). Scope is deliberately narrowed to **slice 1 of epic 0034** only.

## Source

This slice is one of four cut from the converged, dual-reviewed epic brainstorm at
`openspec/brainstorms/0033_01_parallel-fast-delivery-brainstorm.md` (Option A, "Suggested slicing"
item 1). That document holds the full option analysis (Option A outer-session fan-out vs. Option B
dependency waves in `ptp-full-apply.js` vs. Option C worktree fleet) and is the authority for *why*
outer-session fan-out over the planning stages is the chosen direction. This brainstorm does not
re-litigate that choice; it designs the **contract** the chosen direction needs.

## The slice's question

Option A requires that a set of ptp sub-runs be allowed to execute **concurrently** on one shared
working tree and one shared branch. Everything about that is currently forbidden by
`openspec/specs/run-at-model/spec.md`:

> When the main agent is `claude`, the skill SHALL spawn exactly **one foreground subagent via the
> Agent tool** … SHALL NOT fan out to multiple subagents for a single command invocation.

And `skills/ptp-run-at-model/SKILL.md:582-583` adds the sequencing gloss:

> A command that processes a multi-item selector — e.g. `/ptp:archive epic:XXXX` — invokes
> `ptp-run-at-model` once **per item in sequence**, one blocking run at a time.

So the question this slice answers is: **what is the smallest, safest, single-source-of-truth
contract under which "in sequence" may become "concurrently", and how narrowly can the spec be
amended to permit it?** No command changes behavior in this slice.

## Current state (what exists to build on)

- `skills/ptp-run-at-model/SKILL.md` already owns two per-invocation token contracts in the exact
  shape needed here: the `model:<model>.<effort>` override (§ *Optional caller-side `model:`
  override token*, lines 189-265) and the `fast:on|off` switch (§ *Optional caller-side `fast:`
  switch*, lines 267-331). Both use a two-stage detect-then-validate, a lowercase-prefix-only
  candidate rule, at-most-one-candidate, and an outer-session strip-before-use ordering.
- `skills/ptp-agent-roles/SKILL.md` is the exact precedent for a **contract-only** slice: introduced
  standalone in `0027_01`, resolving a config key with a forgiving layered reader, explicitly inert
  ("This slice performs no consumer wiring — it only defines the contract").
- `skills/ptp-config/SKILL.md` holds a parameter registry (currently nine entries) plus a
  safe merge-write; `openspec/specs/config/spec.md` requires every enumeration of that registry to
  list the same set.
- `openspec/specs/telemetry/spec.md` already contains *Scenario: Concurrent writers do not corrupt
  the ledger* — "each write is a single append" — so the epic brainstorm's Assumption 7 re-check is
  expected to be a **confirmation**, not a change.
- `skills/ptp-branch-guard/SKILL.md` already states that workflow agents must reach only the no-op
  path — the "no git in members" condition is a restatement, not a new rule.

## Options considered

### Option 1 — One new `ptp-parallel-fanout` skill owning the whole contract ⭐ recommended

A single new skill states: the four safety conditions, the concurrency cap, the deterministic
aggregation rule, the join-then-gate rule, the wave-fallback allowance, and the `parallel:on|off`
token (by *delegating* the token's mechanics to the `fast:` pattern rather than restating it).
`parallel.mode` / `parallel.maxConcurrency` go into `ptp-config`'s registry. The `run-at-model` spec
gets one narrowed requirement. No consumer wiring.

- **Effort:** low-medium — one skill, one config registry extension, three spec deltas, README.
- **Blast radius at ship time:** zero observable behavior change. `parallel.mode` defaults `off`,
  and *no command reads it*, so even flipping it on in this slice changes nothing.
- **Reversibility:** total — deleting the skill and the two config keys restores the prior state.
- **Precedent fit:** identical in shape to `ptp-agent-roles` in `0027_01`.

### Option 2 — Fold the contract into `ptp-run-at-model` directly

No new skill; extend `skills/ptp-run-at-model/SKILL.md` with a fan-out section.

- **Pro:** one fewer file; the sequencing rule and its relaxation live together.
- **Con:** `ptp-run-at-model` is already 608 lines and owns four distinct concerns (spawn, effort
  directive, `model:`/`fast:` tokens, telemetry bracket). Fan-out is a *caller-side orchestration*
  concern — it governs how a caller invokes `ptp-run-at-model` N times, not what one invocation
  does. Folding it in blurs the boundary the epic brainstorm relies on ("each fan-out member **is**
  one `ptp-run-at-model` main run"). ptp's house style is a skill per concern
  (`ptp-branch-guard`, `ptp-codex-mode`, `ptp-agent-roles`, `ptp-change-selector`).
- **Verdict:** rejected on separation of concerns, not effort.

### Option 3 — Ship the contract together with its first consumer (merge slices 1 and 2)

- **Pro:** no inert code; the contract is validated by a real use immediately.
- **Con:** a much larger diff spanning a new skill, a config family, a spec amendment, *and* a
  three-beat restructure of `/ptp:plan-multiple` — reviewable only as a whole, revertable only as a
  whole. The epic brainstorm explicitly proposes the split, and `0027_01`'s precedent shows the
  contract-first shape reviews far better.
- **Verdict:** rejected. Deliberate inertness is the point: the contract can be reviewed on its
  safety argument alone, with no behavior to regress.

## Design of the recommended option

### The four safety conditions (the core of the skill)

Two concurrent ptp agents on one shared working tree and one shared branch are safe **if and only
if** all four hold. The skill states them as preconditions a caller must *establish before* fanning
out, not as hopes:

1. **Write-disjointness by construction.** Every member's write set is a distinct filesystem
   subtree, known before the fan-out starts — not "unlikely to overlap". The canonical qualifying
   case is per-slice OpenSpec change folders (`openspec/changes/<id>/`) with **pre-allocated** ids,
   so there is no id-allocation race. Source code does **not** qualify.
2. **No git state change in any member.** No branch cut, stash, checkout, or commit. The branch
   guard runs **once, up front, in the outer session**; every member reaches only the guard's no-op
   path. This restates `ptp-branch-guard`'s existing workflow-agent rule for fan-out members.
3. **Order-independent aggregation.** Members may finish in any order; results are **joined**, then
   **sorted by story order** (ascending change id) before any report is emitted, so output is
   byte-stable regardless of completion order.
4. **Join-then-gate.** A gate that was previously fail-fast ("stop before starting the next item")
   becomes "join every member, then gate the joined set". This preserves the **safety** property
   (never proceed past a failed gate) and knowingly sacrifices the **economy** property (later
   members' tokens are spent before an earlier failure is known).

A caller that cannot establish all four **must not** fan out — it runs serially. [ASSUMPTION] The
skill states this as the caller's obligation and provides no runtime enforcement mechanism; ptp
skills are prose contracts, and inventing a checker here would be un-ptp-like and unverifiable.

### Concurrency cap and the wave fallback

`parallel.maxConcurrency` (default **3**) bounds simultaneously-running members; a caller with more
members than the cap runs them in successive batches, each batch still joined before the next
starts. [ASSUMPTION] Batching rather than a rolling window — it is simpler to specify, trivially
deterministic, and the loss (a batch waits for its slowest member) is small at N≤4, the common
decomposition size. The skill also names the **dependency-wave** shape as a permitted future
variant (epic brainstorm Assumption 5: if per-item independence ever fails, waves are the fallback),
without specifying it — naming it keeps the contract from foreclosing it.

### The narrow spec amendment

Only the *sequencing* clause moves. The amended `run-at-model` requirement keeps "exactly one
foreground subagent **per `ptp-run-at-model` invocation**" verbatim and adds: a command processing a
multi-item unit of work MAY invoke `ptp-run-at-model` once per item **concurrently** rather than in
sequence, but only when the four conditions hold and `parallel.mode` is `on`. Crucially:

- "One main run per unit of work" is untouched — N overlapping invocations, not one fan-out
  invocation.
- `/ptp:apply`'s own requirement ("**sequentially** — one change fully applied before the next") is
  **explicitly excluded** and restated as still-sequential, because source files are shared and
  condition 1 cannot be established. This is the single most important guardrail in the amendment.

### The `parallel:on|off` token

Grammar and semantics mirror `fast:on|off` exactly (boolean body, lowercase-prefix-only detection,
recognized-but-invalid refuses, at-most-one candidate, outer-session strip-before-use, independent
of `fast:`/`model:`). It **overrides** the resolved `parallel.mode` for one invocation and persists
nothing. [ASSUMPTION] The skill **references** `ptp-run-at-model`'s `fast:` section for the shared
mechanics and states only the deltas, rather than copying ~60 lines — copying would create exactly
the multi-enumeration drift `openspec/specs/config/spec.md` already forbids for the config registry.
**No command parses the token in this slice**; `/ptp:plan-multiple` (slice `0034_02`) is its first
consumer.

### Config keys

`parallel.mode` (enum `on|off`, default `off`) and `parallel.maxConcurrency` (integer ≥ 1, default
3) join the `ptp-config` registry with the same forgiving layered reader every other ptp key uses
(global then project, project overriding key-by-key; missing file / absent key / unparseable JSON /
out-of-enum leaves the prior value; never STOP on a typo). [ASSUMPTION] `maxConcurrency` is
validated as a positive integer with a stated **upper bound of 10** — an unbounded value invites a
rate-limit incident, and `review.maxIterations` sets the precedent of a validated integer parameter.

Adding two registry entries forces the `config` spec's "every enumeration lists the same parameter
set" requirement to be honored; the count sentence in `openspec/specs/config/spec.md` currently reads
"seven parameters" while the skill registry already holds nine (a pre-existing drift from the `0032`
telemetry slices). This slice corrects it to **eleven** as an incidental, in-scope consistency fix.

### Telemetry re-check

Epic brainstorm Assumption 7 asks whether concurrent ledger appends are safe. The telemetry spec
already answers yes (*Scenario: Concurrent writers do not corrupt the ledger*; "No writer SHALL ever
read the ledger before writing to it"). The task is therefore a **verification** task producing a
one-line note in `design.md`, not a telemetry change. [ASSUMPTION] If verification were to find a
gap, the correct response is to STOP and raise it rather than silently patch telemetry from this
slice — that would be a different change.

## Risks

- **Inert-contract risk:** a contract with no consumer can be subtly wrong in ways only wiring
  reveals. Mitigated by slice `0034_02` following immediately, and by the contract being prose that
  slice 2 may refine rather than frozen code.
- **Over-specification risk:** specifying batching, caps, and wave fallbacks before any measurement.
  Mitigated by `parallel.mode` defaulting `off` and by the epic brainstorm's explicit
  measure-then-flip plan using the `0032` telemetry pipeline.
- **Registry drift:** touching the `ptp-config` registry requires updating eight enumerations in
  `skills/ptp-config/SKILL.md` plus `commands/config.md` and README. Mitigated by a dedicated task
  that walks the enumeration list the config spec already names.

## Assumptions

1. The skill states the four conditions as caller obligations in prose; no runtime enforcement is
   built (ptp skills are prose contracts).
2. Over-cap fan-out is **batched** (join each batch before the next), not a rolling window.
3. `parallel.maxConcurrency` is a positive integer with a documented upper bound of **10**.
4. The `parallel:` token section **references** `ptp-run-at-model`'s `fast:` mechanics rather than
   restating them, stating only deltas.
5. The `run-at-model` amendment explicitly re-states that `/ptp:apply`'s per-change sequencing is
   **not** relaxed.
6. The telemetry concurrency check is verification-only; a discovered gap escalates rather than
   being fixed here.
7. Correcting the `config` spec's parameter-count sentence (seven → eleven) is in scope, because the
   spec's own single-source-of-truth requirement makes it a direct consequence of adding two keys.
8. `parallel.mode` ships **`off`**; flipping it is a later, evidence-backed one-line change.
