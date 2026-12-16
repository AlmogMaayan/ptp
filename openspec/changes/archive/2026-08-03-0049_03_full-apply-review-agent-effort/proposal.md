# 0049_03_full-apply-review-agent-effort

## Why

`workflows/ptp-full-apply.js` reads each story's plan-time `effort.md` to spawn its apply agent, then
four lines later spawns that story's review agent at a literal `model: 'opus'` with a literal
`Work at **high** effort` directive. The review agent both *reviews* and *fixes*, and the difficulty of
fixing a specific confirmed finding set is neither the difficulty of reviewing nor the plan-time
difficulty of applying — so the one agent in the loop whose work is genuinely unknown at launch time is
the only one whose model and effort are frozen constants.

## What Changes

- **`workflows/ptp-full-apply.js`** — the review spawn's `model: 'opus'` and its `Work at **high**
  effort.` prompt line are replaced by per-story `reviewModel` / `reviewEffort` args (defaults `opus` /
  `high`, strictly validated, reusing the existing `effortDirective()` helper). A bounded **fix-target
  escalation** re-spawn is added: when the review agent reports that the freshly evaluated fix target
  names a model more capable than the one it is running on, the script re-spawns that story's review
  **once** at that model, and the escalated run's `terminalState` is what the convergence gate reads.
- **`agents/ptp-review.md`** — *"Always work at **high** effort"* is replaced by "work at the effort
  named in your prompt", and a new **fix-target evaluation** section requires the agent to invoke
  `/ptp:effort`'s fix mode (`0049_01`) over each phase's frozen in-scope finding set, adopt the returned
  **effort** half for that phase's fix work, and either proceed or delegate on the **model** half. Its
  fast-mode paragraph loses the same restated hardcoding, and its return contract gains `fixTarget` /
  `fixTargetHonored` plus one new `terminalState` value.
- **`commands/full-apply.md`, `commands/full.md`** — the *"review always runs at `opus.high`"* /
  *"the review agent at `opus`"* advertising is replaced by the resolved review-target policy, and the
  **preflight-input pin** is re-based off the removed hardcode onto the union of resolved spawn targets.
- **`commands/full-plan.md`** — one clarifying sentence only; every `opus.high` it names is a plan-phase
  target this slice does not touch.
- **`skills/ptp-full-apply/SKILL.md`, `skills/ptp-full/SKILL.md`** — the `stories` shape, the handoff
  snippet, the loop description, and the resume note are aligned with the new args and the escalation.
- **BREAKING** (workflow-internal): the per-story `stories` entry shape gains two optional fields and
  `REVIEW_SCHEMA`'s `terminalState` enum gains a value. Both are additive with defaults that reproduce
  today's behavior for any launch that omits them.

## Context

The hardcoding is literal and sits in three files. `workflows/ptp-full-apply.js:117-139` computes
`const eff = s.effort || 'high'` and `const mdl = s.model || 'opus'` and threads both into the apply
agent's prompt (`Work at **${eff}** effort: ${effortDirective(eff)}`) and its spawn (`model: mdl`).
Lines 160-175 then build the review agent's prompt with the constant `` `Work at **high** effort. Fix
only confirmed findings inline. Do NOT commit. Do NOT archive.` `` and spawn it with the constant
`model: 'opus'`. `agents/ptp-review.md:9` carries the agent-side half — *"Always work at **high**
effort."* — restated at line 16 as *"it does **not** change your effort calibration (you still always
work at **high** effort)"*.

The advertising half is spread across four more surfaces. `commands/full-apply.md:6` states *"review
always runs at `opus.high`"*; line 8 states *"the review agent at `opus`"*; and line 34's
preflight-input pin justifies the whole fast-mode classification with *"the spawn set always contains
an opus agent, since the review agent is hardcoded `model: 'opus'`"*. `commands/full.md:29` and `:65`
repeat both claims. `skills/ptp-full-apply/SKILL.md` repeats them in its frontmatter description, its
handoff snippet (line 37), and its resume note (line 141); `skills/ptp-full/SKILL.md` repeats them at
line 27 (its posture paragraph) and line 68 (the prose after its launch snippet — line 62 is the
effort read, which states the `{ id, model, effort }` shape but makes no review-model claim).
`openspec/specs/fast-mode/spec.md` then encodes *"the workflow's review agent is
always spawned at `model: 'opus'`"* as a normative premise in two of its requirements.

The gap is that no surface in this substrate can express "the fix work is different work". The
`agent()` API takes `model` at spawn time and offers no effort parameter — effort is injected as the
prompt directive `effortDirective()` produces — and the workflow script is sandboxed to `agent()`,
`log()`, and `args` (see its own comment at lines 30-39), so it can read no file and evaluate nothing.
A freshly evaluated fix target therefore has to arrive from two directions at once: its effort half
from inside the running agent, its model half from a spawn boundary the script controls.

## Goals

- The review agent's spawn model and effort directive are **parameters with documented defaults**, not
  literals: no `model: 'opus'` and no `**high**` constant remains in the review spawn path.
- Each phase's **fix** work in `ptp-full-apply`'s review agent runs at an effort freshly evaluated from
  that phase's frozen in-scope finding set plus the change artifacts, via `0049_01`'s fix-scoped
  `/ptp:effort` mode — not at a constant, and not at the plan-time `effort.md` effort.
- When that evaluation names a **more capable model** than the running agent's, the fix work is
  performed at that model: the script re-spawns the story's review **once** at the requested model and
  the gate reads the escalated run's terminal state.
- A story whose `effort.md` names `opus` produces the same run it produces today (same review model,
  same or higher review effort, no escalation), so the change is cost-neutral where behavior was
  already correct.
- Every surface that advertises an unconditional `opus.high` review — two commands, two skills, and the
  two `fast-mode` requirements that encode the hardcode as a premise — states the resolved policy
  instead.
- A missing, unparseable, or unavailable input at any point degrades with a note and never halts a
  story that would otherwise converge.

## Non-goals

- **Not** defining the fix-scoped `/ptp:effort` mode. That is `0049_01`; this slice consumes it.
- **Not** wiring the fix target into skill-driven review call sites (`ptp-review-loop`,
  `/ptp:review-full`, `/ptp:review-plan-full`, the `-full` orchestrators). That is
  `0049_02`; this slice is the Workflow-`agent()` substrate only, which reaches its agents through
  neither `ptp-run-at-model` nor any skill indirection.
- **Not** changing the *review* (as opposed to fix) protocol: the two phases, the two independent
  `MAX_ITERATIONS` caps, the single run-wide `MIN_SEVERITY` floor, the carry-over rejection list, the
  manual-check drop, and the severity partition are all untouched.
- **Not** changing the apply agent, `agents/ptp-apply.md`, or `effort.md`'s format, rubric, or
  producers. `commands/effort.md`'s plan-time rubric is untouched.
- **Not** making the apply phase concurrent or otherwise disturbing the strict one-story-at-a-time
  sequencing `full-plan`'s *The apply phase is unchanged by the plan-phase fan-out* requires.
- **Not** introducing a second escalation, a retry budget, or any loop the script owns beyond the one
  bounded re-spawn.
- **Not** editing `openspec/specs/**` directly — spec deltas under this change folder are the only
  spec-facing output, synced by `/ptp:archive`.

## Alternatives considered

**A — effort-only (rejected).** Leave `model: 'opus'` alone and freshly evaluate only the fix effort,
which the agent can adopt unilaterally. *Risk:* low. *Effort:* smallest. *Reversibility:* trivial.
*Blast radius:* the workflow script and the review agent only — `fast-mode` would need no delta at all.
Rejected because it structurally cannot honor the model half of a `{model}.{effort}` contract, so
`0049_01`'s output would be half-consumed in this substrate and the two dials would drift: the request
explicitly asks for the correct newly evaluated **model** and effort for every review-fixing agent.

**B — full stage split (rejected).** Decompose the review agent into a read-only reviewer that returns
a frozen finding set plus a fix target, and a separate fixer the script spawns at that target, with the
script owning the iteration. *Risk:* high. *Effort:* largest by far. *Reversibility:* poor.
*Blast radius:* relocates `agents/ptp-review.md`'s entire two-phase loop — two independent caps, the
carry-over rejection list, the severity partition — into a sandboxed script that cannot read a file,
and marshals every finding through JSON on every iteration. Rejected as disproportionate to the
observation, and as a direct conflict with the deliberate simplicity of this sequential loop.

**C — seed, evaluate inside, escalate once (chosen).** Seed the review spawn from the story's
`effort.md` under a conservative floor policy; evaluate the fix target inside the agent once findings
are frozen; adopt the effort half inline; delegate the model half back to the script, which re-spawns
once. *Risk:* moderate and bounded — the worst case is one extra review pass for one story.
*Effort:* moderate. *Reversibility:* good; every new field is additive with a today-reproducing default.
*Blast radius:* one script, one agent contract, two commands, two skills, two spec capabilities. Chosen
because it is the only option that honors both dials without relocating the loop, and because its
escalation path is provably unreachable for the `opus.*` stories that already behave correctly.

**D — outer-session pre-evaluation (rejected).** Have the command evaluate a fix target per story
before launching, and pass it in `args`. Rejected on a factual ground: `0049_01`'s fix mode takes a
**frozen finding set** as input, and no finding exists before the review runs. A pre-launch value could
only re-derive the plan-time recommendation under a new name.

## Design

**Two dials, two consumption points.** `model` is fixed at `agent()` spawn and cannot be changed by a
running agent (which, per `agents/ptp-review.md`'s frontmatter, has no `Agent` tool). `effort` is not a
model parameter at all in this substrate — it is the prompt directive `effortDirective()` renders — so
a running agent can re-calibrate it freely. The fix target's effort half is therefore honored *inside*
the review agent, and its model half *only* at a spawn boundary the script controls.

**Seed.** `commands/full-apply.md` step 2 (and `commands/full.md` step 3 / `skills/ptp-full/SKILL.md`
Phase B, which build the same `stories` array) derive two extra per-story fields from the `effort.md`
they already read: `reviewModel` = the story's model floored at `sonnet`; `reviewEffort` = the story's
effort floored at `high`. A missing or unparseable `effort.md` keeps today's `opus` / `high`. The
workflow reads them with strict validation against the closed vocabularies and falls back to
`opus` / `high` on anything unrecognized, logging the fallback — so a hand-built or resumed launch that
omits them is byte-identical to today on both the spawn and the model.

**Evaluate.** `agents/ptp-review.md` gains a *Fix-target evaluation* section: at each phase, once the
in-scope finding set for an iteration is frozen (after the manual-check drop and the severity
partition, after confirmation, before the first edit), invoke `/ptp:effort`'s fix mode per `0049_01`
over that finding set plus `proposal.md` / `design.md` / `tasks.md` / the spec deltas, obtaining
`{model}.{effort}`. Adopt the **effort** half as the deliberation calibration for that iteration's fix
work. Re-evaluate on any iteration whose in-scope finding set differs from the previous one's.

**Dispatch.** Compare the returned model against the model the agent is running on, over the ladder
`haiku < sonnet < opus`:

- *equal or lower* → fix inline; record `fixTargetHonored: true` and note the over-provision if any.
- *higher* → **do not fix**. Return `terminalState: "FIX_TARGET_ESCALATION"` with
  `fixTarget: "<model>.<effort>"` and `fixTargetHonored: false`, having made no edit for that finding
  set. The script re-spawns the same story's review once, at `fixTarget`'s model with `fixTarget`'s
  effort, marking the prompt as the escalated run; that run performs the whole protocol from a fresh
  review pass and is forbidden from escalating again. Its terminal state replaces the first's for the
  convergence gate.
- An escalation reported by an already-escalated run, or by a run already at the `opus` ceiling, is a
  **contract violation**: the script halts that story with an explicit reason rather than re-spawning.

**Degradation.** If the fix mode is unavailable, errors, or returns something unparseable, the agent
keeps its spawned model and effort, sets `fixTargetHonored: false` with `fixTarget` absent, and records
the reason in `notes`. It never halts and never blocks convergence.

**Fast mode.** The Opus-only note rule collapses to one condition covering both prompts — append iff
the posture is on and *that agent's resolved model* is `opus` — and the preflight-input pin is re-based
from the removed hardcode onto the union of resolved spawn targets (which, for `/ptp:full`, always
contains the plan phase's `opus.high`). See `specs/fast-mode/spec.md` in this change.

**Telemetry.** The escalated re-spawn is a third `agent()` call and therefore contributes a third
`timings` entry, labelled `review:<id>#esc`, in call order — which is exactly what the `telemetry`
capability already requires ("one per `agent()` call in call order"), so it needs no delta.

## Risks & edge cases

- **A `sonnet` review misses what an `opus` review would have caught.** The escalation valve fires on
  *fix* difficulty, not on *review* difficulty, so a finding a `sonnet` reviewer never forms is never
  escalated. Mitigated by the seed policy tracking the plan-time model — the repo's own considered
  statement of the change's difficulty — and by the `sonnet` floor, which keeps `haiku` out of
  confirmation work entirely. Accepted, and recorded in `design.md` as the one genuine behavior
  trade-off of this slice.
- **Escalation loops.** Bounded structurally: one re-spawn per story, the escalated run is told it may
  not escalate, and a second escalation halts rather than re-spawns.
- **Cost regression.** Worst case is one extra review pass for one story, reachable only when the seed
  is below `opus` — i.e. never for the `opus.*` stories that dominate this repo.
- **The fast-mode announcement changes for all-`sonnet` story sets.** Previously guaranteed
  verified-on-or-advisory; now legitimately the non-opus no-op. This is the pin telling the truth
  rather than a regression, and the corresponding `fast-mode` scenario is inverted deliberately.
- **`0049_01` lands with a different interface than assumed.** `tasks.md` opens with a gate task that
  reads `0049_01`'s shipped artifacts and STOPs rather than inventing a second rubric.
- **A resumed workflow run (`resumeFromRunId`) whose stored args predate this change.** Absent
  `reviewModel` / `reviewEffort` fall back to `opus` / `high` — the pre-change spawn exactly.
- **An unrecognized `terminalState` reaching the gate.** `FIX_TARGET_ESCALATION` is deliberately *not*
  gate-success; it is handled by the script before the gate, and any path that leaks it to the gate
  halts, matching how every other non-`BOTH_PHASES_DONE` state behaves.

## Impact

- **Spec capabilities.** `full-apply-review-target` — **new** capability, added by this change, owning
  the review spawn target, the fix-target evaluation and dispatch contract, and the escalation bound.
  `fast-mode` (`openspec/specs/fast-mode/spec.md`) — three requirements modified, because two encode
  "the review agent is always spawned at `model: 'opus'`" as a normative premise and the third fixes
  the `stories` entry shape. `telemetry` (`openspec/specs/telemetry/spec.md`) — **one** requirement
  modified (*The workflow fan-out measures timing without writing files*). Its governing per-`agent()`-call
  timings rule is correct as it stands and is left untouched; what moves is (a) its two-entry scenario
  and supporting prose, which are written for the two-call story and would otherwise contradict this
  change's three-entry escalated-story requirement, and (b) its "both agent prompts are byte-identical"
  clause, which this slice's review-prompt rewrite breaks for every run regardless of telemetry. See
  `design.md` §3. `full-plan` is **not** modified: the apply phase remains strictly sequential.
- **Backwards compatibility.** N/A — pre-production. Every new field is additive and defaults to
  today's constants, so an omitting launch (including a resume) resolves the **same spawn model and the
  same effort level** and never escalates. This is a claim about the two dials, not byte-identity: the
  review prompt's text changes for every run (the effort clause is rendered through `effortDirective()`
  and a running-model line is added), and fix work is sized by evaluation rather than fixed at `high`.
  See `design.md` §1a.
- **Docs.** `README.md` line 763 repeats *"review always runs at `opus.high`"* and is updated with the
  command text.
- **Telemetry.** No record-shape change, no new helper, no new ledger field, no new CSV column; an
  escalated story emits three `timings` entries instead of two, under the existing per-call rule. The
  `telemetry` delta narrows one scenario and re-scopes one byte-identity clause so that rule's
  two-call illustrations stop reading as a cap — see the `Spec capabilities` bullet above.
- **Migration.** None. No store, no persisted state, no config key added.

## Success criteria

1. `rg -n "model: 'opus'" workflows/ptp-full-apply.js` returns nothing, and the review prompt's effort
   clause is rendered from a variable through `effortDirective()`.
2. `rg -n 'always work at \*\*high\*\*' agents/ptp-review.md` returns nothing.
3. `rg -n 'review always runs at .opus\.high.' commands/ skills/ README.md` returns nothing.
4. No surface justifies the fast-mode preflight pin with "the review agent is hardcoded `model:
   'opus'`"; `commands/full-apply.md` and `commands/full.md` both state the union-of-targets rule.
5. `agents/ptp-review.md` documents the fix-target evaluation, its degradation, the ladder comparison,
   the one-escalation bound, and the `fixTarget` / `fixTargetHonored` / `FIX_TARGET_ESCALATION`
   additions to its return contract.
6. The workflow's `stories` handoff snippet reads `{ id, model, effort, reviewModel, reviewEffort }` in
   all four documented occurrences (`commands/full-apply.md`, `commands/full.md`,
   `skills/ptp-full/SKILL.md`, `skills/ptp-full-apply/SKILL.md`), and `fast` remains top-level.
7. `node --check workflows/ptp-full-apply.js` passes and the file contains no CRLF.
8. `npx -y openspec validate 0049_03_full-apply-review-agent-effort --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0049_03_full-apply-review-agent-effort\brainstorm.md`
- Grounding files read: `E:\git\AlmogMaayan\ptp\workflows\ptp-full-apply.js`,
  `E:\git\AlmogMaayan\ptp\agents\ptp-review.md`, `E:\git\AlmogMaayan\ptp\agents\ptp-apply.md`,
  `E:\git\AlmogMaayan\ptp\commands\full-apply.md`, `E:\git\AlmogMaayan\ptp\commands\full.md`,
  `E:\git\AlmogMaayan\ptp\commands\full-plan.md`, `E:\git\AlmogMaayan\ptp\commands\plan.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-full-apply\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\fast-mode\spec.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\full-plan\spec.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\effort-rubric\spec.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\telemetry\spec.md`

Part of splitting "the model effort for fixing review comments in both plan and apply (implementation)
may be different than the one was required for the initial plan and apply. for every review fixing
agent select the correct newly evaluated model effort" into slices 0049_01_fix-effort-evaluation,
0049_02_review-fix-dispatch-target, 0049_03_full-apply-review-agent-effort.

**Dependencies.** This slice hard-depends on **`0049_01_fix-effort-evaluation`** alone: it consumes
that slice's fix-scoped `/ptp:effort` mode by reference, and `tasks.md` task 0 is a gate that reads
`0049_01`'s shipped artifacts and **STOPs** if the mode does not exist or does not return the closed
`{model}.{effort}` vocabularies this slice validates against. It does **not** depend on
`0049_02_review-fix-dispatch-target`: that slice is the consumer for the *skill-driven* review call
sites, is an explicit non-goal here (see *Non-goals*), and shares no file with this one. Task 0 reads
`0049_02` only so the agent-side wording of the two consumers stays consistent in contract — a
consistency read, not a blocking dependency — so this slice may be applied before, after, or
independently of `0049_02`.
