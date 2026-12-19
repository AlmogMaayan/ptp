# fast-mode Specification

## Purpose
TBD - created by archiving change 0031_02_fast-mode-switch-full-family. Update Purpose after archive.

## Requirements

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
per-story `effort.md` models, the review agent carries a per-story resolved review model, and the plan phase
targets `opus.high`). The family SHALL therefore resolve those two inputs as follows, and SHALL document the
resolution rather than leaving it to the implementer:

- **Target model.** This is a command-level target *policy*, not a claim about what a given run actually
  spawns (a no-arg `/ptp:full-apply` stops for scope confirmation, and a failed resolution stops, before any
  agent exists). The non-opus-target no-op SHALL be decided from the **union of the invocation's resolved
  spawn targets** — its resolved apply targets, its resolved review targets, and any plan-phase stage it
  runs — and SHALL NOT be decided from any single agent's model or from a hardcoded constant. Concretely:
  - For `/ptp:full` and `/ptp:full-plan` the union always contains the plan phase's `opus.high`, so the
    **non-opus-target no-op SHALL NOT fire** for either command and the preflight's settings read SHALL NOT
    be skipped — unchanged from before this capability.
  - For `/ptp:full-apply`, which runs no plan-phase stage, the union is the resolved apply targets plus the
    resolved review targets. If **any** of them is `opus`, the no-op SHALL NOT fire and the settings read
    SHALL be performed. If **none** of them is — an all-`sonnet`/`haiku` story set whose review targets are
    likewise below `opus` — the **non-opus-target no-op SHALL fire** and SHALL be the announced outcome,
    because the invocation will spawn no Opus agent and fast mode exists only on Opus. The posture SHALL
    still never be classified from the apply stories' models **alone**: the review targets are part of the
    union and SHALL be resolved before the classification is made.
- **`roles.main`.** For `/ptp:full-apply` and for `/ptp:full` (whose apply phase launches the workflow), the
  workflow always spawns the Claude agents `ptp:ptp-apply` and `ptp:ptp-review` regardless of `roles.main`, so
  the **`main=codex` no-op SHALL NOT fire** for those two commands — a `roles.main=codex` setting still
  governs the plan-phase sub-steps' own main run per `ptp-run-at-model`, but it does not make the
  invocation-level announcement a Codex no-op. `/ptp:full-plan` launches **no** workflow and delegates every
  stage to `ptp-run-at-model` callers, so for that command alone the `main=codex` no-op **SHALL** be announced
  when `roles.main` resolves to `codex`, exactly as `run-at-model` specifies.
- Consequently the single announced outcome SHALL be **verified-on** or the **non-blocking advisory** for
  `/ptp:full`; one of those two or the **non-opus-target no-op** for `/ptp:full-apply`; and one of the first
  two or the **`main=codex` no-op** for `/ptp:full-plan`.

The resolved result SHALL be handed downstream as an **already-resolved boolean** wherever a consumer exists:
`commands/full.md` SHALL pass it to `skills/ptp-full/SKILL.md`, which SHALL hold the one value across **both**
its plan phase and its apply phase; and `commands/full-apply.md` SHALL pass it to
`skills/ptp-full-apply/SKILL.md`. The **delegated** `ptp:plan-multiple` and `ptp:review-plan-full` sub-steps are
deliberately **not** such a consumer: the posture SHALL stay in the delegating outer session, those sub-steps
SHALL be handed only **stripped** argument text, and neither SHALL be given a `fast` input. Stripping plus the
outer-session preflight is the whole mechanism — a token that is gone cannot be re-parsed, and a preflight the
sub-step does not own cannot be re-run — so `commands/full-plan.md`, which has no workflow and no skill input
to thread, SHALL simply state that it retains the posture and delegates stripped text.

**Where that obligation lands.** The two skills `skills/ptp-full/SKILL.md` and
`skills/ptp-full-apply/SKILL.md` SHALL each document a `fast` input whose default is `false` and SHALL
consume it without re-parsing a `fast:` token and without re-running the preflight. The delegated
`ptp:plan-multiple` / `ptp:review-plan-full` surfaces SHALL NOT gain a new input contract and this capability
SHALL NOT impose requirements on their files. A single invocation SHALL
never emit a duplicate advisory, and that property SHALL be achieved by stripping plus the outer-session
preflight alone — not by any value those sub-steps are required to accept.

**Bounded claim for the delegated sub-steps.** Because those files receive no value, this
capability SHALL NOT claim that the informational fast-mode note reaches the sub-steps' own spawned subagents,
and SHALL NOT require it. What is guaranteed is exactly and only: the sub-steps see argument text with the
token already stripped, so they neither re-parse it nor re-run the preflight, and no second advisory is
emitted.
Injecting that note into a `ptp-run-at-model` caller's own subagent prompt is the `run-at-model` capability's
surface (`0031_01`), not this one's, and the note is informational — it changes no model, no effort, and no
behavior — so its absence on the plan-phase subagents is a documented, deliberate limitation, not a defect.

#### Scenario: A multi-slice run announces the preflight once

- **WHEN** `/ptp:full fast:on "<request>"` decomposes into several slices and runs both phases
- **THEN** the fast-mode preflight runs once in the outer session and its announcement appears once for the
  whole invocation, not once per slice

#### Scenario: An all-sonnet story set announces the non-opus no-op

- **WHEN** `/ptp:full-apply fast:on <selector>` resolves a story set in which every story's `effort.md` names
  `sonnet` or `haiku`, so every resolved apply target and every resolved review target is below `opus`
- **THEN** the union of resolved spawn targets contains no `opus`, the non-opus-target no-op fires, and it is
  the single announced outcome — the settings read is skipped because the invocation will spawn no Opus agent

#### Scenario: A mixed story set still reads settings

- **WHEN** `/ptp:full-apply fast:on <selector>` resolves a story set in which at least one story's resolved
  apply or review target is `opus`
- **THEN** the non-opus no-op does not fire, the preflight's settings read is performed, and the single
  announcement is verified-on or the non-blocking advisory

#### Scenario: An all-sonnet story set under /ptp:full still reads settings

- **WHEN** `/ptp:full fast:on "<request>"` reaches an apply phase in which every slice's resolved apply and
  review target is below `opus`
- **THEN** the non-opus no-op still does not fire, because the union includes the plan phase's `opus.high`
  target, and the announcement is verified-on or the non-blocking advisory

#### Scenario: roles.main=codex is not a no-op for the workflow-launching commands

- **WHEN** `fast:on` is requested for `/ptp:full` or `/ptp:full-apply` in a session where `roles.main`
  resolves to `codex`
- **THEN** the `main=codex` no-op is **not** announced, because the workflow spawns the Claude
  `ptp:ptp-apply` / `ptp:ptp-review` agents regardless of `roles.main`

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
otherwise silently drop the posture. The per-story entry shape SHALL be
`{ id, model, effort, reviewModel, reviewEffort }`, and **`fast` SHALL NOT be added to individual story
entries** — fast mode is an invocation-level posture, not a per-story attribute. That prohibition, not the
particular field list, is this requirement's obligation: a capability that adds a per-story field SHALL do so
without making `fast` per-story.

`workflows/ptp-full-apply.js` SHALL read the posture as a strict boolean identity
(`(parsedArgs && parsedArgs.fast) === true`), so an absent, `undefined`, `null`, or non-boolean value SHALL
resolve to `false`. With the posture so resolved, the workflow SHALL append **no fast-mode note to any
prompt**; that no-note outcome — rather than a freeze on the prompt strings themselves — is the
byte-identity obligation, so a later capability that edits a prompt for an unrelated reason does not violate
it. The workflow SHALL record the resolved posture in its existing per-story `log(...)` line.

#### Scenario: A launch without the fast arg behaves exactly as before

- **WHEN** the workflow is launched with `args: { stories }` only — including a resume or a hand-built launch
- **THEN** `fast` resolves to `false` and no fast-mode note is added to any prompt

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

#### Scenario: Fast is never per-story

- **WHEN** a capability adds a new per-story field to the `stories` entry shape
- **THEN** `fast` remains a top-level arg and never appears inside a story entry

#### Scenario: The run log records the posture

- **WHEN** the workflow processes a story with `fast` resolved true
- **THEN** its per-story log line records the fast posture, without emitting a second user-facing
  advisory

### Requirement: The workflow adds an Opus-only informational fast-mode note to its agent prompts

`workflows/ptp-full-apply.js` SHALL provide a `fastNote()` helper alongside the existing
`effortDirective()` helper, returning one informational line stating that fast mode was requested, that it is
a **session-level** Claude Code setting the run does not control, and that it changes neither the resolved
model nor the effort directive. The workflow SHALL append that line to an agent's prompt **only when** the
posture is on **and that agent's own resolved model is `opus`** — one condition governing both prompts:

- the **apply** agent's prompt gets it only when that story's resolved apply model is `opus`; and
- the **review** agent's prompt gets it only when that story's resolved review model is `opus`, including on
  an escalated re-spawn, whose resolved model is evaluated by the same rule.

A story whose apply model, review model, or both name `sonnet` or `haiku` SHALL receive no fast-mode note on
the corresponding prompt, because fast mode exists only on Opus.

The note SHALL NOT change the `model` or the `effort` passed to any `agent()` call, SHALL NOT change the effort directive,
and SHALL NOT alter `APPLY_SCHEMA`, `REVIEW_SCHEMA`, the apply/review convergence gates, or the workflow's
`{ results, halted, total }` return shape. `agents/ptp-apply.md` and `agents/ptp-review.md` SHALL each
document that their prompt MAY carry this note, that it is informational only, that it does not change their
effort calibration, and that they MAY surface it in their existing free-text `notes` field — with **no new
schema field** added to either agent's returned JSON for the note's sake.

#### Scenario: An opus apply agent and its opus review agent both get the note

- **WHEN** the posture is on and a story's resolved apply model and resolved review model are both `opus`
- **THEN** both that story's apply prompt and its review prompt carry the informational fast-mode note, while
  the `model`, the `effort` and the effort directive passed to each agent are exactly what they would have been without the
  switch

#### Scenario: A sonnet story gets no note on either prompt

- **WHEN** the posture is on and a story's resolved apply model and resolved review model are both `sonnet`
- **THEN** neither that story's apply prompt nor its review prompt carries a fast-mode note, because fast
  mode is Opus-only

#### Scenario: A sonnet apply agent whose review escalates to opus

- **WHEN** the posture is on, a story's apply and review models are `sonnet`, and its review escalates to an
  `opus` re-spawn
- **THEN** neither the apply prompt nor the first review prompt carries the note, while the escalated review
  prompt — whose resolved model is `opus` — does

#### Scenario: Agent schemas and gates are untouched by the note

- **WHEN** the fast-mode note is added to any prompt
- **THEN** `APPLY_SCHEMA` and `REVIEW_SCHEMA`, the `stageReached` / `terminalState` gates, and the
  `{ results, halted, total }` return shape are unchanged, and no agent returns a new field on the note's
  account

#### Scenario: The agents treat the note as informational only

- **WHEN** a workflow agent receives a prompt carrying the fast-mode note
- **THEN** it does not change its effort calibration because of the note, and it may only mention the
  requested posture in its existing free-text `notes` field
