# 0034_02_plan-multiple-fanout

## Why

Planning a 4-slice epic today costs four sequential `opus.high` `/ptp:plan` runs even though each
writes only into its own change folder — the single largest avoidable wait in ptp. This slice
restructures `/ptp:plan-multiple` so those per-slice runs happen in the outer session, where they can
legitimately run concurrently under the `ptp-parallel-fanout` contract.

## What Changes

- Restructure `commands/plan-multiple.md` into **three beats**: (1) outer session runs the epic
  allocation, branch guard, and step-1 gather-and-gate unchanged; (2) one `ptp-run-at-model` main run
  at the `opus.high` target runs steps 2-3 (and step 4 on the split path only) and
  **returns the ordered slice list as structured output**; (3) the outer session fans out one
  `/ptp:plan` main run per slice, joins, verifies cross-references, and emits the step-6 report.
- Move the per-slice `/ptp:plan` loop out of the subagent (where it was mandated to stay inline
  because of the one-level Agent nesting rule) and into the outer session, which can spawn N members.
- Make `/ptp:plan-multiple` the **first consumer** of the `ptp-parallel-fanout` contract: it asserts
  the four safety conditions, resolves `parallel.mode`, honors the per-invocation `parallel:on|off`
  token, and caps concurrency at `parallel.maxConcurrency`.
- Define a strict beat-2 → beat-3 handoff format (a sentinel-prefixed, pipe-delimited slice list, or
  a distinct fallback sentinel), with an unparseable or empty return treated as a **refusal**.
- Preserve the serial path as a live code path: with `parallel.mode` off (the shipped default), or
  when any safety condition fails, beat 3 runs its members serially in ascending story order —
  behaviorally identical to today.
- Sort the step-6 report by ascending change id and report every member's outcome, including
  failures, so a partial result is never presented as success.

## Context

`commands/plan-multiple.md` runs one `opus.high` subagent for steps 2-6 (lines 46-62). Inside it,
step 5 loops `N × ptp:plan` **inline and sequentially** (lines 87-89) — and lines 57-62 explicitly
forbid "fixing" that by converting a per-slice plan into a nested Agent/Workflow spawn, because ptp
documents Agent nesting as one level only (`skills/ptp-run-at-model/SKILL.md` nesting caveat,
`skills/ptp-branch-guard/SKILL.md`). The subagent is level 1; anything it spawns is level 2.

That is the whole constraint. The per-slice runs are provably write-disjoint — `/ptp:plan` for slice
`XXXX_02_*` writes only under `openspec/changes/XXXX_02_*/`, and beat 2 pre-allocates every id so
there is no allocation race — so they are exactly the case fan-out is safe for. They simply live in
the one place that cannot fan out. Lifting them into the outer session is therefore not an
optimization detail; it is the only shape that works under the nesting rule.

Slice `0034_01_parallel-fanout-contract` has already supplied what makes the lift legal: the
`ptp-parallel-fanout` skill's four safety conditions, `parallel.mode` / `parallel.maxConcurrency`,
the `parallel:on|off` token grammar, and the `run-at-model` amendment relaxing per-item sequencing to
permit concurrency when write sets are disjoint. Nothing consumed it until now.

## Source

Part of splitting the parallel/fast-delivery request into slices `0034_01_parallel-fanout-contract`,
`0034_02_plan-multiple-fanout`, `0034_03_full-plan-fanout`, and `0034_04_latency-non-parallel-pass`.
This slice depends on `0034_01_parallel-fanout-contract`.

- Slice brainstorm: `openspec/changes/0034_02_plan-multiple-fanout/brainstorm.md`
- Epic brainstorm (Option A, the three-beat restructure):
  `openspec/brainstorms/0033_01_parallel-fast-delivery-brainstorm.md`
- Consumed contract: `openspec/changes/0034_01_parallel-fanout-contract/` (skill, config keys,
  token grammar, `run-at-model` amendment)

## Goals

- `/ptp:plan-multiple` runs its per-slice `/ptp:plan` work in the outer session, one
  `ptp-run-at-model` main run per slice, in whichever direction `ptp-agent-roles` resolves, with no
  member ever starting a further main run — so at the default `roles.main=claude` exactly one Agent
  nesting level is consumed per member.
- With `parallel.mode` on and all four safety conditions established, an N-slice epic's planning
  stage runs those N members concurrently (capped by `parallel.maxConcurrency`) instead of serially.
- With `parallel.mode` off — the shipped default — or with any safety condition unestablished, the
  members run serially in ascending story order and, when every member succeeds, the observable
  outcome is identical to the pre-change command. Failure handling is join-then-gate on both paths
  (a failing member never stops the members after it), which is the one deliberate divergence — the
  pre-change command left serial failure handling unspecified, and two failure semantics would mean
  the second code path this slice exists to avoid.
- A valid `parallel:on` / `parallel:off` token in the command's argument text overrides the resolved
  mode for that invocation only; an invalid or duplicated token refuses before the branch guard.
- Beat 2 returns a parseable ordered slice list of **two or more** slices, or a distinct fallback
  sentinel when it decides not to split (in which case the monolithic folder is left intact —
  step 4 never runs); anything else is surfaced as a refusal rather than an empty success.
- The step-6 report is sorted by ascending change id and its content depends only on the set of
  joined member results plus beat-2's deterministic terminal metadata (the slice list and the
  monolith-deletion outcome), never on member completion order; every member outcome — including
  failures — appears in it, alongside the deletion status and next-command fields step 6 already
  required.
- Cross-reference verification still happens for every slice, in the outer session, after the join.

## Non-goals

- `/ptp:full-plan` and `skills/ptp-full/SKILL.md` Phase A — that is slice `0034_03`.
- Any apply-stage or archive-stage parallelism. `/ptp:apply`, `workflows/ptp-full-apply.js`,
  `/ptp:archive`, and `ptp-archive-and-deploy`'s Phase A remain sequential — the exclusions
  `0034_01`'s `run-at-model` amendment already states, because those stages write shared trees.
- Redefining any part of the `ptp-parallel-fanout` contract — this slice consumes it only. (Its
  skill file is touched at most for a one-sentence provenance correction if `0034_01` phrased the
  "no consumer yet" statement in the present tense; no requirement, condition, cap, or token rule
  changes.)
- Flipping the `parallel.mode` default to `on`; that is a later, evidence-backed change.
- The non-parallel latency techniques (tool-call batching, context pass-down, cheapest-model for
  mechanical sub-steps) — slice `0034_04`.
- Adding the `model:` override token to `/ptp:plan-multiple`.
- Fixing the pre-existing `openspec/brainstorm` (singular) vs `openspec/brainstorms` (plural)
  spec/implementation contradiction — recorded below, left to its own change.
- Implementing dependency-wave fan-out.

## Alternatives considered

**Keep the single subagent and fan out from inside it (step 5 spawns N subagents).** A one-paragraph
diff — by far the cheapest option. Rejected because it requires level-2 Agent nesting, which
`skills/ptp-run-at-model/SKILL.md` and `skills/ptp-branch-guard/SKILL.md` forbid and which
`commands/plan-multiple.md:57-62` pre-emptively rules out *in its own body*. Shipping it would put
the file in contradiction with itself. Risk: high (unverified nesting behavior, and a documented rule
broken); effort: minimal; reversibility: good; blast radius: small but wrong. If a future spike
proves nesting works, this becomes a legitimate simplification *of* the chosen design rather than a
replacement for it.

**Move the per-slice loop into a Workflow script and use `Promise.all` over the injected `agent()`.**
`workflows/ptp-full-apply.js` is precedent for a workflow driving multiple agents. Rejected on a
speculative premise and a larger surface: whether the workflow sandbox tolerates *concurrent*
`agent()` calls is unverified (every ptp workflow awaits them one at a time), it moves high-judgment
planning prose into a script, it adds a packaging surface that must join the `.gitattributes` LF pin
and the `ptp-workflow-cache-heal` CRLF glob, and it makes the serial fallback a second code path
instead of the same one. Risk: high; effort: high; reversibility: poor (the script becomes the
load-bearing sequencing mechanism); blast radius: new packaging surface.

**Do nothing and accept the serial planning stage.** Zero risk, zero effort, and it remains correct.
Rejected because the epic exists precisely to remove this wait, this is the case the user named
explicitly ("in the plan-decompose"), and the safety argument here is structural rather than
probabilistic — declining it would mean declining the one fan-out ptp can prove safe.

## Design

**Beat 1 — outer session (unchanged content, plus token parsing).** Epic allocation via
`ptp-change-selector` §4, then the branch guard once — that order, because the guard derives a
fresh-request branch name (`ptp/epic-XXXX`) from the allocated epic; then the step-1
gather-and-gate carrying the guaranteed-abort
"implementation already started" STOP. This must stay outer for the reason already stated in the
command — a guaranteed abort must never spawn — now strengthened, since it must also never fan out.
Newly added: parse and strip the `parallel:on|off` token per `ptp-parallel-fanout` (which defines the
grammar by reference to `ptp-run-at-model`'s `fast:` switch), **before** the change-id/request
classification and **before** any branch-name derivation, so an invalid token refuses before a branch
is cut. `fast:` parsing is unchanged and independent; `model:` is not added.

**Beat 2 — one `ptp-run-at-model` main run at the `opus.high` target** — a foreground Agent-tool
subagent when `roles.main=claude`, one write-capable `codex exec` run when `roles.main=codex` —
**(steps 2-3, plus step 4 on the split path only, plus a structured return).** Content is unchanged: the autonomous decompose brainstorm, the
split-or-fall-back decision, and — **only when step 3 decided to split** — the preserve-then-delete
of the monolith (deletion stays here; it is serial work that gains nothing from fan-out). On the
fallback path step 4 is skipped exactly as today, so the monolithic folder is never deleted out from
under the single `/ptp:plan` that is about to receive its id. What changes is that the beat *ends* by
returning, rather than continuing into per-slice planning. The return is:

```
PLAN-MULTIPLE-SLICES
XXXX_01_<desc> | depends: - | scope: <one-line scope>
XXXX_02_<desc> | depends: XXXX_01_<desc> | scope: <one-line scope>
```

or, when step 3 decides the work is one coherent unit:

```
PLAN-MULTIPLE-FALLBACK
<the id or request to hand to a single /ptp:plan>   (exactly one non-empty line)
```

On that path the outer session invokes `/ptp:plan` once with the payload as an ordinary top-level
command invocation — `/ptp:plan` runs its own `ptp-run-at-model` main run at its own target, so the
deterministic-model guarantee the pre-change inline fallback had is preserved.

Every slice id is **pre-allocated here**, before any member starts — this is what makes safety
condition 1 structural rather than probabilistic.

**Beat 3 — outer session (fan out, join, verify, report).** In order:

1. Assert the four `ptp-parallel-fanout` conditions explicitly: disjoint writes (each member's work
   product is only its own pre-allocated `openspec/changes/<id>/`; ledger and CSV writes into the
   shared `ptp-telemetry` store are the contract's closed exception and do not defeat the
   condition), no git in members (the guard ran in beat 1;
   members reach only the no-op path), order-independent aggregation (sort by ascending change id),
   join-then-gate (verify and report only after every member returns).
2. Resolve the effective decision — valid token if present, else resolved `parallel.mode`. `off`, or
   any unestablished condition, ⇒ run members serially in ascending story order.
3. Fan out, capped by `parallel.maxConcurrency` and batched per the contract. Each member is exactly
   one main run started by the outer session in the direction `ptp-agent-roles` resolves — at the
   default `roles.main=claude`, one foreground Agent-tool subagent at `opus.high` with the effort
   directive injected; when `roles.main=codex`, one write-capable `codex exec` run at the resolved
   `codex.model`/`codex.reasoningEffort`. Its prompt MUST carry: *you are
   already the `ptp-run-at-model` main run for this slice — run `/ptp:plan`'s steps 2-6 inline in your
   own context; do NOT invoke `ptp-run-at-model`; do NOT start any further main run — no Agent, no
   Workflow, no nested `codex exec`; your branch guard is a no-op.* Members run at the `opus.high`
   target because no slice `effort.md` exists yet at planning time — that file is an apply-stage
   input this command's members produce.
4. Join every member, recording failures rather than dropping them.
5. Verify cross-references serially in the outer session: read each slice's `proposal.md`, confirm
   the split cross-reference line, append it if missing — keeping the one sanctioned proposal-edit
   exception in a single place.
6. Emit the step-6 report sorted by ascending change id, listing every member's outcome plus the two
   non-member fields step 6 already required — whether a monolithic plan was deleted (and which id)
   and the exact next command `/ptp:apply <first-slice-id>` — and never
   chaining `/ptp:apply`.

**Error handling.** An unparseable, empty, or sentinel-less beat-2 return is a **refusal** — never
"zero slices planned" reported as success. A member that fails is reported as failed within an
otherwise-complete report; the command does not present a partial result as success. An invalid
`parallel:` token refuses in beat 1 before anything is spawned.

**Unchanged.** The hard-rules block, the fallback-to-single-`/ptp:plan` path, the no-umbrella-doc
rule, the preserve-then-delete ordering, the autonomous no-clarifying-questions contract, and the
never-chain-`/ptp:apply` rule. This slice changes where work runs and whether it overlaps — not what
the command decides.

## Risks & edge cases

- **The beat-2 → beat-3 handoff is a new parsing boundary.** Mitigated by a sentinel line, a strict
  pipe-delimited format, a uniqueness-and-ordering check on the slice ids, a one-line fallback
  payload requirement, and refusing on anything unparseable.
- **Partial failure is newly possible** — under fan-out, later members have already run when an
  earlier one fails, and the serial path now adopts the same join-then-gate semantics rather than an
  unspecified early stop. Join-then-gate makes this explicit in the report; a partial result is
  never success, and no `/ptp:apply` next command is offered when any member failed.
- **Peak burn and rate limits** with N concurrent `opus.high` agents. Bounded by
  `parallel.maxConcurrency` (default 3) and by `parallel.mode` shipping `off`.
- **The restructure lands even with parallelism off**, so a bug in the beat split would regress the
  serial path too. Mitigated by carrying today's steps 2-4 and 5-6 across verbatim wherever their
  content is untouched — the decomposition rules, the split-or-fall-back decision, and the
  preserve-then-delete ordering are unchanged — and confining new text to the three deliberate
  additions: the beat-2 handoff, the fan-out/serial decision, and the report's sort plus per-member
  outcome list.
- **Concurrent telemetry writers.** Each member is a `ptp-run-at-model` main run and brackets its own
  ledger run, so this is ptp's first genuinely concurrent telemetry write. Slice `0034_01` verified
  that the existing protocols already tolerate it — the append-only NDJSON ledger (one complete line
  per append, no read-before-write, no line rewritten) and the CSV dual-write's
  uniquely-named-temp-plus-atomic-rename initialization — and named those writes as the closed
  exception to write-disjointness. No telemetry change is needed here.
- **Empty or single-slice decomposition.** Step 3's split rule is "≥ 2 independently-shippable
  slices", so a one-slice list is not a split — that decision must come back as
  `PLAN-MULTIPLE-FALLBACK`. Zero or one slice line under `PLAN-MULTIPLE-SLICES` ⇒ refusal (see
  above), never a silent success and never a one-member pseudo-fan-out.
- **Fallback path.** `PLAN-MULTIPLE-FALLBACK` skips step 4 and beat 3 entirely — the monolithic
  folder is left intact — and the outer session invokes a single `/ptp:plan` and reports that no
  split was needed.
- **Pre-existing defect, recorded not fixed:** `openspec/specs/plan-multiple/spec.md` requires the
  preserved brainstorm to go to `openspec/brainstorm/` (singular) and asserts that this is distinct
  from `openspec/brainstorms/` (plural), while `commands/plan-multiple.md:80-82` writes to the plural
  directory — which is also what the repository actually contains. Spec and implementation
  contradict. Out of scope here (a correctness bug unrelated to parallelism); it warrants its own
  change and is recorded so the restructure does not carry it silently.

## Impact

- **Spec capabilities:** `plan-multiple`
  (`openspec/changes/0034_02_plan-multiple-fanout/specs/plan-multiple/spec.md`) gains the three-beat
  structure, the fan-out adoption, the handoff contract, and the deterministic report requirements.
  `run-at-model` and `parallel-fanout` are consumed as amended/defined by `0034_01`, not modified.
- **Backwards compatibility:** preserved at the default. `parallel.mode` ships `off`, under which the
  command's observable behavior — slices planned in ascending story order, same artifacts, same
  report content — is unchanged.
- **Docs:** README gains a version-history entry; the `parallel.mode` configuration subsection added
  by `0034_01` gains a note that `/ptp:plan-multiple` is its first consumer.
- **Telemetry:** no change. Members bracket their own ledger runs using the existing protocol,
  verified concurrent-safe in `0034_01`.
- **Migration:** none.

## Success criteria

- `commands/plan-multiple.md` describes three beats, with per-slice planning in the outer session and
  beat 2 ending at a structured return.
- The command states all four `ptp-parallel-fanout` conditions and where each is established.
- Each member's prompt carries the run-inline / start-no-further-main-run / branch-guard-is-a-no-op
  directives.
- With no `parallel` config and no token, running `/ptp:plan-multiple` on a multi-slice request in
  which every member succeeds produces the same slices, the same artifacts, and the same report
  content as before this change.
- A run in which any member fails reports every member outcome, names the failed and unverified
  slices, and offers no `/ptp:apply` next command — on the serial path as well as the parallel one.
- `parallel:on` with all conditions met produces a report sorted by ascending change id whose
  content is a pure function of the joined member results plus beat-2's terminal metadata —
  permuting member completion order
  changes nothing in it. (The claim is completion-order stability, not byte-identity across two
  independent runs, which no LLM-authored report can guarantee.)
- `parallel:true`, or both `parallel:on` and `parallel:off`, refuses before the branch guard and
  reports every detected candidate.
- An unparseable beat-2 return, or a `PLAN-MULTIPLE-SLICES` return with fewer than two slice lines,
  produces a refusal, not an empty success.
- On the `PLAN-MULTIPLE-FALLBACK` path the monolithic `openspec/changes/<id>/` folder still exists
  when the single `/ptp:plan` is invoked with its id.
- `commands/full-plan.md`, `skills/ptp-full/SKILL.md`, `commands/apply.md`, and
  `workflows/ptp-full-apply.js` are unchanged by this slice.
- `npx -y openspec validate 0034_02_plan-multiple-fanout --strict` passes.
