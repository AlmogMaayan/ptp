# full-apply-review-target — delta for `0049_03_full-apply-review-agent-effort`

A **new** capability. It owns, for the `ptp-full-apply` Workflow substrate only, the review agent's
spawn target, the freshly evaluated fix target that governs its inline fix work, and the bounded
dispatch of that target's model half across the one spawn boundary the substrate has.

**Scope boundary.** This capability governs `workflows/ptp-full-apply.js` and `agents/ptp-review.md` —
the substrate that reaches its agents through the Workflow `agent()` API with **no** `ptp-run-at-model`
and **no** skill indirection. It does **not** govern the skill-driven review call sites
(`ptp-review-loop` and the `-full` orchestrators), whose fix-pass consumption is
`0049_02_review-fix-dispatch-target`'s; and it does **not** define the fix-scoped `/ptp:effort` mode,
which is `0049_01_fix-effort-evaluation`'s and is consumed here by reference only.

## ADDED Requirements

### Requirement: The ptp-full-apply review agent's model and effort are per-story args, not literals

`workflows/ptp-full-apply.js` SHALL spawn each story's review agent at a **resolved review target**
rather than at the literals `model: 'opus'` and `Work at **high** effort`. The per-story `stories` entry
SHALL therefore carry two additional optional fields — `reviewModel` and `reviewEffort` — giving the
shape `{ id, model, effort, reviewModel, reviewEffort }`. `fast` and `telemetry` SHALL remain
**top-level** args and SHALL NOT become per-story.

The script SHALL resolve each field by **strict membership** in its closed vocabulary — `reviewModel` in
`haiku` / `sonnet` / `opus`, `reviewEffort` in `low` / `medium` / `high` / `xhigh` — and SHALL fall back
to `opus` and `high` respectively for an absent, `null`, non-string, or unrecognized value. Those two
fallbacks are exactly the literals being replaced, so a launch that supplies neither field — a resume,
a hand-built launch, or any caller predating this capability — SHALL spawn the review agent at the same
model and render the same effort as before this capability. A fallback that fired because a *supplied*
value was unrecognized SHALL be recorded in the workflow's existing per-story `log(...)` line, which
SHALL also record the resolved review target alongside the apply target it already records.

The review prompt's effort clause SHALL be rendered from the resolved `reviewEffort` through the
**existing** `effortDirective()` helper, in the same form the apply prompt already uses — no second
effort vocabulary and no second directive helper SHALL be introduced. The review prompt SHALL
additionally state the model the agent is running on, because an agent cannot otherwise know it and the
model comparison required below depends on it.

The producers of `stories` — `commands/full-apply.md`, `commands/full.md`, `skills/ptp-full/SKILL.md`,
and the documented handoff snippet in `skills/ptp-full-apply/SKILL.md` — SHALL derive the two fields
from the story's `effort.md` pair they already parse, by this rule: **`reviewModel` is the story's model
floored at `sonnet`; `reviewEffort` is the story's effort floored at `high`.** A missing or unparseable
`effort.md` SHALL continue to yield `opus.high` for both the apply target and the review target, and
SHALL continue to be noted. All four documented occurrences SHALL be updated together; an occurrence
still showing `{ id, model, effort }` is a defect, because either launch path could otherwise silently
drop the review target.

No surface SHALL continue to advertise that review "always runs at `opus.high`" or that the review agent
is spawned at a hardcoded `opus` — specifically `commands/full-apply.md`, `commands/full.md`,
`skills/ptp-full-apply/SKILL.md`, `skills/ptp-full/SKILL.md`, and `README.md`. `commands/full-plan.md`
runs no apply stage and SHALL NOT change behaviorally; it SHALL only clarify that the `opus.high` it
names is a plan-phase target and says nothing about code-review targets.

#### Scenario: A launch that omits the review fields reproduces the previous spawn

- **WHEN** the workflow is launched with `stories` entries carrying only `{ id, model, effort }` —
  including a resume from a stored run id
- **THEN** `reviewModel` resolves to `opus` and `reviewEffort` to `high`, and that story's review agent
  is spawned at the same model and given the same effort level as before this capability

#### Scenario: An unrecognized supplied value falls back and is logged

- **WHEN** a story entry carries `reviewModel: 'gpt'` or `reviewEffort: 'HIGH'` or a non-string value
- **THEN** the strict membership check rejects it, the resolved target is `opus` / `high`, and the
  per-story log line records that a supplied value was unrecognized — the run is not halted

#### Scenario: A sonnet story reviews at sonnet.high

- **WHEN** a story's `effort.md` line 1 reads `sonnet.medium`
- **THEN** the producer emits `reviewModel: 'sonnet'` and `reviewEffort: 'high'`, and that story's
  review agent is spawned at `sonnet` with a `high` effort directive rendered through
  `effortDirective()`

#### Scenario: A haiku story is floored at sonnet

- **WHEN** a story's `effort.md` line 1 reads `haiku.low`
- **THEN** the producer emits `reviewModel: 'sonnet'` — never `haiku` — so finding confirmation is never
  performed by `haiku`, while the apply agent still runs at `haiku`

#### Scenario: An opus story is unchanged

- **WHEN** a story's `effort.md` line 1 reads `opus.medium` or `opus.xhigh`
- **THEN** the review target is `opus.high` or `opus.xhigh` respectively — never below today's model or
  effort — so the **spawn model, the resolved effort level, and the absence of any escalation** are what
  they were before this capability. This scenario asserts those three preserved properties only: the
  review prompt's text still changes (its effort clause is rendered through `effortDirective()` and a
  running-model line is added) and the fix work is still sized by evaluation, for every story including
  this one

#### Scenario: No surface still advertises an unconditional opus.high review

- **WHEN** the shipped text of `commands/full-apply.md`, `commands/full.md`,
  `skills/ptp-full-apply/SKILL.md`, `skills/ptp-full/SKILL.md`, or `README.md` is read
- **THEN** none of them states that review always runs at `opus.high` or that the review agent is
  hardcoded to `opus`; each states the resolved review-target rule instead

### Requirement: Each phase's fix work runs at a freshly evaluated fix effort

`agents/ptp-review.md` SHALL NOT instruct the agent to "always work at **high** effort" — neither in its
opening paragraph nor in its fast-mode paragraph. It SHALL instead instruct the agent to perform its
**review and confirmation** work at the effort named in its prompt, and its **fix** work at a separately
evaluated fix effort.

At each phase, once an iteration's **in-scope** finding set is frozen — after the two-part Filter, after
Confirm, and **before the first edit** — the agent SHALL invoke the fix mode defined by
`0049_01_fix-effort-evaluation` through its complete invocation contract
`/ptp:effort <change-selector> mode:fix`, supplying the id of the change under review as the selector
and reaching the command through its `Skill` tool as `ptp:effort` (that capability's "command-only, no
skill file" rule removes a `SKILL.md`, not the command's reachability from an agent). It SHALL evaluate
over that frozen finding set together with the change's `proposal.md`,
`design.md`, `tasks.md`, and spec deltas, obtaining a `{model}.{effort}` pair in the same lowercase
dot-joined vocabulary `effort.md` uses. It SHALL adopt the **effort** half as its deliberation
calibration for that iteration's fix work. It SHALL re-evaluate on any later iteration whose in-scope
finding set differs from the one it last evaluated, and MAY reuse the last result for an unchanged set.
Phase 2 SHALL evaluate independently of Phase 1, matching the existing rule that Phase 1's rejections
and its below-threshold bucket do not carry over.

This capability SHALL NOT define, restate, or duplicate the fix mode's rubric; it consumes it by
reference. Where the two disagree, `0049_01`'s definition wins.

**No fix work to size.** `0049_01` specifies that an absent or empty frozen finding set yields **no
recommendation**, that fix mode SHALL say so, and that this SHALL NOT be treated as an error. That
outcome is therefore **not** degradation and SHALL NOT be reported as one. When the frozen in-scope set
for an iteration is empty, or fix mode returns its no-recommendation result, there is by definition no
fix work to size: the agent SHALL make no edit on that account, SHALL keep the model and effort it was
spawned with, SHALL omit `fixTarget`, SHALL NOT set `fixTargetHonored: false` (there was no target to
honor or miss — it SHALL be omitted too), SHALL NOT return `FIX_TARGET_ESCALATION`, and SHALL proceed to
its normal terminal state exactly as it would have before this capability. This is the ordinary
converged case — an iteration whose in-scope set is empty is precisely the loop's exit condition — and
it SHALL NOT be recorded as a failure, a fallback, or a reason in `notes` beyond, at most, a neutral
statement that no fix sizing was required.

**Degradation.** If the fix mode is unavailable, errors, or returns a value that is neither a parseable
`{model}.{effort}` in the closed vocabularies **nor** the defined no-recommendation result above, the
agent SHALL keep the model and effort it was spawned
with, SHALL set `fixTargetHonored: false`, SHALL omit `fixTarget`, and SHALL record the reason in
`notes`. It SHALL NOT crash, SHALL NOT STOP, and SHALL NOT block convergence — the same posture the
existing `review.maxIterations`, `review.minSeverity`, `codex.mode`, and `effort.md` resolutions already
take.

Nothing else in the review protocol SHALL change: the two phases, their two independent
`MAX_ITERATIONS` caps, the single run-wide `MIN_SEVERITY` floor, the carry-over rejection list, the
manual-check drop, the severity partition, and the mandatory below-threshold listing in `notes` are all
untouched.

#### Scenario: A low-severity finding set is fixed at a lower effort than the review ran at

- **WHEN** a story spawned with a `high` review effort freezes an in-scope finding set of three Low
  findings and the fix mode returns `sonnet.low`
- **THEN** the agent adopts `low` as its deliberation calibration for that iteration's fix work, rather
  than the `high` its prompt named, and reports the target it used

#### Scenario: A changed finding set is re-evaluated

- **WHEN** a phase's second iteration produces an in-scope finding set different from its first
- **THEN** the agent re-invokes the fix mode for that iteration rather than reusing the earlier result

#### Scenario: Phase 2 evaluates its own fix target

- **WHEN** Phase 1 converged at one fix target and Phase 2 forms its own independent finding set
- **THEN** Phase 2 evaluates its own fix target rather than inheriting Phase 1's

#### Scenario: An empty finding set is not a degradation

- **WHEN** an iteration's frozen in-scope finding set is empty, or fix mode returns its defined
  no-recommendation result for such a set
- **THEN** the agent makes no edit, keeps its spawned model and effort, omits both `fixTarget` and
  `fixTargetHonored`, does not return `FIX_TARGET_ESCALATION`, records no failure or fallback reason,
  and reaches its normal terminal state — the outcome is the ordinary converged case, not degradation

#### Scenario: An unavailable fix mode degrades rather than halting

- **WHEN** the fix-scoped `/ptp:effort` mode cannot be invoked, errors, or returns an unparseable value
- **THEN** the agent continues at its spawned model and effort, sets `fixTargetHonored: false`, omits
  `fixTarget`, records the reason in `notes`, and still reaches its normal terminal state

#### Scenario: The agent no longer carries a hardcoded effort instruction

- **WHEN** the shipped text of `agents/ptp-review.md` is read
- **THEN** it contains no instruction to always work at **high** effort, in either its opening paragraph
  or its fast-mode paragraph

### Requirement: A fix target naming a more capable model escalates exactly once

The fix target's **model** half SHALL be honored at the only boundary where a model can change in this
substrate — an `agent()` spawn — and the agent SHALL never attempt fix work at a model its own
evaluation judged inadequate.

The agent SHALL compare the fix target's model against the model it is running on (supplied in its
prompt) over the ladder `haiku < sonnet < opus`:

- **Target model at or below the running model** → the agent SHALL fix inline exactly as before and
  SHALL set **both** `fixTargetHonored: true` **and** `fixTarget: "<model>.<effort>"` carrying the
  evaluated pair it acted on. Setting `fixTarget` is **not** exclusive to escalation: it is what makes
  an honored run's target auditable, and the *low-severity finding set* scenario below already requires
  the agent to report the target it used. Because a phase re-evaluates whenever its in-scope finding set
  changes, a run may act on several targets; `fixTarget` SHALL carry the **most recent** target acted
  on, and any earlier target SHALL be recorded in `notes` so no evaluation is lost. `fixTarget` is
  omitted only in the two cases named above — the no-fix-work-to-size case and the degradation case.
  A strictly lower target SHALL be noted as an over-provision and
  SHALL NOT trigger any de-escalation, re-spawn, or model change — running fix work on a more capable
  model than strictly needed is a cost observation, never a correctness problem.
- **Target model strictly above the running model** → the agent SHALL make **no edit** for that finding
  set and SHALL return `terminalState: "FIX_TARGET_ESCALATION"` with `fixTarget: "<model>.<effort>"`,
  `fixTargetHonored: false`, and a `notes` line naming the phase, its running model, and the target.

On receiving that state, `workflows/ptp-full-apply.js` SHALL re-spawn that story's review agent
**exactly once**, at the target's model with the target's effort, labelled distinctly from the first
review spawn, with a prompt directing it to run the whole protocol from a fresh review pass and
forbidding it from returning `FIX_TARGET_ESCALATION` itself. The **escalated run's** `terminalState`
SHALL be the value the convergence gate reads; the first run's result SHALL be retained in the story
record for reporting and SHALL NOT be read by the gate.

`FIX_TARGET_ESCALATION` SHALL NOT be gate-success and SHALL NOT be added to any list of green terminal
states. The script SHALL halt the story — without re-spawning — when that state arrives from a run that
was already the escalated run, or with an absent, unparseable, or non-escalating `fixTarget`, or from a
run already at the `opus` ceiling where the state is unreachable by construction. The halt reason SHALL
name the unhonorable escalation.

Because the producer floors `reviewModel` at `sonnet` and the ladder has three rungs, at most one strict
ascent is possible; the escalation is therefore bounded structurally rather than by a retry budget, and
no loop SHALL be introduced into the workflow script. For a story whose `reviewModel` is `opus` the
state is unreachable, so the path SHALL be dormant — it is a safety valve that makes a sub-`opus` review
target safe to use, not a stage every run performs.

`REVIEW_SCHEMA` SHALL gain `"FIX_TARGET_ESCALATION"` in its `terminalState` enum plus the optional
`fixTarget` (string) and `fixTargetHonored` (boolean) properties. `terminalState` SHALL remain the only
required property and the only gate key; `BOTH_PHASES_DONE`, `PHASE1_CAP`, and `PHASE2_CAP` SHALL keep
their exact meanings. `APPLY_SCHEMA`, the apply prompt, `agents/ptp-apply.md`, the apply gate, the
strict one-story-at-a-time sequencing, and the workflow's `{ results, halted, total }` return shape
SHALL be unchanged.

#### Scenario: A sonnet review escalates once to opus and converges

- **WHEN** a story whose review target is `sonnet.high` confirms a finding set whose fix mode returns
  `opus.high`
- **THEN** the first review agent makes no edit for that set and returns `FIX_TARGET_ESCALATION` with
  `fixTarget: "opus.high"`; the workflow re-spawns that story's review once at `opus` with a `high`
  effort directive; and the escalated run's `BOTH_PHASES_DONE` is what the convergence gate reads

#### Scenario: A cheaper fix target does not de-escalate

- **WHEN** a story running at `opus` evaluates a fix target of `sonnet.low`
- **THEN** the agent fixes inline at `opus`, sets `fixTargetHonored: true`, notes the over-provision, and
  no re-spawn occurs

#### Scenario: An opus story never escalates

- **WHEN** a story's resolved `reviewModel` is `opus`
- **THEN** no fix target can outrank it, `FIX_TARGET_ESCALATION` is unreachable, and the story runs
  exactly one review agent

#### Scenario: A second escalation halts rather than re-spawning

- **WHEN** an escalated review run returns `FIX_TARGET_ESCALATION`, or any run returns it with an
  absent or unparseable `fixTarget`
- **THEN** the workflow does not re-spawn again; it halts that story with a reason naming the
  unhonorable escalation, and the run does not continue to the next story

#### Scenario: The escalation state is never gate-success

- **WHEN** `FIX_TARGET_ESCALATION` reaches the convergence gate by any path
- **THEN** the story is treated as not converged and the whole run halts, exactly as for
  `PHASE1_CAP` and `PHASE2_CAP`

#### Scenario: Unrelated shapes are untouched

- **WHEN** the escalation path is added
- **THEN** `APPLY_SCHEMA`, the apply prompt, the apply gate, the one-story-at-a-time sequencing, and the
  workflow's `{ results, halted, total }` return shape are unchanged, and `terminalState` remains the
  only required review field

### Requirement: An escalated re-spawn contributes one more timing entry under the existing per-call rule

An escalated story SHALL surface **three** `timings` entries and a non-escalated story SHALL continue to
surface **two**, under the `telemetry` capability's existing rule that `timings` carries one entry per
`agent()` call in call order. The escalated review spawn is such a call, so the three entries are its
apply spawn, its first review spawn, and its escalated review spawn; the escalated entry SHALL carry a
label distinct from the first review spawn's.

This requirement adds **no** obligation to the `telemetry` capability's governing per-`agent()`-call
rule: three entries for a three-call story is that rule obeyed, not an exception to it. That
capability's two-call illustrations are reconciled by this change's own `telemetry` delta, which
narrows its two-entry scenario to the two-call story and adds a three-call companion. Where the
per-call rule and any two-call illustration appear to disagree for an escalated story, the per-call
rule governs.

The escalated spawn SHALL mint its `run_id` through the workflow's **existing** minting helper at the
moment its start timestamp is captured, and SHALL inject it through the workflow's **existing** prompt
note, adding no new telemetry helper, no new ledger field, and no new CSV column. The entire escalation
path SHALL stay behind the same top-level `telemetry` boolean the other two spawns already honor: when
telemetry is off, the escalated spawn SHALL capture no timestamp, mint no id, and inject no note.

#### Scenario: An escalated story surfaces three timing windows

- **WHEN** telemetry is on and a story escalates once
- **THEN** its per-story record's `timings` array holds three entries in call order — apply, review, and
  the escalated review — each with its own `run_id`, `t_start`, `t_end`, and a distinct `agent_label`

#### Scenario: A non-escalated story is unchanged

- **WHEN** telemetry is on and a story does not escalate
- **THEN** its `timings` array holds exactly the two entries it holds before this capability

#### Scenario: Telemetry off suppresses the escalated spawn's instrumentation too

- **WHEN** telemetry is off and a story escalates
- **THEN** the escalated spawn captures no timestamp, mints no run id, injects no telemetry note, and no
  `timings` property appears on the story record
