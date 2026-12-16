# fast-mode — spec delta (0031_02)

> New capability. The `fast:on` / `fast:off` switch's **grammar, two-stage detect-then-validate rule, refusal
> contract, strip-before-use ordering, read-only preflight, four announced outcomes, and never-enables hard
> rule** are defined by the **`run-at-model`** capability (added by change `0031_01`) and single-sourced in
> `skills/ptp-run-at-model/SKILL.md`. This capability covers only the switch's **propagation through the
> workflow-backed `full` family**, which does not use that skill.

## ADDED Requirements

### Requirement: The full family parses the fast: switch in its outer session before any selector, request, or branch resolution

`commands/full.md`, `commands/full-apply.md`, and `commands/full-plan.md` SHALL each parse and strip an
optional `fast:` switch from their raw argument text in the **outer session**, per the `fast:` section of
`skills/ptp-run-at-model/SKILL.md` (the `run-at-model` capability), and SHALL NOT restate that section's
grammar, validation, or refusal contract. The parse SHALL be positioned **after** the existing `codex.mode`
guaranteed-abort precondition — which SHALL remain the first precondition — and **before** the command's own
selector/id resolution, before the request-text handoff to `ptp:plan-multiple`, and before any branch-name
derivation or `ptp-branch-guard` evaluation.

Because each of the three command files today labels its branch-safety section the command's **first step** and
says the guard runs "once up front", each SHALL also have that section reconciled with the ordering above, so
the file does not simultaneously assert that the guard is first and that two abort-guaranteeing preconditions
precede it: the guard SHALL be described as the first **write-affecting** step, run once after the
abort-guaranteeing preconditions. The guard's own behavior SHALL NOT change.

When a candidate is invalid or more than one candidate is present, the command SHALL STOP in the outer
session — reporting the offending candidate(s) and the two valid values — **without** resolving a selector or
id list, handing any text to `ptp:plan-multiple`, cutting a branch, launching the `ptp-full-apply` workflow,
or spawning any agent. When no candidate is present, fast mode SHALL be off and the command SHALL behave
exactly as it did before this requirement.

#### Scenario: A valid switch is stripped before the request text reaches plan-multiple

- **WHEN** the user runs `/ptp:full fast:on "add a widget"` or `/ptp:full-plan fast:on "add a widget"`
- **THEN** the `fast:on` token is removed from the argument text before `ptp:plan-multiple` receives it, so
  no derived change description, slice id, or branch name contains the token

#### Scenario: fast:off is stripped just like fast:on

- **WHEN** any of the three commands is invoked with a valid `fast:off` candidate in its argument text
- **THEN** the token is stripped from the argument text before any selector, request-text, or branch-name
  interpretation — exactly as `fast:on` is — while the posture resolves to off, no preflight runs, and no
  announcement is emitted

#### Scenario: A valid switch is stripped before selector resolution

- **WHEN** the user runs `/ptp:full-apply fast:on epic:0031`
- **THEN** the token is stripped before selector classification, so `epic:0031` resolves exactly as it would
  without the switch and the token is never treated as an explicit change id

#### Scenario: An invalid switch stops before any resolution, launch, or branch cut

- **WHEN** the user runs any of the three commands with an invalid `fast:` candidate (e.g. `fast:true`) or
  with two `fast:` candidates
- **THEN** the command STOPs in the outer session reporting the offending candidate(s) and the two valid
  values, without resolving ids, cutting a branch, launching the workflow, or spawning an agent

#### Scenario: The codex.mode guaranteed abort still runs first

- **WHEN** `codex.mode` resolves to `required`, the `codex` CLI is absent, and the argument text also carries
  a `fast:` candidate
- **THEN** the command STOPs on the `codex.mode` precondition first, exactly as before, and the `fast:` parse
  never becomes the reported reason

#### Scenario: The branch-safety section agrees with the precondition ordering

- **WHEN** a reader of any of the three command files traces the execution order
- **THEN** the branch-safety section describes the guard as the first write-affecting step, run once after the
  `codex.mode` abort and the `fast:` parse — never as the command's first step — and the guard's behavior is
  otherwise unchanged

#### Scenario: No candidate leaves the family's behavior unchanged

- **WHEN** any of the three commands is invoked with no `fast:` candidate in its argument text
- **THEN** fast mode is off, no preflight is run, no announcement is emitted, and the run is identical to
  the behavior before this capability existed

### Requirement: The fast-mode preflight runs once per requested invocation in the full family

The fast-mode preflight defined by the `run-at-model` capability SHALL run **exactly once per invocation whose
resolved posture is on**, in the full family's outer session, and its announcement — one of that capability's
outcomes, narrowed by the **Preflight inputs** rule below — SHALL be emitted **once**. It SHALL NOT be re-run
or re-announced per slice, per story, or per phase, and no phase, skill, or workflow agent SHALL re-run it.
When no `fast:` candidate is present or the candidate is `fast:off`, the posture SHALL be off and **no**
preflight SHALL run and **no** announcement SHALL be emitted — the parse itself still happens once per
invocation, but it is the resolved-on posture that triggers the preflight.

**Preflight inputs in the full family.** The `run-at-model` outcome-precedence order keys on a single
resolved **target model** and on `roles.main`, and neither is single-valued in this family (apply agents carry
per-story `effort.md` models, the review agent is always `model: 'opus'`, and the plan phase targets
`opus.high`). The family SHALL therefore resolve those two inputs as follows, and SHALL document the
resolution rather than leaving it to the implementer:

- **Target model.** This is a command-level target *policy*, not a claim about what a given run actually
  spawns (a no-arg `/ptp:full-apply` stops for scope confirmation, and a failed resolution stops, before any
  agent exists). Whenever one of the three commands is eligible to proceed, its work necessarily includes an
  **opus** stage: the workflow's review agent is always spawned at `model: 'opus'`, and the plan-phase
  sub-steps of `/ptp:full` and `/ptp:full-plan` target `opus.high`. So the **non-opus-target no-op SHALL NOT
  fire** for any of the three commands, and the preflight's settings read SHALL NOT be skipped — the posture
  SHALL NOT be classified from the apply stories' models alone, even when every resolved story's `effort.md`
  names `sonnet` or `haiku`.
- **`roles.main`.** For `/ptp:full-apply` and for `/ptp:full` (whose apply phase launches the workflow), the
  workflow always spawns the Claude agents `ptp:ptp-apply` and `ptp:ptp-review` regardless of `roles.main`, so
  the **`main=codex` no-op SHALL NOT fire** for those two commands — a `roles.main=codex` setting still
  governs the plan-phase sub-steps' own main run per `ptp-run-at-model`, but it does not make the
  invocation-level announcement a Codex no-op. `/ptp:full-plan` launches **no** workflow and delegates every
  stage to `ptp-run-at-model` callers, so for that command alone the `main=codex` no-op **SHALL** be announced
  when `roles.main` resolves to `codex`, exactly as `run-at-model` specifies.
- Consequently the single announced outcome SHALL be **verified-on** or the **non-blocking advisory** for
  `/ptp:full` and `/ptp:full-apply`, and one of those two or the **`main=codex` no-op** for
  `/ptp:full-plan`.

The resolved result SHALL be handed downstream as an **already-resolved boolean** wherever a consumer exists:
`commands/full.md` SHALL pass it to `skills/ptp-full/SKILL.md`, which SHALL hold the one value across **both**
its plan phase and its apply phase; and `commands/full-apply.md` SHALL pass it to
`skills/ptp-full-apply/SKILL.md`. The **delegated** `ptp:plan-multiple` and `ptp:review-plan-full` sub-steps are
deliberately **not** such a consumer: the posture SHALL stay in the delegating outer session, those sub-steps
SHALL be handed only **stripped** argument text, and neither SHALL be given a `fast` input. Stripping plus the
outer-session preflight is the whole mechanism — a token that is gone cannot be re-parsed, and a preflight the
sub-step does not own cannot be re-run — so `commands/full-plan.md`, which has no workflow and no skill input
to thread, SHALL simply state that it retains the posture and delegates stripped text.

**Where that obligation lands.** The two skills this slice modifies — `skills/ptp-full/SKILL.md` and
`skills/ptp-full-apply/SKILL.md` — SHALL each document a `fast` input whose default is `false` and SHALL
consume it without re-parsing a `fast:` token and without re-running the preflight. The delegated
`ptp:plan-multiple` / `ptp:review-plan-full` surfaces SHALL NOT gain a new input contract, SHALL NOT be edited
by this slice, and this capability SHALL NOT impose requirements on their files. A single invocation SHALL
never emit a duplicate advisory, and that property SHALL be achieved by stripping plus the outer-session
preflight alone — not by any value those sub-steps are required to accept.

**Bounded claim for the delegated sub-steps.** Because those files are not modified and receive no value, this
capability SHALL NOT claim that the informational fast-mode note reaches the sub-steps' own spawned subagents,
and SHALL NOT require it. What is guaranteed is exactly and only: the sub-steps see argument text with the
token already stripped, so they neither re-parse it nor re-run the preflight, and no second advisory is
emitted.
Injecting that note into a `ptp-run-at-model` caller's own subagent prompt is the `run-at-model` capability's
surface (`0031_01`), not this one's, and the note is informational — it changes no model, no effort, and no
behavior — so its absence on the plan-phase subagents is a documented, deliberate limitation of this slice,
not a defect.

#### Scenario: A multi-slice run announces the preflight once

- **WHEN** `/ptp:full fast:on "<request>"` decomposes into several slices and runs both phases
- **THEN** the fast-mode preflight runs once in the outer session and its announcement appears once for the
  whole invocation, not once per slice

#### Scenario: An all-sonnet story set still reads settings and announces verified-on or the advisory

- **WHEN** `/ptp:full-apply fast:on <selector>` resolves a story set in which every story's `effort.md` names
  `sonnet` or `haiku`
- **THEN** the non-opus-target no-op does not fire (the review agent is always spawned at `opus`), the
  preflight's settings read is performed, and the single announcement is verified-on or the non-blocking
  advisory — never a non-opus no-op

#### Scenario: roles.main=codex is not a no-op for the workflow-launching commands

- **WHEN** `fast:on` is requested for `/ptp:full` or `/ptp:full-apply` in a session where `roles.main`
  resolves to `codex`
- **THEN** the `main=codex` no-op is **not** announced, because the workflow spawns the Claude
  `ptp:ptp-apply` / `ptp:ptp-review` agents regardless of `roles.main`; the announcement is verified-on or the
  advisory

#### Scenario: roles.main=codex is a no-op for the workflow-less full-plan

- **WHEN** `fast:on` is requested for `/ptp:full-plan` in a session where `roles.main` resolves to `codex`
- **THEN** the `main=codex` no-op **is** announced per `run-at-model`, because that command launches no
  workflow and every stage it runs is a `ptp-run-at-model` caller whose main run is Codex

#### Scenario: Delegated sub-steps do not re-parse or re-announce

- **WHEN** `/ptp:full-plan fast:on "<request>"` delegates to `ptp:plan-multiple` and `ptp:review-plan-full`
- **THEN** those sub-steps receive only stripped argument text and no `fast` input, so they cannot re-parse a
  `fast:` token (it is gone), do not re-run the preflight (it ran in the outer session), and emit no second
  advisory — while the resolved posture remains held by the delegating outer session

#### Scenario: Both phases of /ptp:full receive the same resolved value

- **WHEN** `/ptp:full fast:on "<request>"` proceeds through the plan phase into the apply phase
- **THEN** `skills/ptp-full/SKILL.md` passes the one resolved `fast` value to both phases, without
  re-resolving it between them

#### Scenario: The default is off when no fast input is supplied

- **WHEN** `skills/ptp-full/SKILL.md` or `skills/ptp-full-apply/SKILL.md` is driven without a `fast` input
- **THEN** the input defaults to `false` and the flow behaves exactly as before this capability

### Requirement: The ptp-full-apply workflow receives fast as a top-level arg with an absent-means-off default

The `ptp-full-apply` workflow launch SHALL carry the resolved posture as a **top-level** arg —
`Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast } })` — at **every** place the launch snippet
appears: `commands/full-apply.md` (its step 4 launch), `commands/full.md` (its step 3 apply-phase launch),
and the apply phase in `skills/ptp-full/SKILL.md`; and `skills/ptp-full-apply/SKILL.md` SHALL document that
arg shape in its own command→workflow handoff snippet. All four occurrences SHALL be updated together — a
remaining occurrence that still reads `args: { stories }` is a defect, because either launch path could
otherwise silently drop the posture. The existing
`stories = [{ id, model, effort }, …]` shape SHALL be unchanged, and `fast` SHALL NOT be added to individual
story entries — fast mode is an invocation-level posture, not a per-story attribute.

`workflows/ptp-full-apply.js` SHALL read the posture as a strict boolean identity
(`(parsedArgs && parsedArgs.fast) === true`), so an absent, `undefined`, `null`, or non-boolean value SHALL
resolve to `false` and SHALL produce prompts byte-identical to those produced before this capability. The
workflow SHALL record the resolved posture in its existing per-story `log(...)` line.

#### Scenario: A launch without the fast arg behaves exactly as before

- **WHEN** the workflow is launched with `args: { stories }` only — including a resume or a hand-built launch
- **THEN** `fast` resolves to `false`, no fast-mode note is added to any prompt, and the run is identical to
  the behavior before this capability

#### Scenario: A non-boolean fast value resolves to off

- **WHEN** the workflow receives `fast` as `"on"`, `1`, or any value that is not the boolean `true`
- **THEN** the strict identity read resolves it to `false` rather than silently opting the run into the
  fast-mode note

#### Scenario: Every documented launch snippet passes the arg

- **WHEN** either `/ptp:full-apply` or the apply phase of `/ptp:full` launches the workflow with fast mode
  requested
- **THEN** that launch passes `args: { stories, fast }`, so the posture reaches the workflow on both paths,
  and no remaining launch snippet in `commands/full-apply.md`, `commands/full.md`,
  `skills/ptp-full/SKILL.md`, or `skills/ptp-full-apply/SKILL.md` still reads `args: { stories }`

#### Scenario: The run log records the posture

- **WHEN** the workflow processes a story with `fast` resolved true
- **THEN** its per-story log line records the fast posture, without emitting a second user-facing
  advisory

### Requirement: The workflow adds an Opus-only informational fast-mode note to its agent prompts

`workflows/ptp-full-apply.js` SHALL provide a `fastNote()` helper alongside the existing
`effortDirective()` helper, returning one informational line stating that fast mode was requested, that it is
a **session-level** Claude Code setting the run does not control, and that it changes neither the resolved
model nor the effort directive. The workflow SHALL append that line:

- to the **apply** agent prompt **only when** the posture is on **and** that story's resolved model is
  `opus` — a story whose `effort.md` names `sonnet` or `haiku` SHALL receive no fast-mode note, because fast
  mode exists only on Opus; and
- to the **review** agent prompt whenever the posture is on, since that agent is always spawned at
  `model: 'opus'`.

The note SHALL NOT change the `model` passed to either `agent()` call, SHALL NOT change the effort directive,
and SHALL NOT alter `APPLY_SCHEMA`, `REVIEW_SCHEMA`, the apply/review convergence gates, or the workflow's
`{ results, halted, total }` return shape. `agents/ptp-apply.md` and `agents/ptp-review.md` SHALL each
document that their prompt MAY carry this note, that it is informational only, that it does not change their
effort calibration, and that they MAY surface it in their existing free-text `notes` field — with **no new
schema field** added to either agent's returned JSON.

#### Scenario: An opus apply agent and its review agent both get the note

- **WHEN** the posture is on and a story's `effort.md` resolves to `opus.<effort>`
- **THEN** both that story's apply prompt and its review prompt carry the informational fast-mode note, while
  the `model` and effort directive passed to each agent are exactly what they would have been without the
  switch

#### Scenario: A sonnet apply agent gets no note while its review agent does

- **WHEN** the posture is on and a story's `effort.md` resolves to `sonnet.<effort>`
- **THEN** that story's apply prompt carries **no** fast-mode note (fast mode is Opus-only) while its review
  prompt, whose agent is always spawned at `opus`, carries the note

#### Scenario: Agent schemas and gates are untouched

- **WHEN** the fast-mode note is added to either prompt
- **THEN** `APPLY_SCHEMA` and `REVIEW_SCHEMA`, the `stageReached` / `terminalState` gates, and the
  `{ results, halted, total }` return shape are unchanged, and neither agent returns a new field

#### Scenario: The agents treat the note as informational only

- **WHEN** a workflow agent receives a prompt carrying the fast-mode note
- **THEN** it does not change its effort calibration because of the note, and it may only mention the
  requested posture in its existing free-text `notes` field
