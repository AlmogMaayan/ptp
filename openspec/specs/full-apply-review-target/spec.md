# full-apply-review-target Specification

## Purpose
TBD - created by archiving change 0049_03_full-apply-review-agent-effort. Update Purpose after archive.

## Requirements

### Requirement: The ptp-full-apply review agent's model and effort are per-story args, not literals

`workflows/ptp-full-apply.js` SHALL spawn each story's review agent at a **resolved review target**
rather than at the literals `model: 'opus'` and `Work at **high** effort`. The per-story `stories` entry
SHALL therefore carry two additional optional fields — `reviewModel` and `reviewEffort` — giving the
shape `{ id, model, effort, reviewModel, reviewEffort }`. `fast` SHALL remain a
**top-level** arg and SHALL NOT become per-story.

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

### Requirement: The per-slice review-convergence gate is exhaustive and reads the final review

`workflows/ptp-full-apply.js` SHALL gate every story **that reached the review phase** on its review
having converged. A story whose apply did not reach `stageReached === 'completed'` never reaches this
gate at all — the existing apply gate halts the run before a review agent is spawned for it — so the
two gates are sequential and neither is a fallback for the other. For every story that does reach it,
the review gate SHALL treat
`"BOTH_PHASES_DONE"` as the **only** value that passes that gate. The gate SHALL be expressed as an
allowlist of that single value rather than as a denylist of known-bad values, so that any terminal
state added to `REVIEW_SCHEMA` in future — and any value arriving from a resumed or hand-built run —
is non-green **by construction** rather than by having been enumerated.

The value the gate reads SHALL be the story's **final** review result: the escalated run's result for
a story that escalated, and the sole run's result otherwise. A superseded pre-escalation result SHALL
be retained in the story record for reporting only and SHALL NOT be read by the gate, so a green first
run can never be resurrected past an escalated run that did not converge.

A review result that is **absent, null, or otherwise unavailable** SHALL fail the gate. Absence SHALL
NOT be read as success, as a skip, or as a reason to continue.

Failing the gate SHALL record the story in the workflow's `halted` field with a reason naming the
terminal state observed, and SHALL **stop the story loop** — no later story's apply agent SHALL be
spawned. This is what prevents a later slice from being applied on top of code whose review did not
converge, and it is why the epic-level collapse in `backlog-run` can be all-or-nothing without
performing a second convergence check of its own.

The `FIX_TARGET_ESCALATION` halt SHALL continue to be evaluated **before** this gate, so that value
never reaches the gate as a terminal state. That ordering is deliberate and load-bearing — it is what
keeps the gate's single-value comparison exhaustive — and SHALL NOT be folded into the convergence
gate as a second allowed or disallowed value.

`/ptp:full` Phase B SHALL reach this gate through the `ptp:ptp-full-apply` workflow launch and SHALL
NOT provide any alternative apply path, any second convergence gate of its own, or any bypass that
could mark a slice applied-and-accepted without this gate having passed. A slice whose apply did not
reach `stageReached === 'completed'` SHALL likewise halt the run under the existing apply gate; this
requirement adds no new apply-stage rule, naming that gate only to fix its position ahead of this one.

This requirement records verified existing behavior as a regression lock. It SHALL NOT be read as
introducing a new gate, a new terminal state, a new field, or any change to
`workflows/ptp-full-apply.js`, `skills/ptp-full/SKILL.md`, or the workflow's
`{ results, halted, total }` return shape.

#### Scenario: Only BOTH_PHASES_DONE passes the gate

- **WHEN** a story's final review returns `terminalState: "PHASE1_CAP"` or `"PHASE2_CAP"`
- **THEN** the story is recorded in `halted` with a reason naming that terminal state, and the story
  loop stops without spawning the next story's apply agent

#### Scenario: An unrecognized terminal state is non-green by construction

- **WHEN** a story's final review returns a `terminalState` the gate has never been updated to
  recognize
- **THEN** it fails the gate, because the gate admits exactly `"BOTH_PHASES_DONE"` and tests no
  denylist — the run halts rather than proceeding on an unrecognized verdict

#### Scenario: The escalated run's result is the one the gate reads

- **WHEN** a story's first review returns `FIX_TARGET_ESCALATION`, the workflow re-spawns the review
  once at the target model, and that escalated run returns `PHASE2_CAP`
- **THEN** the gate reads the escalated run's `PHASE2_CAP` and halts, and the retained
  pre-escalation result is used only for reporting and does not make the story green

#### Scenario: An absent review result halts rather than passing

- **WHEN** a story's review agent returns no result at all — a null payload, or a result rejected
  before it reached the gate
- **THEN** the gate treats the story as not converged and halts the run, absence never being read as
  success or as a skip

#### Scenario: A halted story stops every later story

- **WHEN** the second of four stories fails the convergence gate
- **THEN** the third and fourth stories' apply agents are never spawned, so no code is applied on top
  of a slice whose review did not converge

#### Scenario: Phase B reaches the gate with no bypass

- **WHEN** `/ptp:full` enters Phase B after full plan convergence
- **THEN** it runs the cache-heal step and launches the `ptp:ptp-full-apply` workflow with the captured
  slice ids, and every slice's acceptance passes through that workflow's convergence gate — Phase B
  defines no second gate, no alternative apply path, and no bypass

#### Scenario: The escalation halt is evaluated before the convergence gate

- **WHEN** a story produces an escalation that cannot be honored
- **THEN** that halt is recorded before the convergence gate is evaluated, so `FIX_TARGET_ESCALATION`
  never reaches the gate as a terminal state and the gate's single-value comparison remains exhaustive

### Requirement: The workflow threads each story's review tally to its launcher

`workflows/ptp-full-apply.js`'s `REVIEW_SCHEMA` SHALL carry an **optional** `reviewTally` object —
the reviewer-keyed tally `0059_01_review-cycle-tally-capture` defines — so a review agent's returned
tally survives the structured-result boundary. It SHALL NOT be added to the schema's `required` list,
and no gate SHALL read it: `terminalState` remains the only gate key and `BOTH_PHASES_DONE` its only
gate-success value.

Each story record the workflow returns **for a story whose review call was reached** — the records
carrying `applyOk: true`, exactly the records that carry `fixCounts` today — SHALL carry a
`reviewTally` field derived from the **final** review result for that story (the escalated run's when
an escalation was honored), set to the string `"unknown"` when that result is absent or carries no
tally — never to zeroes. The apply-failure record, which carries no `fixCounts` today because no
review ran, SHALL likewise carry **no** `reviewTally` field: its story lands in the `never-started`
bucket, which renders no table, so a field there would assert a review that never happened. The first
run's result,
including its own tally, SHALL remain available under the existing `reviewEscalatedFrom` field, which
is unchanged. The workflow SHALL read no file for a tally: its sandbox has no file access, so the
returned value is the only in-run source.

The workflow's `args`, its agent prompts, and its halt
and escalation rules SHALL be unchanged by this requirement, so a launch that supplies nothing new
behaves exactly as before.

#### Scenario: A returned tally reaches the story record

- **WHEN** a story's review agent returns a `reviewTally` object with its `BOTH_PHASES_DONE` result
- **THEN** the workflow's story record for that story carries that tally, the run continues to the
  next story, and no gate decision is affected

#### Scenario: A missing tally becomes unknown, not zeroes

- **WHEN** a story's review result is `null`, or carries no `reviewTally`
- **THEN** the story record's `reviewTally` is the string `"unknown"`, and the halt decision is taken
  exactly as it is today

#### Scenario: An apply-failure record carries no tally field at all

- **WHEN** a story's apply does not complete, so its review call is never reached and the workflow
  pushes the apply-failure record
- **THEN** that record carries no `reviewTally` field, exactly as it carries no `fixCounts` field
  today, and the halt decision is taken exactly as it is today

#### Scenario: An escalated story records the escalated run's tally

- **WHEN** a story's review escalates once and the escalated run returns a tally
- **THEN** the story record's `reviewTally` is the escalated run's, and the first run's result and
  tally remain under `reviewEscalatedFrom`

### Requirement: The three-bucket report renders one review-tally table per story

`skills/ptp-full-apply/SKILL.md`'s terminal report SHALL render, for every story it reports as
`processed` or `applied (review pending)`, one review-tally table in the shared format defined by
`0059_02_review-tally-table-format`, placed with that story's existing per-story outcome row and
emitted in the report's existing story order. The three buckets, the outcome table's existing
columns, the resume command, and the per-story `/ptp:archive` recommendation SHALL be unchanged: the
tables are slotted into that report, never replacing it, and no new bucket, column vocabulary, or
persisted file is introduced.

The tally SHALL be resolved in this order: (1) the story record's `reviewTally` from the workflow
return; (2) when that is `"unknown"` **and** the story's review was spawned — which the record states
as `applyOk` true — the `reviewTally` persisted on `openspec/changes/<id>/stages/code.json` per
`0059_03_review-tally-in-stage-markers`, read by this skill, which holds `Bash`, and rendered with an
explicit marker-sourced label; (3) otherwise `unknown` per the shared format's unknown rule. A read
error, a missing marker, or a marker carrying no `reviewTally` SHALL resolve to `unknown` and SHALL
NOT crash, halt, or alter any story's bucket.

A story in the `never-started` bucket SHALL render **no** table and SHALL NOT be read for a marker,
because any marker present there records an earlier run's review. An escalated story SHALL render the
escalated run's tally as its table and SHALL surface the first run's tally alongside it rather than
summing the two.

The report's rendering SHALL be a function of the joined per-story results and the resolved tallies
alone, so two runs with identical joined results **and** identical resolved tallies render
byte-identical tables. Because a `"unknown"` record resolves against whatever
`stages/code.json` holds at read time, identical joined results alone do not guarantee identical
output, and this requirement does not claim they do.

#### Scenario: A returned tally is rendered without reading the marker

- **WHEN** a processed story's record carries a `reviewTally` that is a tally object rather than the
  string `"unknown"`
- **THEN** its row is followed by that story's tally table, and no `stages/code.json` read is
  performed for it

#### Scenario: A missing return falls back to the stage marker

- **WHEN** a story whose apply completed has a story-record `reviewTally` of `"unknown"` and its
  `openspec/changes/<id>/stages/code.json` carries a `reviewTally`
- **THEN** the report renders that persisted tally, labelled as sourced from the stage marker

#### Scenario: Neither source yields a tally

- **WHEN** a story's record carries `"unknown"` and its stage marker is absent, unreadable, or
  carries no `reviewTally`
- **THEN** the row renders `unknown`, the run's buckets and resume command are unaffected, and
  nothing crashes

#### Scenario: A never-started story gets no table and no marker read

- **WHEN** stories after the halt point were never run
- **THEN** they stay in the `never-started` bucket with no tally table, and no `stages/code.json` is
  read for them

### Requirement: review.autoRecutOnBudgetExceeded does not affect the apply-convergence gate

The system SHALL NOT consult `review.autoRecutOnBudgetExceeded` anywhere in `ptp-full-apply`'s
apply-convergence gate. That gate's decision — a slice halts the run unless its apply reaches
`stageReached === 'completed'` and its review reaches `terminalState === 'BOTH_PHASES_DONE'` — SHALL
read no configuration key introduced by this setting and SHALL be unchanged by it in every respect.

#### Scenario: The apply-convergence gate ignores the setting

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and Phase B is entered after full plan
  convergence
- **THEN** the apply-convergence gate's halt condition is evaluated exactly as it was before this
  change, with no reference to `review.autoRecutOnBudgetExceeded`

### Requirement: The ptp-full-apply apply and review prompts carry the skill-set directive

`workflows/ptp-full-apply.js` SHALL emit exactly one **skill-set directive line** — the same directive
`ptp-run-at-model`'s main-run prompts carry, in its two `tdd-plugin=ptp` / `tdd-plugin=superpowers`
variants — into the `applyPrompt` array (after the effort line) and into `reviewPromptLines()` (after
its effort line), so it reaches the apply spawn, the first review spawn, **and** the escalated review
re-spawn that reuses `reviewPromptLines()`. The directive SHALL be emitted **unconditionally** — a
plain array element, not a conditional `fast`-style guarded line — so it appears whatever
the resolved value, deliberately adding one line to the previously byte-identical default prompts.

The script SHALL read a new top-level `tddPlugin` arg by **strict identity**: the value SHALL select
the `superpowers` directive variant **iff** it is exactly the string `superpowers`; an absent, `null`,
non-string, or any other value SHALL resolve to `ptp` — the same strict convention the existing `fast`
arg uses, so a resume or a hand-built launch that omits the field renders the `ptp`
variant rather than crashing or leaking an out-of-enum value. The directive text SHALL be produced by
a single helper (alongside `effortDirective`/`fastNote`) so the apply and review prompts carry
identical wording.

Both launchers — `skills/ptp-full-apply/SKILL.md` and `skills/ptp-full/SKILL.md` (Phase B) — SHALL
resolve `tdd-plugin` through the layered, forgiving configuration reader (`ptp-workspace` contract:
missing/malformed/out-of-enum layer ignored, default `ptp`, never STOP) once before the launch and
pass it as the top-level `tddPlugin` workflow arg beside `stories`/`workspaceRoot`/`fast`. Resolution
happens in the launcher because the workflow sandbox has no config or file access.

`APPLY_SCHEMA`, `REVIEW_SCHEMA`, the workflow's `{ results, halted, total }` return shape, and the halt
and escalation rules SHALL be unchanged. This requirement owns the
**emission mechanism** only; the coexistence policy the directive rests on is owned by
`superpowers-migration`.

#### Scenario: The apply and review prompts carry the directive

- **WHEN** the workflow is launched with `tddPlugin: 'superpowers'`
- **THEN** the story's `applyPrompt`, its first `reviewPromptLines()` prompt, and any escalated
  re-spawn prompt each carry the `superpowers` variant of the skill-set directive

#### Scenario: An omitted or invalid tddPlugin renders the ptp variant

- **WHEN** the workflow is launched with no `tddPlugin` arg, or with a non-string / unrecognized value
- **THEN** the strict-identity parse resolves `ptp`, and the prompts carry the `ptp` variant of the
  directive — the run is not halted and no out-of-enum value reaches the prompt

#### Scenario: Both launchers resolve and pass the value

- **WHEN** `skills/ptp-full-apply/SKILL.md` or `skills/ptp-full/SKILL.md` launches the workflow
- **THEN** it has resolved `tdd-plugin` through the forgiving layered reader (default `ptp`) and passes
  it as the top-level `tddPlugin` arg, so the workflow never resolves config itself

### Requirement: The ptp-full-apply launchers resolve per-story Codex targets under roles.main=codex

`skills/ptp-full-apply/SKILL.md` and `skills/ptp-full/SKILL.md` (Phase B) SHALL resolve
`roles.main` once, through the forgiving layered configuration reader (`ptp-workspace`
contract; default `claude`; never STOP on a config typo). When `roles.main` resolves to
`codex`, each launcher SHALL resolve, per story, two Codex targets and add them to that
story's `stories` entry as the optional fields `codexApplyModel`, `codexApplyEffort`,
`codexReviewModel`, and `codexReviewEffort`:

- the Codex **apply** target SHALL be resolved **exactly as** `ptp-run-at-model`'s
  `main==codex` branch resolves `/ptp:apply` — the story's own Codex `effort.md` line
  (`0076_03`) preferred, else that branch's fallback (`0076_02`: its tier default, else
  flat `codex.model`/`codex.reasoningEffort`);
- the Codex **review** target SHALL be the `apply-review` family's Codex lookup chain owned by
  `ptp-codex-mode`, so it is always set, ending at `gpt-6-astra` / `high`.

The launchers SHALL consume that resolution **by reference** and SHALL NOT restate the tier
keys, the classification algorithm, or the `effort.md` Codex-line format — the Codex-line
location and parse rule are `0076_03`'s. A missing or unparseable `effort.md` SHALL continue
to default the Claude line to `opus.high` and be noted, exactly as today.

When `roles.main` resolves to `claude`, the launchers SHALL add **no** Codex fields, so the
launched `stories` and every resulting prompt are byte-identical to before this change.

#### Scenario: A codex run resolves and passes per-story Codex targets

- **WHEN** `roles.main` resolves to `codex` and a story's `effort.md` carries a Codex line
- **THEN** the launcher adds `codexApplyModel`/`codexApplyEffort` from that line and
  `codexReviewModel`/`codexReviewEffort` from the `apply-review` chain to that story's
  `stories` entry

#### Scenario: A claude run adds no Codex fields

- **WHEN** `roles.main` resolves to `claude` (including unset)
- **THEN** the launcher adds none of the four Codex fields, and the `stories` array and the
  workflow prompts are byte-identical to before this change

#### Scenario: An unconfigured codex run falls back to flat keys

- **WHEN** `roles.main` resolves to `codex` but no tier keys and no Codex `effort.md` line
  are configured
- **THEN** the apply target falls back to flat `codex.model`/`codex.reasoningEffort` (which may
  themselves be unset), matching what `agents/ptp-apply.md` resolves today, and the review
  target follows the `apply-review` chain

### Requirement: The workflow injects the resolved Codex target into the apply and review prompts

`workflows/ptp-full-apply.js` SHALL read the four optional per-story Codex fields with the
same forgiving discipline it uses for `reviewModel`/`reviewEffort` (a trimmed string, else
absent). It SHALL emit a single Codex dispatch directive — produced by one new helper
alongside `effortDirective`/`fastNote` — into `applyPrompt` **iff** an apply Codex field is
present, and into `reviewPromptLines()` **iff** a review Codex field is present, so the
directive reaches the apply spawn, the first review spawn, **and** the escalated review
re-spawn that reuses `reviewPromptLines()`. The directive SHALL name only the dimensions
that are set, so a set effort with an unset model leaves Codex's own default model in place.

When no Codex field is present the prompts SHALL be byte-identical to today. `APPLY_SCHEMA`,
`REVIEW_SCHEMA`, the `{ results, halted, total }` return shape, the apply and convergence
gates, and the fix-target escalation logic SHALL be unchanged.

#### Scenario: Apply and review prompts carry the Codex directive

- **WHEN** a story carries non-empty `codexApplyModel`/`codexApplyEffort` and
  `codexReviewModel`/`codexReviewEffort`
- **THEN** its `applyPrompt`, its first `reviewPromptLines()` prompt, and any escalated
  re-spawn prompt each carry the Codex dispatch directive naming the resolved target

#### Scenario: Absent Codex fields leave prompts unchanged

- **WHEN** a story carries none of the four Codex fields (a `claude` run, a resume, or a
  hand-built launch)
- **THEN** no Codex directive is emitted and the apply and review prompts are byte-identical
  to before this change

### Requirement: The apply and review agents prefer a prompt-supplied Codex target

`agents/ptp-apply.md` and `agents/ptp-review.md` SHALL each accept an optional
prompt-supplied **Codex dispatch target** (model and/or reasoning effort). Under
`roles.main=codex`, each agent SHALL use that supplied target in place of resolving flat
`codex.model`/`codex.reasoningEffort` for its write-capable `codex exec` main run
(`ptp-apply`) and its Codex review and write-capable fix shell-out (`ptp-review`). Absent a
supplied target, each agent SHALL resolve `codex.model`/`codex.reasoningEffort` per
`ptp-codex-mode` exactly as today, and SHALL never crash or stop over the difference. The
read-only reviewer flag-append rule, the sandbox posture, and the missing-`codex` handling
SHALL be unchanged.

#### Scenario: The apply agent uses the supplied Codex target

- **WHEN** the apply agent runs under `roles.main=codex` with a prompt-supplied Codex target
- **THEN** its `codex exec -s workspace-write` invocation uses that model/effort instead of
  flat `codex.model`/`codex.reasoningEffort`

#### Scenario: A legacy launch falls back to flat resolution

- **WHEN** the apply or review agent runs under `roles.main=codex` with no prompt-supplied
  Codex target
- **THEN** it resolves `codex.model`/`codex.reasoningEffort` per `ptp-codex-mode` as today,
  without crashing

### Requirement: A valid models.apply-review entry sets every story's review target

The `ptp-full-apply` launcher SHALL resolve `models.apply-review` once per run, before the workflow launch.  It SHALL use the rule in `skills/ptp-run-at-model/references/family-default-target.md`.  `/ptp:full` Phase B SHALL follow the same rule by citing `ptp-full-apply`.

- When the entry is valid and its model is `haiku`, `sonnet`, or `opus`, every story's `reviewModel` and `reviewEffort` SHALL be the entry's pair.  The `sonnet`/`high` floor SHALL NOT apply to it.
- When the entry is valid and its model is `fable`, the launcher SHALL keep the `effort.md`-derived review target and SHALL note that it skipped the entry.
- When no layer supplies a valid entry, the `effort.md`-derived review target SHALL be unchanged.

This requirement SHALL take precedence over the `sonnet` floor of *The ptp-full-apply review agent's model and effort are per-story args, not literals*, and over the `roles.main=claude` byte-identical claim of *The ptp-full-apply launchers resolve per-story Codex targets under roles.main=codex*, which SHALL still mean that no Codex field is added.  Escalation SHALL stay bounded because an already-escalated run never escalates again, not because of that floor.

The apply target SHALL NOT change.  Resolving the entry SHALL never throw and SHALL never stop the run.  `workflows/ptp-full-apply.js` SHALL NOT change.

#### Scenario: An entry replaces the derived review target

- **WHEN** `models.apply-review` is `sonnet.medium` and a story's `effort.md` says `opus.high`
- **THEN** that story applies at `opus.high` and is reviewed at `sonnet` with effort `medium`

#### Scenario: No entry keeps the derivation

- **WHEN** no layer sets `models.apply-review` and a story's `effort.md` says `haiku.low`
- **THEN** that story is reviewed at `sonnet` with effort `high`

#### Scenario: A fable entry is skipped with a note

- **WHEN** `models.apply-review` is `fable.high`
- **THEN** each story keeps its derived review target and the run report notes the skipped entry

### Requirement: The full-apply pipeline carries no telemetry wiring

`workflows/ptp-full-apply.js` SHALL read no `telemetry` arg, SHALL capture no per-agent timestamp, SHALL mint no run id, SHALL inject no telemetry note into any prompt, and SHALL return no `timings` field on any story record.  A launch whose `args` still carries `telemetry: true` SHALL behave exactly like one without it.

`skills/ptp-full-apply/SKILL.md` SHALL resolve no `telemetry.mode`, SHALL document a single launch form, and SHALL append no ledger rows.  `agents/ptp-apply.md` and `agents/ptp-review.md` SHALL declare no telemetry run id input.

#### Scenario: A legacy telemetry arg changes nothing

- **WHEN** the workflow is launched with `telemetry: true` and a story whose review escalates once
- **THEN** no prompt mentions telemetry or a run id, and no story record carries a `timings` field

#### Scenario: The launcher and agents cite no telemetry

- **WHEN** `skills/ptp-full-apply/SKILL.md`, `agents/ptp-apply.md` and `agents/ptp-review.md` are searched for `telemetry`
- **THEN** no match is found

### Requirement: Each agent() call carries its effort natively

`workflows/ptp-full-apply.js` SHALL pass the resolved effort as the `effort` option of every `agent()` call: the apply spawn, the first review spawn and the escalated review re-spawn.

The apply effort SHALL be read by strict membership in `low`, `medium`, `high` and `xhigh`, with `high` as the fallback, the same way the review effort is read.  A supplied apply effort that is rejected SHALL be recorded in the per-story log line.

`effortDirective()` SHALL return only the line `Work at **<effort>** effort.`, naming the same token that is passed as `effort`, with no deliberation sentence.

The script SHALL NOT state that `agent()` has no effort parameter.

#### Scenario: The apply spawn carries the story's effort

- **WHEN** a story's resolved apply target is `sonnet.medium`
- **THEN** its apply `agent()` call carries `effort: 'medium'`, and its apply prompt carries `Work at **medium** effort.` with no deliberation sentence

#### Scenario: The review and escalated review spawns carry their own effort

- **WHEN** a story's review target is `sonnet.high` and its review escalates to the fix target `opus.xhigh`
- **THEN** the first review `agent()` call carries `effort: 'high'`, and the escalated re-spawn carries `effort: 'xhigh'`

#### Scenario: An unrecognized apply effort falls back to high

- **WHEN** a story entry carries `effort: 'max'`, `effort: 'HIGH'` or a non-string effort
- **THEN** its apply `agent()` call carries `effort: 'high'`, its effort line names `high`, and the per-story log line records the rejected value without halting the run

### Requirement: The ptp-full-apply apply prompt names its model

`workflows/ptp-full-apply.js` SHALL put ``You are running at model `<model>`.`` in each story's apply prompt, naming the same value it passes as `model` to that `agent()` call.  The first review prompt and the escalated review prompt SHALL keep naming their own model the same way.

#### Scenario: The apply agent is told its model

- **WHEN** a story's resolved apply target is `sonnet.medium`
- **THEN** its apply prompt names model `sonnet` and effort `medium`

#### Scenario: An escalated review names the escalated model

- **WHEN** a story's review runs at `sonnet.high` and escalates to `opus.xhigh`
- **THEN** the re-spawn prompt names `opus` and `xhigh`, and `stages/code.json` records those values for the Claude pass
