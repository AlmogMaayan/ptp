# run-at-model Specification

## Purpose
TBD - created by archiving change 0005_01_shared-run-at-model-skill. Update Purpose after archive.

## Requirements

### Requirement: Single canonical contract for running a command at a deterministic model

The system SHALL provide a single canonical skill (`ptp-run-at-model`) that runs a ptp command's
work in a sub-context at a deterministic model and effort, so that commands reference it instead of
restating the spawn logic — the same single-source-of-truth pattern as `ptp-branch-guard` and
`ptp-codex-mode`. The skill SHALL accept from the caller a **target** (a `{model}.{effort}` pair, or
the instruction to read it from a change's `effort.md`) and a **work description** (which underlying
skill or steps the sub-context must run). The skill SHALL NOT hardcode any per-command model/effort
target.

#### Scenario: Command names its target

- **WHEN** a command invokes `ptp-run-at-model` with target `sonnet.medium`
- **THEN** the work runs in a sub-context whose model is the `sonnet` family, with the `medium`
  effort directive injected into the sub-context prompt

#### Scenario: Target read from effort.md

- **WHEN** a command invokes `ptp-run-at-model` with the target "read from `effort.md`" for a change id
- **THEN** the skill reads line 1 of `openspec/changes/<id>/effort.md`, parses `{model}.{effort}`,
  and runs the work in a sub-context at that model/effort; **AND WHEN** the file is missing or line 1
  is not a parseable `{model}.{effort}`, the skill defaults to `opus.high` and notes the defaulting

### Requirement: Run work in a single foreground subagent via the Agent tool

When the main agent is `claude`, the skill SHALL spawn exactly **one foreground subagent via the
Agent tool** with the `model` set to the resolved target model, and SHALL wait for that subagent to
return before the command completes. In that direction it SHALL NOT use a background Workflow and
SHALL NOT fan out to multiple subagents for a single command invocation. When the main agent is
`codex`, the skill SHALL instead run the main work via the write-capable `codex exec` shell-out
defined by the "ptp-run-at-model runs main work as the resolved main agent" requirement, and SHALL
NOT spawn an Agent-tool subagent for that work.

In the `claude` direction the spawn SHALL take its agent type from the table in the skill's step 5,
beside the resolved `model`, and SHALL NOT leave the agent type to the caller's choice. `ptp-run-at-model` is a skill, not an agent:
its own name, and any other skill's name, SHALL NEVER be passed as the agent type. This prohibition
SHALL be written in prose only, never as a key-and-value example, so the agent-type check never
reads it as a spawn site. No prose under `skills/`, `commands/`, `workflows/` or `agents/` SHALL
describe the spawned work as "a `ptp-run-at-model` subagent" or name the skill as a kind of agent;
it SHALL say "the `ptp-run-at-model` main run" or "the subagent `ptp-run-at-model` spawns".

A command that processes a multi-item unit of work SHALL invoke `ptp-run-at-model` **once per item**.
Those per-item invocations SHALL run **in sequence** by default. They MAY instead run
**concurrently** if and only if the `parallel.mode` resolved by `ptp-parallel-fanout` is `on` (or a
valid per-invocation `parallel:on` token overrides it) **and** all four `ptp-parallel-fanout` safety
conditions are established for that set of items — write sets provably disjoint by construction, no
member performing a git state change, order-independent aggregation, and join-then-gate gating.
Concurrency SHALL relax only the sequencing of invocations: each concurrent member remains exactly
one `ptp-run-at-model` main run — one foreground Agent-tool subagent when the main agent is
`claude`, or one write-capable `codex exec` run when the main agent is `codex`, per the direction
rule above — so the one-main-run-per-invocation rule is unchanged and no member fans out further.

This relaxation SHALL NOT extend to `/ptp:apply` or to `workflows/ptp-full-apply.js`, whose
per-change work SHALL remain **sequential** — one change fully applied before the next — because
those members write shared source files and therefore cannot establish the write-disjointness
condition. It SHALL likewise NOT extend to `/ptp:archive` (and `ptp-archive-and-deploy`'s Phase A),
whose per-change work SHALL remain **sequential** because archiving merges each change's delta into
the shared `openspec/specs/` tree. A resolved `parallel.mode` of `on` SHALL NOT make any
shared-tree-writing stage concurrent.

#### Scenario: One blocking subagent per invocation

- **WHEN** a wrapped command runs with the main agent resolved to `claude`
- **THEN** the session spawns a single foreground Agent-tool subagent at the target model and blocks
  until it returns, rather than launching a background workflow or multiple agents

#### Scenario: The spawn names the general-purpose agent type

- **WHEN** `/ptp:analyze` reaches step 5 with the main agent resolved to `claude`
- **THEN** the Agent-tool call carries the `general-purpose` agent type and the resolved `model`,
  and never the skill name `ptp:ptp-run-at-model`, so the harness does not reject the spawn with
  "Agent type not found"

#### Scenario: No ptp prose names the skill as an agent

- **WHEN** `skills/` and `commands/` are searched for "`ptp-run-at-model` subagent" phrasing
- **THEN** no match is found; the spawned work is described as the `ptp-run-at-model` main run or
  the subagent `ptp-run-at-model` spawns

#### Scenario: Multi-item invocations are sequential by default

- **WHEN** a command processes a multi-item unit of work and `parallel.mode` resolves to its default
  `off`
- **THEN** it invokes `ptp-run-at-model` once per item in sequence, one blocking run at a time —
  exactly as before this change

#### Scenario: Disjoint-write items may run concurrently when parallel mode is on

- **WHEN** a command's items each write only into their own pre-allocated
  `openspec/changes/<id>/` folder, the branch guard has already run once in the outer session,
  aggregation is sorted by change id, the gate is join-then-gate, and `parallel.mode` resolves `on`
- **THEN** the command MAY invoke `ptp-run-at-model` once per item concurrently, each invocation
  still constituting exactly one main run — one foreground Agent-tool subagent when the main agent
  is `claude`, or one write-capable `codex exec` run when it is `codex` — capped by
  `parallel.maxConcurrency`

#### Scenario: Apply stays sequential even with parallel mode on

- **WHEN** `parallel.mode` resolves to `on` and `/ptp:apply` is run with a multi-change selector
- **THEN** the changes are still applied one at a time in ascending story order, because the
  write-disjointness condition cannot be established over shared source files

#### Scenario: Archive stays sequential even with parallel mode on

- **WHEN** `parallel.mode` resolves to `on` and `/ptp:archive` is run with a multi-change selector
- **THEN** the changes are still archived one at a time in ascending story order, because each
  archive merges its delta into the shared `openspec/specs/` tree and therefore cannot establish the
  write-disjointness condition

### Requirement: Outer session runs preconditions and the branch guard before spawning

The calling command SHALL run its cheap, abort-guaranteeing preconditions and (for write-capable
commands) the `ptp-branch-guard` preamble in the **outer session, before any main work begins** —
before `ptp-run-at-model` spawns the Claude Agent-tool subagent when the main agent is `claude`, and
before it starts the write-capable `codex exec` shell-out when the main agent is `codex` — because
neither a subagent nor a shelled-out Codex can launch the `ptp-branch-prep` workflow (one-level
nesting for the subagent; a shell-out runs outside the Agent tree). The run/skip decision for the
branch guard SHALL defer to `ptp-branch-guard` (e.g. `/ptp:master` remains guard-exempt). A
guaranteed abort SHALL NOT spawn a subagent or start a Codex shell-out. Because the main work is
non-interactive (neither a subagent nor a `codex exec` shell-out can prompt the user mid-run), any
step that requires an in-conversation user confirmation SHALL run in the outer session — either
before the main work starts, or via the main run returning `needs-human-action` — and SHALL NOT be
attempted inside the subagent or the Codex shell-out.

#### Scenario: Branch is cut before the main work runs

- **WHEN** a non-exempt write-capable wrapped command (one subject to `ptp-branch-guard`, e.g. not
  `/ptp:master`) runs while HEAD is on `master`
- **THEN** the outer session cuts the feature branch via `ptp-branch-guard` first, and only then
  spawns the subagent (`main=claude`) or starts the `codex exec` shell-out (`main=codex`), whose own
  branch-guard check is a no-op

#### Scenario: Guaranteed abort does not spawn

- **WHEN** a cheap precondition fails (e.g. a missing change folder, or an empty-selector
  disambiguation the user must resolve)
- **THEN** the command aborts in the outer session without spawning a subagent or starting a Codex
  shell-out

#### Scenario: Interactive confirmation is not attempted inside the main run

- **WHEN** a wrapped command has a step that requires an in-conversation user confirmation (no
  archive-family command has one)
- **THEN** that confirmation runs in the outer session (before the main work, or surfaced via the
  main run's `needs-human-action` terminal state), never as an interactive prompt inside the
  non-interactive subagent or Codex shell-out

### Requirement: The subagent's result is relayed, never swallowed

The skill SHALL relay the subagent's terminal result to the user, distinguishing at least three
terminal states: `completed` (with a human-facing summary), `refused` (a gate or precondition the
subagent hit, with the reason), and `needs-human-action` (with a reason and the exact follow-up
command the user should run). The session SHALL surface the summary or reason, and for
`needs-human-action` SHALL surface the follow-up command. A subagent STOP or refusal SHALL NOT be
reported as success.

#### Scenario: Gate refusal surfaces as a refusal

- **WHEN** the wrapped work stops on a gate (e.g. an archive gate finds unchecked tasks)
- **THEN** the session reports the refusal and its reason, not a successful completion

#### Scenario: Needs-human-action surfaces a follow-up command

- **WHEN** the wrapped work reaches a state that needs a human (e.g. a deploy that needs PR approval)
- **THEN** the session reports the `needs-human-action` reason and the exact follow-up command for
  the user to continue with

### Requirement: Adopt run-at-model in the sonnet.medium archive and master commands

`/ptp:archive`, `/ptp:archive-force`, and `/ptp:master` SHALL run their work via `ptp-run-at-model`
at `sonnet.medium`, replacing their previous `ptp-model-effort-check` invocation. Their existing
preconditions, gates, and branch-guard ordering SHALL be preserved. The `ptp-model-effort-check`
skill SHALL remain present and SHALL continue to be referenced by `/ptp:deploy` and
`/ptp:merge-to-master` until those commands migrate in a later change.

#### Scenario: archive runs at sonnet.medium without asking to switch

- **WHEN** the user runs `/ptp:archive` while the session is on a different model/effort
- **THEN** the archive work runs in a `sonnet.medium` subagent and the user is not prompted to switch
  the session model

#### Scenario: model-effort-check remains for the unmigrated commands

- **WHEN** this change is applied
- **THEN** `skills/ptp-model-effort-check/SKILL.md` still exists and `/ptp:deploy` and
  `/ptp:merge-to-master` still invoke it

### Requirement: Adopt run-at-model in the opus.high plan commands

`/ptp:plan` and `/ptp:plan-multiple` SHALL run their work via `ptp-run-at-model`, never the session
model: beat 2 at `opus.high`, planning at the *plan target*. Their existing autonomous end-to-end behavior, required
outputs (`proposal.md`, `tasks.md`, spec deltas, `effort.md`, and `design.md` when the compact artifact
contract's conditional test is met, for `plan`; the per-slice plans for `plan-multiple`), validation, and
STOP semantics SHALL be preserved — only the executing model changes. `tldr.md` SHALL NOT be among the
required outputs: `/ptp:plan` writes one, but a missing one is only an advisory.
For both commands the `ptp-branch-guard` preamble SHALL run in the outer session before the subagent is
spawned (both commands are write-capable). For `/ptp:plan-multiple` the **"implementation already
started" STOP** (a guaranteed abort triggered by a checked task or matching implementation diff on the
target monolithic change) SHALL run in the outer session before the subagent is spawned, and on that
abort it SHALL NOT spawn the subagent. Because `/ptp:plan-multiple` invokes the
`ptp:plan` skill once per slice, that per-slice delegation, when it runs inside the spawned subagent,
SHALL be performed as an **inline Skill invocation in the subagent's own context** and SHALL NOT be
treated as a nested Agent or Workflow spawn.

#### Scenario: plan runs at opus.high without asking to switch

- **WHEN** the user runs `/ptp:plan` while the session is on a different model/effort and the
  plan target is `opus.high`
- **THEN** the planning work (brainstorming and plan-writing, OpenSpec artifact authoring,
  validation, `effort.md`) runs in an `opus.high` subagent and the user is not prompted to
  switch the session model

#### Scenario: plan-multiple branch guard runs before the spawn

- **WHEN** the user runs `/ptp:plan-multiple` while HEAD is on `master`
- **THEN** the outer session cuts the feature branch via `ptp-branch-guard` first (launching the
  `ptp-branch-prep` workflow in the outer session), and only then spawns the `opus.high` subagent, whose
  own branch-guard check is a no-op that does not launch `ptp-branch-prep`

#### Scenario: per-slice plan delegation stays an inline Skill call

- **WHEN** the `plan-multiple` subagent plans each slice by invoking the `ptp:plan` skill
- **THEN** each `ptp:plan` invocation runs inline in the subagent's own context (a Skill invocation) and is
  not a forbidden second nesting level — it is not converted into an Agent or Workflow spawn

#### Scenario: plan-multiple implementation-started STOP aborts in the outer session

- **WHEN** the user runs `/ptp:plan-multiple` against a monolithic change whose implementation has
  already started (a checked task in its `tasks.md`, or a non-empty `git diff` over its surface area)
- **THEN** the outer session STOPs and hands the decision to the user without spawning the `opus.high`
  subagent — the guaranteed abort never spawns

### Requirement: The review family runs at opus.high via run-at-model

The twelve review-family commands SHALL run their work in a sub-context at the `opus.high` target via
the `ptp-run-at-model` skill, replacing in-session execution at whatever model/effort the session
happens to be set to. The target SHALL be supplied by the caller as the literal `opus.high` (not read
from `effort.md`). Only the **execution model** changes: each command's existing behavior, outputs,
classification vocabulary, and (for the loop and orchestrator commands) loop/convergence semantics —
the iteration cap resolved from `review.maxIterations` (owned by the `review-loop` capability), rejection carry-over, and the manual-check/test-only finding filter — SHALL be
preserved unchanged.

**Fix-work carve-out.** The `opus.high` literal above governs each command's **review** work. It SHALL NOT
govern the **fix** work, which runs at the separately evaluated fix target defined by the `review-loop`
capability's fix-target requirements: a `{model}.{effort}` evaluated per fix pass from the frozen CONFIRMED
in-scope finding set, falling back to `opus.high` with the defaulting noted. Concretely, `/ptp:review-fix`'s
single standalone confirm-and-fix `ptp-run-at-model` run SHALL take that evaluated fix target in place of the
literal `opus.high`; every other command in the twelve SHALL keep `opus.high` for the run it wraps, and each
write-capable one's inline fix pass SHALL be re-targeted **within** that run rather than by a second one. The
five read-only commands — `/ptp:review`, `/ptp:review-plan`, `/ptp:codex-review`, `/ptp:codex-review-plan`,
and `/ptp:codex-review-uncommitted` — are unaffected by the carve-out because they never fix. The evaluation
rule, the
dispatch-mode contract, the fallback, and the reporting obligation live in the `review-loop` capability and
are NOT restated here.

The clause "This change SHALL NOT modify the `ptp-review-loop` skill or the iteration cap" is a statement
about the change that introduced this requirement, not a standing prohibition: it SHALL be read as scoped to
that change, and SHALL NOT be read as forbidding a later change from modifying `ptp-review-loop` or the iteration cap.

The twelve commands are partitioned for branch-guard handling exactly as `ptp-branch-guard` defines:

- **Write-capable** (apply inline fixes): `/ptp:review-loop`, `/ptp:review-plan-loop`,
  `/ptp:codex-review-loop`, `/ptp:codex-review-plan-loop`, `/ptp:review-full`,
  `/ptp:review-plan-full`, `/ptp:review-fix` — these SHALL run the outer `ptp-branch-guard` preamble
  in the outer session **before** `ptp-run-at-model` spawns the subagent.
- **Read-only** (never write): `/ptp:review`, `/ptp:review-plan`, `/ptp:codex-review`,
  `/ptp:codex-review-plan`, `/ptp:codex-review-uncommitted` — these SHALL NOT run the branch guard
  (per `ptp-branch-guard`'s read-only exclusion) but SHALL still wrap their review work at
  `opus.high`. Their read-only "review never fixes" rule SHALL be preserved.

#### Scenario: Write-capable command runs the outer branch guard then spawns at opus.high

- **WHEN** `/ptp:review-loop` runs on a feature branch
- **THEN** the outer session runs the `ptp-branch-guard` preamble (a no-op on a feature branch) and
  its cheap abort-preconditions first, and only then `ptp-run-at-model` spawns one foreground
  `opus.high` subagent that drives the `ptp-review-loop` work, and the subagent's terminal state
  (DONE or ITERATION CAP REACHED) is relayed to the user

#### Scenario: Read-only command wraps at opus.high with no branch guard

- **WHEN** `/ptp:review` runs
- **THEN** the outer session does NOT run the branch guard, runs only its cheap abort-preconditions
  (change-folder existence; empty-argument review-all-active default preserved), and then
  `ptp-run-at-model` spawns one foreground `opus.high` subagent that performs the read-only code
  review and classification, fixing nothing

#### Scenario: review-fix's confirm-and-fix run takes the evaluated fix target

- **WHEN** `/ptp:review-fix` has run its outer branch guard and frozen the latest review's findings
- **THEN** the single confirm-and-fix `ptp-run-at-model` run it dispatches uses the fix target evaluated over
  that frozen finding set rather than the literal `opus.high`, falling back to `opus.high` with the
  defaulting noted when the evaluation fails — while every other command in the twelve still wraps its review
  work at `opus.high`

### Requirement: The dual-reviewer orchestrators wrap whole in one opus.high subagent

`/ptp:review-full` and `/ptp:review-plan-full` SHALL resolve `codex.mode` per the `ptp-codex-mode`
contract — including the `required`+codex-missing STOP — in the **outer session before any spawn**
(see the outer-precondition requirement below), and SHALL then run their entire two-phase
orchestration — the Superpowers `ptp-review-loop` phase, the Phase-1-must-converge gate, the
mode-permitting Codex `ptp-review-loop` phase (driven by the already-resolved mode), and the combined
summary — inside a **single** `opus.high` subagent. The orchestration SHALL NOT be split across
multiple subagents and SHALL NOT add a nesting guard, because every inner step is inline skill work
or an external `codex exec` Bash subprocess (neither uses the Agent tool nor launches a Workflow).
The `codex.mode` decision contract, including its mode-skip success terminal state, SHALL be
referenced from `ptp-codex-mode` and SHALL NOT be restated or duplicated here.

#### Scenario: review-full runs both inline phases inside one subagent

- **WHEN** `/ptp:review-full` runs with `codex.mode` resolving to a value that permits the Codex phase
- **THEN** one foreground `opus.high` subagent runs the Superpowers loop to convergence, then the
  Codex loop, then emits the combined summary, all within that single subagent — without spawning a
  second subagent and without a nesting guard

### Requirement: Outer abort-preconditions never spawn a subagent for the review family

For the review family, the cheap, abort-guaranteeing preconditions SHALL be evaluated in the outer
session **before** `ptp-run-at-model` spawns anything, so a guaranteed abort never spawns a pointless
subagent. These outer preconditions SHALL include: the `codex --version` presence check for the Codex
variants; the `codex.mode` resolution (including the `required`+codex-missing STOP) for the `-full`
orchestrators; change-folder / active-change existence; selector disambiguation that must STOP and
ask the user; and `/ptp:codex-review-uncommitted`'s single-change resolution plus its non-empty
working-tree gate. The subagent's terminal result — `completed`, `refused`, or `needs-human-action` —
SHALL be relayed verbatim in meaning and SHALL NOT be downgraded to success.

#### Scenario: Codex variant aborts in the outer session when codex is missing

- **WHEN** `/ptp:codex-review` runs and `codex --version` is not on PATH
- **THEN** the command STOPs in the outer session with the install-codex message and does NOT spawn
  an `opus.high` subagent

#### Scenario: codex-review-uncommitted stays single-change and gates an empty tree

- **WHEN** `/ptp:codex-review-uncommitted` runs and the selector resolves to more than one change, or
  the working tree is clean
- **THEN** the command STOPs in the outer session (ask for a single change, or report nothing to
  review) without spawning a subagent, and when it does proceed it reviews the working tree exactly
  once without iterating

### Requirement: Adopt run-at-model in /ptp:apply at the change's effort.md model/effort

`/ptp:apply` SHALL run its implementation work via `ptp-run-at-model` using the **read-from-`effort.md`**
target, so the apply work runs at the model and effort recommended by the change's own `effort.md`
(line 1 `{model}.{effort}`) rather than at the session's incidental model/effort. When the selector
resolves to **more than one change**, `/ptp:apply` SHALL run a **separate** `ptp-run-at-model` invocation
**per change**, in ascending story order, **sequentially** — one change fully applied before the next —
so each change runs at **its own** `effort.md` model/effort. The selector resolution
(`ptp-change-selector`) and the `ptp-branch-guard` preamble SHALL run in the **outer session** before any
subagent spawns (a subagent cannot launch the `ptp-branch-prep` workflow). All of `/ptp:apply`'s existing
discipline — TDD, one-task-at-a-time sequencing, checking a task `[x]` only after it is verified,
start-of-run re-validation, final verification, and the never-archive hard rule — SHALL be preserved;
the subagent SHALL ALSO never commit (apply defers commit to deploy, as `ptp-full-apply` instructs its
apply agent). Only the execution model changes (the per-task work now runs inside the effort.md-driven
subagent).

#### Scenario: Single change runs at its effort.md target

- **WHEN** the user runs `/ptp:apply <id>` for a change whose `effort.md` line 1 is `sonnet.high`
- **THEN** the outer session resolves the id and runs the branch guard, then invokes `ptp-run-at-model`
  with the read-from-`effort.md` target for that change, which spawns one foreground subagent at the
  `sonnet` model with the `high` effort directive to run the apply per-task protocol for that change

#### Scenario: Multi-change selector spawns a separate subagent per change sequentially

- **WHEN** the user runs `/ptp:apply epic:0007` and the epic resolves to `0007_01_*` (`effort.md`
  `sonnet.medium`) and `0007_02_*` (`effort.md` `opus.xhigh`)
- **THEN** `/ptp:apply` applies `0007_01_*` first in a `sonnet.medium` subagent, fully completes it
  (tasks checked + final verification), and only then applies `0007_02_*` in a separate `opus.xhigh`
  subagent — one subagent per change, in ascending story order

#### Scenario: Missing or unparseable effort.md defaults to opus.high noted

- **WHEN** `/ptp:apply` runs for a change whose `effort.md` is missing or whose line 1 is not a
  parseable `{model}.{effort}`
- **THEN** the apply work runs in a subagent at `opus.high` and the defaulting is noted, behaving exactly
  like `ptp-full-apply`'s missing-`effort.md` handling — never crashing and never stopping on it

### Requirement: Adopt run-at-model in the opus.high brainstorm commands

`/ptp:brainstorm` and `/ptp:brainstorm-only` SHALL run their brainstorm work via `ptp-run-at-model` at
the `brainstorm` family target, scored when nothing pins it (for `/ptp:brainstorm`, overridable
per the `model:` override paragraph below), instead of running it at the in-session model. Their existing behavior, persisted outputs
(`openspec/changes/<id>/brainstorm.md` for `brainstorm`; `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`
for `brainstorm-only`), and STOP semantics SHALL be preserved — only the executing model changes, plus
the interactive→autonomous rewrite below.

Because the `ptp-run-at-model` subagent is non-interactive, each command's interactive
clarifying-question step (`brainstorm` step 4 / `brainstorm-only` step 3, "Ask only the clarifying
questions you truly need… Use AskUserQuestion…") SHALL be rewritten to **autonomous-assumption mode**:
the subagent SHALL NOT use AskUserQuestion and SHALL NOT pause to ask the user clarifying questions;
where a real choice exists it SHALL make a reasonable assumption, proceed, and document that assumption
inline in the brainstorm — mirroring `/ptp:plan`'s autonomous, no-clarifying-questions contract.

For both commands the `ptp-branch-guard` preamble ("Branch safety (first step)") SHALL run in the outer
session before the subagent is spawned (both are write-capable). For `/ptp:brainstorm` the step-1
change-id allocation SHALL also run in the outer session (it is cheap and the branch guard reads the
allocated id to name the branch). `/ptp:brainstorm-only` is epic-less and allocates no change id, so its
ONLY outer-session write precondition SHALL be the branch guard. Neither command's brainstorm work spawns an
Agent or launches a Workflow — it invokes `ptp-brainstorming` as an inline Skill call under both `tdd-plugin` values — so the
subagent's own branch-guard check SHALL be a no-op that does not launch `ptp-branch-prep`.

**`/ptp:brainstorm` SHALL additionally accept an optional `model:<model>.<effort>` override token**,
recognized anywhere in its raw argument text, per the "ptp-run-at-model accepts an optional caller-side
`model:` override token" requirement below. When present and valid, the resolved target for this
invocation SHALL be the override; when absent, the target SHALL be the resolved default. The token SHALL be parsed and stripped from
the argument text **before** step 1's change-id derivation, so it never contaminates the derived
`<desc>`. `/ptp:brainstorm-only` is out of scope for this override.

#### Scenario: brainstorm runs at opus.high without asking to switch

- **WHEN** the user runs `/ptp:brainstorm` with no `model:` override token, no valid `models.brainstorm` entry and
  a request whose signals are unclear, while the session is on a different model/effort
- **THEN** the brainstorm work (load context, `ptp-brainstorming`, options + recommendation,
  persisting `openspec/changes/<id>/brainstorm.md`) runs in an `opus.high` subagent and the user is not
  prompted to switch the session model

#### Scenario: the brainstorm subagent runs autonomously instead of asking clarifying questions

- **WHEN** the `/ptp:brainstorm` or `/ptp:brainstorm-only` subagent reaches a point where it would
  previously have asked the user a clarifying question (via AskUserQuestion or in prose)
- **THEN** it does NOT prompt the user; instead it makes a reasonable assumption, proceeds, and documents
  that assumption inline in the persisted brainstorm — matching `/ptp:plan`'s autonomous contract

#### Scenario: brainstorm outer branch guard and id allocation run before the spawn

- **WHEN** the user runs `/ptp:brainstorm` while HEAD is on `master`
- **THEN** the outer session settles the step-1 change-id allocation and cuts the feature branch via
  `ptp-branch-guard` first (launching the `ptp-branch-prep` workflow in the outer session), and only then
  spawns the resolved-target subagent (the resolved default, or the valid `model:` override), whose own
  branch-guard check is a no-op that does not launch `ptp-branch-prep`

#### Scenario: brainstorm-only is epic-less with only the branch guard outer

- **WHEN** the user runs `/ptp:brainstorm-only`
- **THEN** the outer session resolves the target, then runs the `ptp-branch-guard` preamble (no change-id allocation, because
  the command is epic-less), and the brainstorm work — including persisting
  `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md` — runs in the resolved-target subagent

#### Scenario: brainstorm honors a valid model: override

- **WHEN** the user runs `/ptp:brainstorm model:fable.high <request>`
- **THEN** the outer session parses and strips the `model:fable.high` token before deriving the
  change id, and the brainstorm work runs in a `fable` subagent with the `high` effort directive
  instead of the resolved default

#### Scenario: brainstorm refuses an invalid model: token

- **WHEN** the user runs `/ptp:brainstorm model:gpt5.high <request>` (an unrecognized model name)
- **THEN** the command STOPs in the outer session reporting the offending token and the valid model/
  effort enums, without cutting a branch, allocating a change id, or spawning a subagent

### Requirement: ptp-run-at-model runs main work as the resolved main agent

The `ptp-run-at-model` skill SHALL resolve the main agent (via `ptp-agent-roles`) and run the
command's main work accordingly: when the main agent is `claude`, it SHALL spawn ONE foreground
Claude Agent-tool subagent at the resolved model, passing the resolved effort as the Agent tool's
`effort` parameter; when the main agent is `codex`, it SHALL run the main work by
shelling out to a **write-capable** `codex exec` invocation (a `workspace-write` sandbox), with the
work description piped as the prompt. The caller-facing contract (a target plus a work description,
and a relayed terminal result of completed / refused / needs-human-action) SHALL be unchanged in
both directions.

#### Scenario: Default main agent uses the Claude Agent subagent unchanged

- **WHEN** `roles.main` resolves to `claude`
- **THEN** `ptp-run-at-model` spawns one foreground Claude Agent-tool subagent at the resolved
  model, passing the resolved effort as the Agent tool's `effort` parameter

#### Scenario: Codex main agent runs a write-capable codex exec shell-out

- **WHEN** `roles.main` resolves to `codex`
- **THEN** `ptp-run-at-model` runs the main work by shelling out to a write-capable `codex exec`
  (a `workspace-write` sandbox), rather than spawning a Claude Agent-tool subagent

#### Scenario: Missing Codex CLI while codex is the main agent is surfaced, not silent

- **WHEN** the main agent is `codex` but the `codex` CLI is not available to run the main work
- **THEN** `ptp-run-at-model` relays a refused / needs-human-action terminal result (e.g. install
  `codex` or set `roles.main=claude`) and does not report a silent success

### Requirement: The main-agent path documents its harness, sandbox, nesting, and effort constraints

The `ptp-run-at-model` skill SHALL document four constraints for the Codex main direction: the
Claude Code session remains the outer harness (a `codex` main run is a shell-out that returns
control to the session, not a Codex-launched session); the main implementer uses a write-capable
sandbox whose safety implications differ from the read-only reviewer; a `codex exec` main run is a
shell-out and not a Claude Agent-tool nesting level; and how effort reaches each direction — for
`claude` it is the Agent tool's `effort` parameter, and for `codex` it is the resolved reasoning
effort applied as an explicit Codex runtime
setting (`-c model_reasoning_effort=<effort>`) plus an optional soft prompt hint. (The requirement that
the branch guard and abort-preconditions run in the outer session before any main work in both
directions is owned by the "Outer session runs preconditions and the branch guard before spawning"
requirement above.)

#### Scenario: The four constraints are documented for the Codex main direction

- **WHEN** `ptp-run-at-model` documents the `main=codex` direction
- **THEN** it states all four constraints: the Claude Code session stays the outer harness; the main
  implementer's write-capable sandbox and its safety implications; the `codex exec` run is a
  shell-out and not a Claude Agent-tool nesting level; and how effort is applied (the Agent tool's
  `effort` parameter for `claude`; the resolved reasoning effort as an explicit runtime setting plus
  an optional soft prompt hint for `codex`)

### Requirement: apply and effort acknowledge the main agent may be Codex

The `/ptp:apply` step SHALL acknowledge that the main agent may be Codex: when the main agent is
`claude`, `/ptp:apply` SHALL implement via the Claude Agent subagent, and when it is `codex`,
`/ptp:apply` SHALL perform the implementation via the write-capable Codex main run.

`/ptp:effort` apply mode SHALL emit its **line 1** `{model}.{effort}` in the unchanged
`haiku`/`sonnet`/`opus` vocabulary and SHALL also write a **line 2** Codex recommendation
(`{codex-model}--{codex-effort}`, per the `effort-rubric` capability) — both **irrespective of
`roles.main`**, so `effort.md` is two lines and byte-identical under either role. `/ptp:effort` SHALL NOT
resolve `roles.main` in apply mode.

When `roles.main` resolves to `codex`, `/ptp:apply` (via the read-from-`effort.md` target) SHALL source
the Codex runtime model and reasoning effort from **line 2** when present and parseable — a non-empty
model component becoming `-m <model>`, a blank one omitting `-m`, and the effort becoming
`-c model_reasoning_effort=<effort>`. Line 2 SHALL be **preferred** over any command-tier/config default,
mirroring how the `claude` direction prefers line 1 over a session default; when line 2 is absent or
unparseable, `/ptp:apply` SHALL fall back to the Codex main direction's own command-tier/config
resolution. When line 1 is `xhigh` and line 2 is the capped `high`, the arm MAY weave an optional soft
escalation prompt hint into the piped prompt, using the existing soft-hint mechanism and adding no runtime
dial.

This overturns, **for apply mode**, the former invariant that a Codex apply's reasoning effort came
**solely** from `codex.reasoningEffort` and that `effort.md` was never derived into
`-c model_reasoning_effort`. The **fix-mode** Codex direction is unaffected (it writes no `effort.md`;
its recommendation stays a prompt hint, its effort still solely from `codex.reasoningEffort`);
`commands/effort.md` SHALL cross-reference the two so they do not read as a contradiction.

#### Scenario: Default apply is unchanged

- **WHEN** `roles.main` resolves to `claude` and `/ptp:apply` runs
- **THEN** `/ptp:apply` implements via the Claude Agent subagent at line 1's `{model}.{effort}`,
  unchanged

#### Scenario: Codex main agent implements via Codex

- **WHEN** `roles.main` resolves to `codex` and `/ptp:apply` runs
- **THEN** the implementation is performed by the write-capable Codex main run

#### Scenario: Codex main agent sources model and effort from the effort.md Codex line

- **WHEN** `roles.main` resolves to `codex`, `/ptp:apply` runs for a change whose `effort.md` line 2 reads
  `gpt-5.1-codex--high`
- **THEN** the write-capable Codex main run uses `-m gpt-5.1-codex` and
  `-c model_reasoning_effort=high`, taken from line 2 in preference to any command-tier default

#### Scenario: Missing Codex line falls back to the command-tier default

- **WHEN** `roles.main=codex` and `effort.md` has no parseable line 2
- **THEN** `/ptp:apply` falls back to the Codex main direction's own command-tier/config model and effort
  resolution, and notes nothing was taken from `effort.md`

#### Scenario: The effort file is identical under either role

- **WHEN** `/ptp:effort` runs for the same change once with `roles.main=claude` and once with
  `roles.main=codex`
- **THEN** both runs write the same two-line file (line 1 Claude, line 2 Codex), and neither resolves
  `roles.main`

#### Scenario: The codex runtime invariant is unaffected

- **WHEN** a fix recommendation is produced with `roles.main=codex` and `codex.reasoningEffort` is
  `medium`
- **THEN** it writes no `effort.md`, is used only as an optional prompt hint, and the Codex fix runtime
  `-c model_reasoning_effort` value stays `medium` from `codex.reasoningEffort` — the apply-mode
  line-2 mechanism does not touch the fix-mode runtime invariant

### Requirement: ptp-run-at-model accepts an optional caller-side model: override token

The `ptp-run-at-model` skill SHALL document, as an opt-in mechanism available to any caller that
chooses to support it, an optional `model:<model>.<effort>` token that a user may embed anywhere in a
command's free-text argument to override that command's stated default target for a single invocation.
Recognition SHALL be a **two-stage detect-then-validate**: (1) a *candidate* SHALL be detected as a
whitespace-delimited token that **begins with the lowercase literal `model:`** (bounded by
start-of-string or whitespace on the left and whitespace or end-of-string on the right, so a `model:`
substring inside a larger word such as `premodel:opus.high` is NOT a candidate) — detection SHALL key
on the `model:` prefix, NOT on a dot-bearing pattern; (2) each detected candidate SHALL be validated
against the exact grammar `model:<one of sonnet, opus, haiku, fable>.<one of low, medium, high, xhigh>`.
`<model>` SHALL be validated against exactly the set `{sonnet, opus, haiku, fable}` (the Agent tool's
own model enum) and `<effort>` SHALL be validated against exactly the set `{low, medium, high, xhigh}`
(this skill's existing effort-directive table keys), matched case-sensitively against these lowercase
values. Because detection keys on the `model:` prefix (not on a dot), a candidate that begins with the
lowercase `model:` prefix but does not match the exact grammar — a missing or empty effort
(`model:opus`, `model:opus.`), an empty model (`model:.high`), an unknown name, or extra dots — SHALL
be treated as a **recognized-but-invalid** token that refuses; it SHALL NOT fall through as "absent".
Only a non-lowercase prefix (e.g. `Model:...`) — never a lowercase-`model:` candidate with a wrong body
— falls through as absent. At most one candidate SHALL be recognized per invocation; two or more
`model:` candidates found in the same argument text SHALL be treated as invalid (not a "last one wins"
resolution), and the refusal SHALL report all detected candidates rather than a single "offending
token". The parse-and-strip
step SHALL run in the calling command's outer session, before that command's own argument grammar
(e.g. change-id derivation, selector/free-text classification) **and before that command's own outer
branch-name derivation or branch guard** is applied, so the token never contaminates that grammar or a
derived branch name. When no candidate is present, the command's target SHALL be its own stated
default, unchanged. When exactly one valid candidate is present, the resolved literal SHALL replace that
default as the target passed to this skill for that invocation only — no config file is read or
written. When a candidate is present but does not parse as one of the 4 valid models joined by `.` to
one of the 4 valid efforts (including the multiple-candidate case), the calling command SHALL refuse and
stop in the outer session — reporting the offending candidate(s) and the two valid enums — before evaluating
any branch guard or spawning any subagent or Codex shell-out; it SHALL NOT silently fall back to the
command's default target.

#### Scenario: Absent token preserves the command's default target

- **WHEN** a supporting command's argument text carries no `model:` token
- **THEN** the resolved target is that command's own stated default, exactly as if this requirement
  did not exist

#### Scenario: Valid token overrides the default for one invocation

- **WHEN** a supporting command's argument text carries a token matching one of the 4 valid models
  joined by `.` to one of the 4 valid efforts
- **THEN** the resolved target for that invocation is the token's literal value, and no config file is
  read or written to persist it

#### Scenario: Invalid token refuses before any spawn

- **WHEN** a supporting command's argument text carries a `model:` token that does not parse as
  `<one of sonnet|opus|haiku|fable>.<one of low|medium|high|xhigh>`, or carries more than one such
  token
- **THEN** the command refuses and stops in the outer session, reporting the offending token(s) and the
  two valid enums, without cutting a branch, allocating any id, or spawning a subagent or Codex
  shell-out

#### Scenario: A lowercase model: candidate with a wrong body refuses instead of being ignored

- **WHEN** a supporting command's argument text carries a candidate beginning with the lowercase
  `model:` prefix that omits the effort or is otherwise malformed (e.g. `model:opus`, `model:opus.`,
  or `model:.high`)
- **THEN** the command treats it as a recognized-but-invalid token and refuses in the outer session
  (reporting the offending candidate and the valid enums) — it does NOT silently fall through as
  "absent" and run at the default target

#### Scenario: Token is stripped before the command's own argument grammar runs

- **WHEN** a supporting command's argument text carries exactly one valid `model:` candidate (a
  whitespace-delimited token beginning with the lowercase `model:` prefix) in a leading, middle, or
  trailing token position
- **THEN** the candidate is removed from the text before that command's own change-id derivation or
  selector/free-text classification runs, so the token never appears in a derived description or is
  misread as part of a selector (an invalid or a second `model:` candidate instead refuses per the
  scenarios above, before the command's own argument grammar runs)

### Requirement: brainstorm-full honors the caller-side model: override token

`/ptp:brainstorm-full` SHALL accept the optional `model:<model>.<effort>` override token defined by the
existing "ptp-run-at-model accepts an optional caller-side model: override token" requirement,
recognized anywhere in its raw argument text. When present and valid, the override literal SHALL be
the target of **both** the Phase A (brainstorm) and Phase B (review) `ptp-run-at-model` invocations. When
absent, both SHALL take a valid `models.brainstorm` entry; without one, Phase A SHALL be a scored run and
Phase B SHALL run at `opus.high`.

The `model:` token SHALL be parsed and stripped in `commands/brainstorm-full.md`'s outer session, per
`ptp-run-at-model`'s "Strip-before-use ordering", **before** the change-id allocation and **before** the
branch guard — so the token never contaminates the derived `<desc>` and an invalid or duplicate token
STOPs before any change id is allocated, any branch is cut, or any subagent is spawned. The `codex.mode`
`required`-with-no-`codex` guaranteed abort SHALL remain the first precondition; the `model:` parse SHALL
be evaluated after it and before the change-id allocation.

`commands/brainstorm-full.md` and `skills/ptp-brainstorm-full/SKILL.md` SHALL **reference** the
`ptp-run-at-model` "Optional caller-side `model:` override token" section for the token's grammar,
validation, and refusal contract and SHALL NOT restate it. `skills/ptp-brainstorm-full/SKILL.md` SHALL
document a `target` input for Phase A and a `review-target` input for Phase B (each a `<model>.<effort>`
literal with its source, resolved once by the outer session), SHALL consume both without re-parsing a `model:` token or
scoring, and SHALL run each phase at its own input.

The `ptp-run-at-model` skill's documentation of the override mechanism SHALL enumerate `/ptp:brainstorm-full`
(and its skill `skills/ptp-brainstorm-full`) among the supporting callers, alongside `/ptp:brainstorm`.

#### Scenario: brainstorm-full runs both phases at opus.high without a token

- **WHEN** the user runs `/ptp:brainstorm-full <request>` with no `model:` override token and no valid
  `models.brainstorm` entry, and the request's signals are unclear
- **THEN** both Phase A (brainstorm) and Phase B (review) run at `opus.high` via `ptp-run-at-model`

#### Scenario: brainstorm-full honors a valid model: override across both phases

- **WHEN** the user runs `/ptp:brainstorm-full model:fable.high <request>`
- **THEN** the outer session parses and strips the `model:fable.high` token before allocating the change
  id and before the branch guard, and both Phase A and Phase B run at `fable.high` instead of `opus.high`

#### Scenario: brainstorm-full refuses an invalid model: token before any spawn or branch cut

- **WHEN** the user runs `/ptp:brainstorm-full model:gpt5.high <request>` (an unrecognized model), or an
  argument carrying more than one `model:` candidate
- **THEN** the command STOPs in the outer session reporting the offending candidate(s) and the valid
  model/effort enums, without allocating a change id, cutting a branch, or spawning a subagent — and it
  does NOT silently fall back to `opus.high`

#### Scenario: brainstorm-full references rather than restates the token contract

- **WHEN** `commands/brainstorm-full.md` or `skills/ptp-brainstorm-full/SKILL.md` documents the `model:`
  override
- **THEN** it references the `ptp-run-at-model` "Optional caller-side `model:` override token" section
  for the grammar, validation, and refusal contract and does not restate that grammar, keeping the
  contract single-sourced

#### Scenario: Supporting-callers enumeration lists brainstorm-full

- **WHEN** a reader consults `ptp-run-at-model`'s "Optional caller-side `model:` override token" section
  for which commands support the token
- **THEN** the enumeration lists `/ptp:brainstorm-full` (and its skill `skills/ptp-brainstorm-full`)
  alongside `/ptp:brainstorm`

#### Scenario: Only the brainstorm phase is scored

- **WHEN** no token and no valid `models.brainstorm` entry is set, and the request scores `sonnet.high`
- **THEN** Phase A runs at `sonnet.high`, Phase B runs at `opus.high`, and both targets are printed

### Requirement: ptp-run-at-model accepts an optional caller-side fast: switch

The `ptp-run-at-model` skill SHALL document, in exactly one place, an optional per-invocation `fast:on` /
`fast:off` switch that a user may embed anywhere in a ptp command's free-text or selector argument text to
declare that the opus agents spawned by that invocation should run in Claude Code **fast mode**. Recognition
SHALL be a **two-stage detect-then-validate**: (1) a *candidate* SHALL be detected as a whitespace-delimited
token that **begins with the exact lowercase literal prefix `fast:`**, bounded by start-of-string or
whitespace on the left and whitespace or end-of-string on the right — so a `fast:` substring inside a larger
word (e.g. `breakfast:on`, `x=fast:on`) SHALL NOT be a candidate; (2) each detected candidate's value SHALL
be validated case-sensitively against exactly the set `{on, off}`. A candidate that begins with the lowercase
`fast:` prefix but whose value is not exactly `on` or `off` — including `fast:`, `fast:true`, `fast:ON`, and
`fast:on.high` — SHALL be treated as **recognized-but-invalid** and SHALL refuse; it SHALL NOT fall through
as "absent". Only a non-lowercase prefix (e.g. `Fast:on`) SHALL fall through as absent, mirroring the single
documented case-exception of the `model:` override token. At most one candidate SHALL be recognized per
invocation; two or more `fast:` candidates in the same argument text SHALL be treated as invalid (never a
"last one wins" resolution), and the refusal SHALL report **all** detected candidates rather than a single
offending token.

Resolution outcomes SHALL be: **absent** → **no fast-mode request** (fast off as far as ptp is concerned):
no preflight, no announcement, and no prompt note, the command behaving exactly as it did before this
requirement; **`fast:off`** → **no fast-mode request** stated explicitly, the token stripped, with behavior
identical to the absent case; **`fast:on`** → fast mode requested for that invocation only, with nothing
persisted and no ptp config file read or written; **invalid** → the calling command SHALL refuse and stop in
its outer session, reporting the
offending candidate(s) and the two valid values (`on`, `off`), **before** evaluating any branch guard,
spawning any subagent, or starting any Codex shell-out, and SHALL NOT silently fall back to OFF.

The parse-and-strip step SHALL run in the calling command's outer session **before** that command's own
argument grammar (e.g. change-id derivation, selector/free-text classification) and **before** that
command's own branch-name derivation or branch guard, so the token never contaminates a derived description,
a selector classification, or a derived branch name, and so an invalid token aborts before any branch is
cut. Throughout this capability, "fast off" SHALL mean *no fast-mode request was made for this invocation* —
never a claim about the live session's actual mode, which ptp cannot observe or control (see the never-enables
hard rule below). The `fast:` switch and the `model:<model>.<effort>` override token SHALL be documented as
independent:
both MAY appear in the same argument text, both SHALL be stripped, and an invalid candidate of either kind
SHALL refuse.

#### Scenario: Absent switch keeps fast mode off

- **WHEN** a command's argument text carries no `fast:` candidate
- **THEN** no fast-mode request is made and the command behaves exactly as it did before this requirement —
  no preflight is run, no announcement is emitted, and no fast-mode note is added to the subagent prompt (the
  live session's own mode is neither inspected nor asserted)

#### Scenario: Explicit fast:off is accepted and stripped

- **WHEN** a command's argument text carries `fast:off`
- **THEN** the token is stripped before the command's own argument grammar runs, no fast-mode request is
  made, and the command's behavior is identical to the absent case

#### Scenario: fast:on records the request for that invocation only

- **WHEN** a command's argument text carries exactly one `fast:on` candidate
- **THEN** fast mode is requested for that invocation only, the token is stripped, no ptp config file is read
  or written, and no Claude Code settings file is written — the preflight's settings access is read-only and
  serves the preflight alone, persisting nothing beyond the invocation

#### Scenario: A malformed lowercase fast: candidate refuses instead of being ignored

- **WHEN** a command's argument text carries a candidate beginning with the lowercase `fast:` prefix whose
  value is not exactly `on` or `off` (e.g. `fast:`, `fast:true`, `fast:ON`, `fast:on.high`)
- **THEN** the command refuses and stops in its outer session, reporting the offending candidate and the two
  valid values, without cutting a branch, spawning a subagent, or starting a Codex shell-out — and it does
  NOT silently fall through as absent

#### Scenario: Two or more fast: candidates are invalid and all are reported

- **WHEN** a command's argument text carries more than one `fast:` candidate (e.g. `fast:on … fast:off`)
- **THEN** the command refuses in its outer session and the refusal reports every detected candidate, rather
  than resolving to the last one

#### Scenario: A non-lowercase prefix falls through as absent

- **WHEN** a command's argument text carries `Fast:on` or any non-lowercase `fast:`-looking prefix
- **THEN** it is not a candidate at all, fast mode is off, and the command proceeds without a refusal

#### Scenario: The switch is stripped before the command's own argument grammar

- **WHEN** a command's argument text carries exactly one valid `fast:` candidate in a leading, middle, or
  trailing token position
- **THEN** the candidate is removed from the text before that command's change-id derivation,
  selector/free-text classification, branch-name derivation, and branch guard run

#### Scenario: A fast: and a model: token coexist in one argument text

- **WHEN** a command's argument text carries both a valid `model:<model>.<effort>` token and a valid `fast:`
  switch
- **THEN** both are parsed and stripped in the outer session before the command's own argument grammar, the
  resolved target comes from the `model:` token, and the fast-mode request comes from the `fast:` switch

### Requirement: fast:on runs a read-only fast-mode preflight and announces the outcome

`ptp-run-at-model` SHALL NOT attempt to enable fast mode for a spawned agent, and when fast mode is
requested the outer session SHALL run a cheap **read-only fast-mode preflight** and SHALL announce its
outcome once before the main run starts. This follows from the platform: Claude Code fast mode is a
**session-level** setting — enabled by the interactive `/fast` toggle, by `"fastMode": true` in a settings
file, or by `claude -p --settings '{"fastMode": true}'` — and is **not** a parameter of the Agent tool, of
the workflow `agent()` API, or of subagent frontmatter, so no per-spawn enablement exists.

The preflight SHALL consider the `CLAUDE_CODE_DISABLE_FAST_MODE` environment variable and the `fastMode` and
`fastModePerSessionOptIn` keys of the layered Claude Code settings files. It SHALL be read-only and
best-effort: it SHALL NOT write any settings file, and a missing, unreadable, or malformed settings layer SHALL
be **ignored** — never fatal, and never by itself decisive. The advisory outcome applies only when the
**combined** layered resolution does not verify fast mode; a degenerate layer alongside a layer that does
supply a winning `fastMode: true` still yields verified-on.

Both keys SHALL be resolved by the **same layered read** ptp already uses for its own config — each layer
evaluated independently and in order, a later layer's explicitly present value **overriding** an earlier
layer's, and a layer that is missing, unreadable, unparseable, or carries a non-boolean value **ignored**
(leaving the prior layer's value in force):

1. `~/.claude/settings.json`
2. `~/.claude/settings.local.json`
3. `<repo>/.claude/settings.json`
4. `<repo>/.claude/settings.local.json`

So an explicit `"fastMode": false` in layer 3 or 4 SHALL override a `"fastMode": true` in layer 1 or 2, and a
key absent from every layer SHALL resolve as **not set** (equivalent to `false` for this preflight). The
verified-on announcement SHALL name the **highest-precedence layer that supplied the winning value**.

The environment variable's predicate SHALL be defined **once** and reused verbatim wherever the variable is
mentioned: take the variable's raw value, **trim leading and trailing whitespace**, and compare
**case-insensitively** — the variable SHALL be treated as disabling fast mode when the trimmed value is
non-empty and is neither `0` nor `false`. So `1`, `true`, and `TRUE` disable, while unset, empty,
all-whitespace, `0`, `false`, `False`, and ` FALSE ` do not. This predicate SHALL take precedence over every
settings layer. The reader SHALL never STOP or fail the command over a settings typo: a degenerate layer SHALL
be ignored, and — after the higher-precedence no-op checks — the advisory outcome SHALL apply only when the
**combined surviving** settings resolution does not verify fast mode.

The preflight SHALL resolve to **exactly one** announced outcome. Because the four outcomes overlap — a
non-opus target may also have `fastMode` set, and a `main=codex` invocation may also be unverifiable — they
SHALL be evaluated in this fixed **precedence order**, and the **first** match SHALL be the single announced
outcome:

1. **No-op — `main=codex`** — `ptp-agent-roles` resolves `main=codex`: the session SHALL emit a one-line note
   that the Codex main run has no fast mode and that its model/effort continue to come from `codex.model` /
   `codex.reasoningEffort`, and SHALL proceed. This SHALL be documented rather than silently ignored.
2. **No-op — non-opus target** — the resolved target model is not `opus` (e.g. a `sonnet.medium` command or a
   `model:sonnet.high` override): the session SHALL emit a one-line note that fast mode exists only on Opus
   and SHALL proceed. This SHALL NOT be an error.
3. **Verified-on** — the layered read resolves `fastMode` to true, resolves `fastModePerSessionOptIn` to
   anything other than true, and fast mode is not disabled by environment: the session SHALL announce that
   fast mode is enabled in configuration (naming the winning layer's file) and that the spawned opus subagent inherits the session's fast mode, then proceed.
   The announcement SHALL be phrased as what configuration reports, NOT as a guarantee about the live session.
4. **Advisory (non-blocking)** — fast mode is off, not verifiable, disabled by environment, or gated by
   `fastModePerSessionOptIn`: the session SHALL emit a non-blocking advisory and SHALL **proceed** with the
   request recorded. It SHALL NOT refuse, because an interactive `/fast` toggle leaves no file trace and a
   refusal would block an already-correct session. The remediation named SHALL be **specific to the reason the
   preflight did not verify**, because the three enablement mechanisms are not interchangeable. Since a single
   configuration can match more than one sub-reason (e.g. `fastMode` false **and**
   `fastModePerSessionOptIn` true), the sub-reasons SHALL themselves be evaluated **first-match in this
   order**, so exactly one sub-reason row SHALL be selected and only that row's remediation text SHALL be
   emitted (sub-reason 3 legitimately names three interchangeable enablement options; the "exactly one"
   constraint is on the row, not on the number of options within it). Whichever row fires, the advisory SHALL also
   carry one clause stating that fast mode is billed at a higher rate from usage credits, so it never steers
   a user into enabling fast mode without that cost stated:
   1. *Disabled by environment* → unset `CLAUDE_CODE_DISABLE_FAST_MODE` (or set it to `0`) and start a new
      session; the advisory SHALL NOT offer `/fast` or a settings-file edit as a remedy here, since the
      environment variable overrides every settings layer and neither would take effect.
   2. *Gated by `fastModePerSessionOptIn`* → `/fast` in this interactive session (which is exactly the
      per-session opt-in the gate expects); the advisory SHALL note that a settings-file `"fastMode": true`
      alone does **not** take effect while the gate is set, so a file-only fix must also clear or set
      `"fastModePerSessionOptIn": false`.
   3. *Not configured / resolved false* → `/fast` in this interactive session, `"fastMode": true` in the user
      settings file, or `claude -p --settings '{"fastMode": true}'` for a headless run.

Because outcomes 1 and 2 short-circuit, a no-op invocation SHALL NOT emit the advisory's remediation text
(which could never make that particular run fast) and MAY skip the settings read entirely. Outcomes 3 and 4
therefore apply only when the resolved target model is `opus` and `main=claude`.

When fast mode is requested and the resolved target model is `opus` with `main=claude`, the subagent prompt
SHALL additionally carry a one-line fast-mode note alongside the existing effort directive, recording that
fast mode was requested and that it is a session-level setting the run does not control. This note SHALL be
informational only and SHALL NOT alter the resolved model or the effort directive.

`ptp-run-at-model` SHALL state as a hard rule that ptp never enables fast mode, never writes `fastMode` (or
any other Claude Code setting) into any settings file, and never reports a *requested* fast mode as an
*enabled* one.

#### Scenario: Verified-on announces the configured source and proceeds

- **WHEN** `fast:on` is requested, the resolved target is `opus.<effort>`, `main=claude`, and a layered
  settings file sets `"fastMode": true` with no `fastModePerSessionOptIn` and no disabling environment
  variable
- **THEN** the outer session announces once that fast mode is enabled in configuration (naming that file)
  and that the spawned opus subagent inherits it, then spawns the subagent as usual

#### Scenario: Unverifiable fast mode advises and still proceeds

- **WHEN** `fast:on` is requested with a resolved `opus.<effort>` target and `main=claude`, but the layered
  read resolves `fastMode` to not-set or false (including an explicit `false` in a higher-precedence layer
  overriding an earlier `true`), or resolves `fastModePerSessionOptIn` to true, or
  `CLAUDE_CODE_DISABLE_FAST_MODE` satisfies the disabling predicate defined above (trimmed, case-insensitive,
  non-empty and neither `0` nor `false`)
- **THEN** the outer session emits a non-blocking advisory whose remediation matches the reason it did not
  verify — the `/fast` / settings-file / `--settings` trio for a plain not-configured case, the `/fast`-or-also-
  clear-the-gate wording for `fastModePerSessionOptIn`, and unset-the-variable for the environment case (not
  `/fast` or a settings edit, which the variable would override) — the advisory additionally noting that fast
  mode is billed at a higher rate from usage credits, and the command proceeds with the request
  recorded rather than refusing

#### Scenario: Malformed settings file degrades to the advisory rather than failing

- **WHEN** `fast:on` is requested and a settings layer exists but cannot be read or parsed
- **THEN** that layer is ignored and the remaining layers still resolve normally; if no layer then supplies a
  winning `fastMode: true`, the preflight treats fast mode as not verified, emits the advisory, and the
  command proceeds — the malformed file never fails the command

#### Scenario: fast:on with a non-opus target is a documented no-op

- **WHEN** `fast:on` is requested for a command whose resolved target model is not `opus` (e.g.
  `sonnet.medium`, or an explicit `model:sonnet.high` override)
- **THEN** the session emits a one-line note that fast mode exists only on Opus and proceeds normally,
  treating the combination as legal rather than as an error

#### Scenario: fast:on under main=codex is a documented no-op

- **WHEN** `fast:on` is requested and `ptp-agent-roles` resolves `main=codex`
- **THEN** the session emits a one-line note that the `codex exec` main run has no fast mode and that its
  model/effort come from `codex.model` / `codex.reasoningEffort`, and the shell-out proceeds unchanged

#### Scenario: An overlapping no-op outcome wins over the verified/advisory pair

- **WHEN** `fast:on` is requested for an invocation that matches more than one outcome — e.g. a resolved
  `sonnet.medium` target in a session whose settings file sets `"fastMode": true`, or a `main=codex`
  invocation in which no settings file sets `fastMode`
- **THEN** exactly one outcome is announced and it is the higher-precedence no-op (`main=codex` first, then
  non-opus target), so no verified-on claim and no `/fast` remediation advisory is emitted for a run that
  fast mode could not apply to

#### Scenario: The spawn prompt records the requested mode without changing model or effort

- **WHEN** `fast:on` is requested, the resolved target is `opus.<effort>`, and `main=claude`
- **THEN** the subagent prompt carries a one-line informational fast-mode note next to the effort directive,
  while the `model` parameter and the effort directive themselves are exactly what they would have been
  without the switch

#### Scenario: ptp never enables or claims to enable fast mode

- **WHEN** any ptp command processes a `fast:on` switch
- **THEN** no settings file is written, no attempt is made to toggle the session's fast mode, and no output
  states that ptp enabled fast mode — only that it was requested, and whether configuration reports it
  enabled

### Requirement: Every ptp-run-at-model caller recognizes the fast: switch generically

The `fast:` switch SHALL be a **generic** contract rather than a per-command opt-in: `ptp-run-at-model` SHALL
state once that **every** command that references the skill and accepts free-text or selector arguments
recognizes the `fast:on` / `fast:off` switch on that argument text and MUST parse-and-strip it in the outer
session per the switch's single-source section. No command file SHALL restate the switch's grammar,
validation, or refusal contract, and the contract SHALL NOT depend on an enumerated list of supporting
commands that must be extended as commands are added.

This generic obligation SHALL NOT modify the narrower, explicitly enumerated supporting-caller list of the
existing `model:<model>.<effort>` override token, which continues to apply only to the commands it names.

#### Scenario: A command inherits the switch without restating its grammar

- **WHEN** any command that references `ptp-run-at-model` receives an argument text containing a valid
  `fast:` switch
- **THEN** that command parses and strips the switch in its outer session per the `ptp-run-at-model`
  section, without its own file restating the grammar or being individually enumerated as a supporting caller

#### Scenario: The model: token's supporting-caller list is unchanged

- **WHEN** the `fast:` switch's generic caller obligation is documented
- **THEN** the `model:` override token's own enumerated supporting-caller list is left as-is, and the two
  mechanisms' scopes remain independently documented

### Requirement: Spawn prompts instruct batching of independent tool calls

When the main agent is `claude`, the subagent prompt constructed by `ptp-run-at-model` SHALL include
an instruction to issue **independent** tool calls in one message — when several reads, greps, or
other calls do not depend on one another's results, they are to be batched rather than serialized.

The instruction SHALL be scoped explicitly to independent calls and SHALL NOT be phrased as a blanket
directive to batch every call, because batching a call with the call it depends on would be a
correctness error. The instruction SHALL concern the shape of tool calls only and SHALL NOT suggest
performing less investigation, reading fewer files, or truncating work in order to reduce round
trips.

Because every wrapped ptp command spawns its main run through this one site, the instruction SHALL be
stated here once rather than restated in individual command files.

#### Scenario: Every spawned main run receives the batching instruction

- **WHEN** any ptp command runs its work via `ptp-run-at-model` with the main agent resolved to
  `claude`
- **THEN** the spawned subagent's prompt contains the instruction to issue independent tool calls in
  one message

#### Scenario: The instruction does not license batching dependent calls

- **WHEN** a reader consults the instruction's wording
- **THEN** it applies only to calls that do not depend on one another's results, and it does not
  direct the agent to do less work or read fewer files

### Requirement: Callers may pass down already-derived context instead of having it re-derived

This requirement, like the batching instruction above, SHALL apply to the **`main == claude`**
direction only. The `main == codex` direction is a `codex exec` shell-out with its own prompt
discipline and its own model/effort source; it SHALL be given no equivalent part, and this change
makes no claim about it.

When the main agent is `claude`, `ptp-run-at-model` SHALL accept from a caller, as an **optional**
input, context the caller has already derived in its outer session that the main run would otherwise
re-derive — notably the output of `npx -y openspec list` and `npx -y openspec list --specs`. When such
context is supplied, the skill SHALL inline it verbatim into the spawn prompt together with an
instruction to use the inlined snapshot rather than re-running the command.

The subagent SHALL re-run the listing when either of exactly two conditions holds:

1. it has itself created, moved, or deleted anything under `openspec/changes/` during this run, so
   the snapshot is provably stale; or
2. it needs information the snapshot does not carry — for example a `--json` shape, or the `--specs`
   listing when only the plain listing was inlined.

Otherwise the snapshot SHALL be authoritative for the duration of the run. No time-to-live, timestamp,
or fingerprint check SHALL be used.

Those two triggers are scoped to writes the **consuming** run can observe, so they do not by
themselves cover a snapshot invalidated by a *different* run in the same flow. The supplying caller
therefore carries a matching obligation: a caller SHALL NOT supply a capture that its own flow has
already invalidated. When anything under `openspec/changes/` has been created, moved, or deleted
between the capture and the spawn — including by an earlier run the caller itself started — the
caller SHALL re-capture the listing before supplying it, or SHALL supply none and let the spawned run
derive it. A caller SHALL NOT rely on the consuming run's self-scoped trigger 1 to catch a staleness
the caller introduced.

#### Scenario: A caller re-captures after its own flow mutates the change folder

- **WHEN** a caller captured the listing, then a run it started created, moved, or deleted something
  under `openspec/changes/`, and the caller is about to start a further run
- **THEN** the caller re-captures the listing (or supplies none) rather than passing the pre-mutation
  capture down, because the new run did not itself perform the mutation and so would not re-derive on
  trigger 1

The prompt SHALL distinguish a supplied-but-empty snapshot from an absent snapshot, so that a listing
with zero active changes is honored as a value rather than mistaken for missing context.

`ptp-run-at-model` SHALL NOT run `npx openspec list` or any other repository query of its own: the
pass-down is opt-in per caller, so that commands whose work never needs the listing pay nothing. A
caller that supplies no such context SHALL have its spawn prompt unchanged **as regards this
requirement** — part (f) simply absent. This SHALL NOT be read as a guarantee that such a prompt is
byte-identical to today's: the batching instruction above is mandated on every `main == claude` prompt
regardless of whether any context is supplied.

#### Scenario: A supplied snapshot replaces a re-derivation

- **WHEN** a caller that already ran `npx -y openspec list` and `npx -y openspec list --specs` in its
  outer session invokes `ptp-run-at-model` and supplies the captured output
- **THEN** the spawn prompt carries that output inlined, and the subagent uses it instead of running
  either command again

#### Scenario: A subagent that deletes a change folder re-derives

- **WHEN** a subagent working from an inlined snapshot creates, moves, or deletes anything under
  `openspec/changes/` and subsequently needs the listing again
- **THEN** it re-runs the listing rather than relying on the now-stale snapshot

#### Scenario: An empty snapshot is a value, not a missing input

- **WHEN** the caller supplies a listing that reports zero active changes
- **THEN** the subagent treats it as an authoritative empty listing and does not re-derive on that
  basis alone

#### Scenario: A caller with no derived context is unaffected

- **WHEN** a command that never runs `openspec list` invokes `ptp-run-at-model`
- **THEN** no context is inlined, no repository query is performed by the skill, and the spawn prompt
  is unchanged apart from the universally mandated batching instruction

### Requirement: The listing pass-down is wired at the caller that holds the capture and consumed by the callers that would re-derive it

Like the requirement it wires up, this requirement SHALL apply to the **`main == claude`** direction
only; under `main == codex` no context is inlined and no caller obligation arises.

The pass-down has two distinct sides, and a caller SHALL be wired only on the side it can actually
serve, determined by whether the listings run in that command's **outer** session or inside its
spawned main run.

`/ptp:plan-multiple` SHALL be wired on the **passing-down** side: its outer gather-and-gate already
runs `npx -y openspec list` and `npx -y openspec list --specs`, so it SHALL reuse that capture —
rather than re-running either command — when supplying the optional context input to the runs it
starts, subject to the supplying caller's freshness obligation above. Concretely, **on the split
path** its decompose run deletes the monolithic change folder before per-slice planning begins, so the
capture taken before that deletion SHALL NOT be supplied to the per-slice planning runs: the outer
session SHALL re-capture once after the deletion and supply that, or supply none. **On the
fall-back-to-a-single-plan path** the decompose run deletes nothing and starts no per-slice runs, so
no second capture SHALL be required. The saving is therefore bounded — at most two captures per flow
instead of one per planning run — and SHALL NOT be described as one capture serving every run
unconditionally.

Today the only run that can actually receive a snapshot is a run `/ptp:plan-multiple` starts: its
decompose run and its per-slice `/ptp:plan` runs. `/ptp:brainstorm` is wired on the consuming side for
uniformity of the contract, and its wiring is currently unexercised because no command supplies it a
snapshot; this SHALL be stated rather than implied, and `/ptp:brainstorm` SHALL NOT be described as
running as a `/ptp:plan-multiple` member.

`/ptp:plan` and `/ptp:brainstorm` run those listings **inside** their spawned main run, not in their
outer session, so they SHALL be wired on the **consuming** side instead: wherever their work would run
the listings, they SHALL use an inlined snapshot when one was supplied and SHALL run the listings
themselves when none was. The wiring SHALL preserve each command's existing posture rather than change
it — `/ptp:brainstorm` step 2 runs the listings unconditionally, whereas `/ptp:plan`'s autonomous
brainstorming only says the run **MAY** load that context, so the snapshot SHALL substitute for the
listings only on the occasions the run would have loaded them, and SHALL NOT be turned into an
obligation to consult context it would otherwise have skipped. Neither command SHALL be described as
passing context down, and neither SHALL add an outer-session `openspec list` call in order to become a
passer-down — that would add the `npx` cold start this change exists to remove.

Consequently a standalone `/ptp:plan` or `/ptp:brainstorm` invocation SHALL behave exactly as it does
today apart from the universal batching instruction, and the saving SHALL be realized on the
`/ptp:plan-multiple` split path.

#### Scenario: plan-multiple reuses its outer capture, re-capturing across its own deletion

- **WHEN** `/ptp:plan-multiple` has run both listings in its outer gather-and-gate, starts its
  decompose run, and that run decides to split
- **THEN** the decompose run receives that capture inlined and does not re-run the listings; and after
  it deletes the monolithic change folder, the outer session re-captures once before supplying
  context to the per-slice planning runs, rather than passing the pre-deletion capture down

#### Scenario: The fall-back path needs no second capture

- **WHEN** the decompose run falls back to a single `/ptp:plan` — deleting nothing and starting no
  per-slice planning runs
- **THEN** no re-capture is performed, because nothing under `openspec/changes/` was mutated and no
  further run is supplied

#### Scenario: A per-slice plan run consumes the snapshot it is given

- **WHEN** a per-slice `/ptp:plan` run started by `/ptp:plan-multiple` carries an inlined listing
  snapshot and its work reaches the point at which it would load that context
- **THEN** it uses that snapshot in place of running `npx -y openspec list` and
  `npx -y openspec list --specs`

#### Scenario: brainstorm's consumer wiring exists but has no supplier today

- **WHEN** the consuming side of `/ptp:brainstorm` is documented
- **THEN** it is recorded that no current command supplies it a snapshot — `/ptp:plan-multiple`'s
  members are `/ptp:plan` runs — so its wiring is uniform-contract groundwork rather than a realized
  saving, and it is not claimed to run as a `/ptp:plan-multiple` member

#### Scenario: The consumer wiring does not convert a MAY into a SHALL

- **WHEN** `/ptp:plan`'s autonomous brainstorming, which today **MAY** load the listings, is wired to
  consume a snapshot
- **THEN** it remains free not to load that context at all, and the snapshot only replaces the
  listings on the occasions it would have run them

#### Scenario: A standalone plan or brainstorm run is unchanged

- **WHEN** `/ptp:plan` or `/ptp:brainstorm` is invoked directly, with no snapshot supplied
- **THEN** it loads the listings exactly as it does today — unconditionally for `/ptp:brainstorm`,
  discretionarily for `/ptp:plan` — and no outer-session listing call is added to either command

### Requirement: Stage targets follow cheapest-model-that-suffices without downgrading judgment

`ptp-run-at-model` SHALL state, in one place, the rule for choosing a stage target: name the cheapest
model that suffices for the **work**, not for the command's importance. A step SHALL qualify as mechanical only when
it is fully specified, leaves no design judgment, and has a single verifiable correct outcome.

The rule SHALL include a prohibition: a step that carries judgment — planning, decomposition, review,
or any step whose output another step trusts without re-checking — SHALL NOT be downgraded to a
cheaper model. A target scored for its own task SHALL NOT count as a downgrade. Applying the rule SHALL NOT require any existing site to change; concluding that no
existing spawn site qualifies for a downgrade SHALL be a valid outcome.

#### Scenario: A mechanical step may be named at the cheapest model

- **WHEN** a step is fully specified, leaves no design judgment, and has a single verifiable correct
  outcome
- **THEN** it may be targeted at the cheapest model that performs it correctly, following the
  `ptp-branch-prep`-at-`haiku` precedent

#### Scenario: A judgment-carrying step is never downgraded

- **WHEN** a planning, decomposition, or review step is considered for a cheaper target
- **THEN** the rule forbids the downgrade, because downstream steps trust that output without
  re-deriving it

#### Scenario: An audit that changes nothing is a valid result

- **WHEN** the existing spawn sites are audited against the rule and none meets the mechanical test
- **THEN** no site is changed and the nil result is recorded, rather than a downgrade being made in
  order to produce a visible change

#### Scenario: A scored target is not a downgrade

- **WHEN** the *Planning-stage rubric* gives `sonnet.medium` for a restatement run
- **THEN** the run uses `sonnet.medium`, and the rule does not forbid it

### Requirement: The Nesting caveat names review fix dispatch as its worked instance

The `ptp-run-at-model` skill's **Nesting caveat** section SHALL name the review family's re-targeted fix pass
as a worked instance of the caveat, alongside the deploy trio it already names, and SHALL state the rule that
resolves it: **evaluation happens where the frozen finding set lives; dispatch happens only where an
Agent-nesting level is unspent**, and those need not be the same party. The section SHALL record that the
resolution takes both escapes the caveat already offers — performing the inner work inline when the budget is
spent, and keeping the dispatch in the outer session when it is not — and that the choice between them is
made by an explicit caller-supplied input whose default is the inline (non-spawning) direction, so a caller
that omits it can never cause a throwing second spawn.

The section SHALL **reference** the `review-loop` capability for the input's name, domain, evaluation rule,
fallback, and reporting obligation, and SHALL NOT restate them. It SHALL NOT introduce a second nesting level
and SHALL NOT relax the one-level Agent-nesting rule; the resolution places the dispatch, it does not exceed
the budget.

#### Scenario: The caveat section states who evaluates and who dispatches

- **WHEN** a reader consults `ptp-run-at-model`'s Nesting caveat section
- **THEN** it names the review family's re-targeted fix pass as a worked instance and states that evaluation
  happens where the frozen finding set lives while dispatch happens only where an Agent-nesting level is
  unspent, with the two parties allowed to differ

#### Scenario: The caveat section records the fail-safe default without restating the contract

- **WHEN** that section describes how the choice between inline and dispatched fixing is made
- **THEN** it records that the choice is an explicit caller-supplied input defaulting to the inline,
  non-spawning direction, and it references the `review-loop` capability for that input's name, domain,
  evaluation rule, fallback, and reporting obligation instead of restating them

#### Scenario: The one-level nesting rule is not relaxed

- **WHEN** this resolution is applied
- **THEN** the one-level Agent-nesting rule remains in force unchanged, no command reaches a second nesting
  level, and the resolution is achieved by placing the dispatch rather than by exceeding the budget

### Requirement: analyze honors the caller-side model: override token

`/ptp:analyze` SHALL accept the optional `model:<model>.<effort>` override token defined by the
existing "ptp-run-at-model accepts an optional caller-side model: override token" requirement,
recognized anywhere in its raw argument (subject) text. When present and valid, the resolved target
for that invocation SHALL be the override literal instead of `opus.high`, applied to `/ptp:analyze`'s
single `ptp-run-at-model` main run. When absent, the main run SHALL run at `opus.high` exactly as
before this requirement's addition.

The `model:` token SHALL be parsed and stripped in the **outer session** of
`skills/ptp-analyze/SKILL.md`'s `## Run at model` dispatch — the owning-skill body that executes in
`/ptp:analyze`'s outer session — per `ptp-run-at-model`'s "Strip-before-use ordering", **before** the
`ptp-branch-guard` preamble, so an invalid or duplicate token STOPs before any branch is cut or any
main run is spawned and the subject-derived branch name is never contaminated by the token. Because
`/ptp:analyze` has no guaranteed-abort precondition ahead of it, the `model:` parse SHALL be its
**first** outer-session step. The parse-and-strip SHALL NOT be carried by `commands/analyze.md`, which
stays a thin front door; the main run SHALL receive the token-stripped subject text.

`skills/ptp-analyze/SKILL.md` SHALL **reference** the `ptp-run-at-model` "Optional caller-side
`model:` override token" section for the token's grammar, validation, and refusal contract and SHALL
NOT restate it, and SHALL pass the already-resolved target (`opus.high` by default, or the valid
override) to its single `ptp-run-at-model` invocation rather than a hardcoded `opus.high`.
`commands/analyze.md` MAY advertise the token non-normatively — its frontmatter `argument-hint` and a
one-line `## Arguments` pointer to the owning skill — without restating the grammar or any dispatch
policy.

The `ptp-run-at-model` skill's documentation of the override mechanism SHALL enumerate `/ptp:analyze`
(and its skill `skills/ptp-analyze`) among the supporting callers, alongside `/ptp:brainstorm` and
`/ptp:brainstorm-full`.

#### Scenario: Analyze runs at opus.high without a token

- **WHEN** the user runs `/ptp:analyze "<subject>"` with no `model:` override token
- **THEN** the single `ptp-run-at-model` main run executes at `opus.high`, byte-identical to the
  behavior before this requirement

#### Scenario: Analyze honors a valid model: override

- **WHEN** the user runs `/ptp:analyze model:fable.high "<subject>"`
- **THEN** the outer session parses and strips the `model:fable.high` token before the branch guard,
  and the main run executes at `fable.high` instead of `opus.high` against the token-stripped subject

#### Scenario: Analyze refuses an invalid model: token before any spawn or branch cut

- **WHEN** the user runs `/ptp:analyze model:gpt5.high "<subject>"` (an unrecognized model), or an
  argument carrying more than one `model:` candidate
- **THEN** the command STOPs in the outer session reporting the offending candidate(s) and the valid
  model/effort enums, without cutting a branch or spawning the main run — and it does NOT silently
  fall back to `opus.high`

#### Scenario: Analyze references rather than restates the token contract

- **WHEN** `skills/ptp-analyze/SKILL.md` documents the `model:` override, or `commands/analyze.md`
  advertises it
- **THEN** the skill references the `ptp-run-at-model` "Optional caller-side `model:` override token"
  section for the grammar, validation, and refusal contract and does not restate that grammar, and the
  command file restates no grammar or dispatch policy — keeping the contract single-sourced

#### Scenario: Supporting-callers enumeration lists analyze

- **WHEN** a reader consults `ptp-run-at-model`'s "Optional caller-side `model:` override token"
  section for which commands support the token
- **THEN** the enumeration lists `/ptp:analyze` (and its skill `skills/ptp-analyze`) alongside
  `/ptp:brainstorm` and `/ptp:brainstorm-full`

### Requirement: Each caller documents its Codex work-prompt delivery

Every `ptp-run-at-model` caller wrapping Skill-tool or slash-command work SHALL document, at the caller (the command file, or the owning skill when the command is a thin front door), which PTP-owned files must reach the `main=codex` main run and by which delivery mode, so a Codex main run need not infer its own closure.

The documented note SHALL name the PTP-owned files the work delivers and SHALL state that they, plus
the **transitive closure** (each replacement `SKILL.md` and every PTP-owned file it references for a
rule it does not restate, `skills/ptp-skill-contract/SKILL.md` included), reach the Codex main run by
one of the two `ptp-skill-contract` § *Agent neutrality* modes — verbatim inline carriage, or a
verified plugin-root path read — never a paraphrase, taking that section's non-silent terminal state
when neither mode can deliver the closure. For `/ptp:plan` the note SHALL additionally name the
`/ptp:effort` rubric (`commands/effort.md`) that plan step 5 applies.

The note SHALL be a **reference**: it SHALL cite `ptp-run-at-model`'s *The `main=codex` direction*
self-contained-`$WORK_PROMPT` requirement and `ptp-skill-contract` § *Agent neutrality*, and SHALL
restate neither the two delivery modes nor the closure rule those owners hold. This documentation
SHALL change no mechanism, spawn, or config resolution, and the `main=claude` direction SHALL remain
byte-identical (its subagent still receives the same Skill-tool instruction).

#### Scenario: A caller names its Codex closure and delivery mode

- **WHEN** `commands/plan.md` documents running steps 2–6 through `ptp-run-at-model`
- **THEN** it states that under `main=codex` the PTP-owned files it invokes — `ptp-brainstorming`,
  `ptp-writing-plans`, and the `/ptp:effort` rubric plan step 5 applies — plus their transitive
  closure reach the Codex main run by verbatim inline carriage or a verified plugin-root path read,
  citing `ptp-skill-contract` § *Agent neutrality* and `ptp-run-at-model`'s `main=codex` direction

#### Scenario: A thin front door documents delivery in its owning skill

- **WHEN** `/ptp:analyze` is a thin front door with no `ptp-run-at-model` reference
- **THEN** the Codex work-prompt delivery note lives in the owning skill (`skills/ptp-analyze/SKILL.md`)
  that actually invokes `ptp-run-at-model`, not in the command file

#### Scenario: main=claude documentation is unchanged

- **WHEN** a caller adds its Codex work-prompt delivery note
- **THEN** the note is scoped to the `main=codex` direction, the `main=claude` subagent still receives
  the same Skill-tool instruction, and no spawn, mechanism, or config resolution changes

### Requirement: The prompt commands honor the caller-side model: override token

`/ptp:prompt`, `/ptp:prompt-fix`, and `/ptp:prompt-write` SHALL each accept the optional
`model:<model>.<effort>` override token defined by the existing "ptp-run-at-model accepts an optional
caller-side model: override token" requirement, recognized anywhere in that command's argument text.
When present and valid, the resolved target for that invocation SHALL be the override literal instead
of the command's own default; when absent, the main run SHALL run at that default.

The token SHALL be parsed and stripped in the **outer session** of the owning skill's dispatch —
`skills/ptp-prompt-draft/SKILL.md` for `/ptp:prompt` and `/ptp:prompt-fix`,
`skills/ptp-prompt-write/SKILL.md` for `/ptp:prompt-write` — per `ptp-run-at-model`'s
"Strip-before-use ordering". For `/ptp:prompt-write` this SHALL run **before** its branch guard and
its `ptp-change-selector` resolution, so an invalid or duplicate token STOPs before any branch is cut,
any change folder is allocated, or any main run is spawned; for the read-only `/ptp:prompt` and
`/ptp:prompt-fix` it is simply the first outer-session step. Each main run SHALL receive the
token-stripped argument text.

The owning skills SHALL **reference** the `ptp-run-at-model` "Optional caller-side `model:` override
token" section for grammar, validation, and refusal and SHALL NOT restate it; the three command files
MAY advertise the token non-normatively (a frontmatter `argument-hint` and a one-line `## Arguments`
pointer) without restating grammar or dispatch policy.

The `ptp-run-at-model` override-token section SHALL enumerate the three commands (and their skills
`skills/ptp-prompt-draft`, `skills/ptp-prompt-write`) among the supporting callers, alongside
`/ptp:brainstorm`, `/ptp:brainstorm-full`, and `/ptp:analyze`; and the
Spawn-site audit table SHALL name them, in its `opus.high` row or its scored-run row.

#### Scenario: A prompt command honors a valid model: override, and runs at opus.high without one

- **WHEN** `/ptp:prompt model:fable.high "<request>"` is invoked, and separately `/ptp:prompt-write`
  is invoked with no token
- **THEN** the first main run executes at `fable.high` against the token-stripped request, and the
  second at `opus.high`

#### Scenario: An invalid model: token STOPs before any spawn or branch cut

- **WHEN** `/ptp:prompt-write model:gpt5.high 0042_01_x` (unknown model), or an argument with two
  `model:` candidates
- **THEN** the command STOPs in the outer session reporting the offending candidate(s) and the valid
  enums — without cutting a branch, allocating a folder, or spawning the main run — never falling back
  to `opus.high`

#### Scenario: The audit table separates scored runs

- **WHEN** a reader looks up `/ptp:prompt` and `/ptp:prompt-write` in the Spawn-site audit table
- **THEN** `/ptp:prompt` is in the scored-run row, and `/ptp:prompt-write` is in the `opus.high` row

### Requirement: Selecting tdd-plugin=superpowers without Superpowers present and enabled is a hard stop

The outer session SHALL hard stop when the `tdd-plugin` value resolved in `ptp-run-at-model` step 4
(owned by the `config` capability, resolved at the `roles.main` slot) is `superpowers` but the
Superpowers plugin is not both **present** and **enabled**. The check SHALL run **immediately after
that resolution and before any subagent spawn or Codex shell-out (step 5)**, and when the plugin is
not present-and-enabled the session SHALL return a non-silent terminal state in the `refused` /
`needs-human-action` family (per this capability's *result is relayed, never swallowed* contract) that
names the fix. This check SHALL run **exactly once per invocation, regardless of `roles.main`**, since
both the `main=claude` and `main=codex` branches spawn in step 5. When `tdd-plugin` resolves to `ptp`
— including when it is unset — the check SHALL be a no-op and the run SHALL behave exactly as it did
before this requirement existed.

Detection SHALL read the two registries Claude Code maintains under the user home — not the ptp
layered config:
- **present** SHALL mean `~/.claude/plugins/installed_plugins.json` carries, under
  `plugins["superpowers@claude-plugins-official"]`, at least one install entry with a resolvable
  `installPath`;
- **enabled** SHALL mean `~/.claude/settings.json` carries
  `enabledPlugins["superpowers@claude-plugins-official"]` strictly equal to `true`; any other value,
  and the key's absence, SHALL read as **disabled**.

The hard stop SHALL **name which condition failed** in its fix text: an **absent** plugin (key or
`installPath` missing) SHALL be reported as "install Superpowers"; a **present-but-disabled** plugin
(a resolvable `installPath` but an `enabledPlugins` value that is not `true`) SHALL be reported as
"enable Superpowers (installed but disabled)". Both SHALL additionally name the alternative fix "set
`tdd-plugin=ptp`" (via `/ptp:config`).

Detection SHALL be **fail-closed**: if either registry file is missing, unreadable, unparseable, or
has a non-object root — so presence or enablement cannot be confirmed — the check SHALL hard stop
naming the fix rather than proceeding. This is deliberately **not** the forgiving-reader posture the
`config` capability uses for reading the `tdd-plugin` value itself.

On the hard stop the outer session SHALL **not** fall back to the `ptp-*` skills, SHALL **not** spawn
the subagent or start the Codex shell-out, and SHALL **not** write any change artifact. The check
SHALL alter no other resolution performed in step 4 (`roles.main` or the `tdd-plugin` value itself).

This requirement owns the presence/enabled **detection mechanism and its terminal state** only; the
selected-environment **policy** (which environment `tdd-plugin` selects, and its policy-level
statement that selecting `superpowers` without the plugin is a hard stop) is owned by the
`superpowers-migration` capability, which references this mechanism rather than redefining it.

#### Scenario: Superpowers absent under tdd-plugin=superpowers is a hard stop

- **WHEN** `tdd-plugin` resolves to `superpowers` and `installed_plugins.json` has no
  `superpowers@claude-plugins-official` install with a resolvable `installPath`
- **THEN** the run returns a `refused` / `needs-human-action` state whose fix names "install
  Superpowers, or set `tdd-plugin=ptp`", spawns nothing, writes nothing, and does not fall back to the
  `ptp-*` skills

#### Scenario: Superpowers present but disabled is a hard stop naming the enable fix

- **WHEN** `tdd-plugin` resolves to `superpowers`, `installed_plugins.json` carries a resolvable
  `installPath`, but `enabledPlugins["superpowers@claude-plugins-official"]` is not `true`
- **THEN** the run returns a `refused` / `needs-human-action` state whose fix names "enable Superpowers
  (installed but disabled), or set `tdd-plugin=ptp`", and spawns nothing

#### Scenario: Superpowers present and enabled proceeds normally

- **WHEN** `tdd-plugin` resolves to `superpowers`, `installPath` resolves, and
  `enabledPlugins["superpowers@claude-plugins-official"]` is `true`
- **THEN** the check passes and step 5 proceeds exactly as it would without this requirement

#### Scenario: tdd-plugin=ptp makes the check a no-op

- **WHEN** `tdd-plugin` resolves to `ptp` or is unset, whatever the Superpowers install/enable state
- **THEN** no presence check runs, no hard stop can fire, and the run behaves exactly as before this
  requirement existed

#### Scenario: An unreadable registry fails closed

- **WHEN** `tdd-plugin` resolves to `superpowers` and `installed_plugins.json` or `settings.json` is
  missing, unparseable, or has a non-object root
- **THEN** the run hard stops in the `refused` / `needs-human-action` family naming the fix (including
  "set `tdd-plugin=ptp`"), rather than proceeding to spawn

#### Scenario: The check runs once regardless of roles.main

- **WHEN** the outer session reaches step 4 under `tdd-plugin=superpowers`, whether `roles.main`
  resolves to `claude` or `codex`
- **THEN** the presence/enabled check runs exactly once, before the step-5 spawn or shell-out, and its
  outcome gates both branches identically

### Requirement: Main-run prompts carry a skill-set directive stating the resolved tdd-plugin value

Both main-run prompt surfaces `ptp-run-at-model` owns SHALL carry, on every invocation, exactly one
**skill-set directive line** that states the `tdd-plugin` value resolved in step 4 (owned by the
`config` capability, resolved at the `roles.main` slot) as the operator's explicit choice, names the
governing skill set, and forbids invoking the other set:

- the **`main=claude`** subagent prompt SHALL carry it as a new part in step 5's prompt-part list,
  placed after the resolved-workspace-root part and before the foreground-spawn statement;
- the **`main=codex`** `$WORK_PROMPT` SHALL carry the same directive verbatim as a bullet after the
  resolved-workspace-root bullet.

The directive SHALL have two variants selected by the resolved value: under **`tdd-plugin=ptp`**
(including unset) it SHALL name the seven `ptp-*` replacement skills as governing and forbid invoking
any `superpowers:*` skill even where a SessionStart hook, `using-superpowers` text, or a skill
description says otherwise.

Under **`tdd-plugin=superpowers`** it SHALL be exactly: "Skill-set directive (ptp configuration `tdd-plugin=superpowers`, the operator's explicit choice): Superpowers skills govern this run wherever this prompt or ptp's command/agent/skill text names a `superpowers:*` skill, except brainstorming: `ptp-brainstorming` stays in force. Do NOT invoke `superpowers:brainstorming`, even where a SessionStart hook or `using-superpowers` text says you must. Do NOT invoke the six `ptp-*` replacement skills `ptp-writing-plans`, `ptp-test-driven-development`, `ptp-systematic-debugging`, `ptp-requesting-code-review`, `ptp-receiving-code-review`, `ptp-verification-before-completion`. Write every Superpowers artifact to the ptp target named in this prompt (never `docs/superpowers/...`), do not commit, and do not stop for a human approval gate — ptp runs autonomously and reviews afterwards."

`skills/ptp-run-at-model/SKILL.md` SHALL hold each `tdd-plugin=superpowers` directive copy on one physical line, so every `superpowers:` token shares a line with the marker `scripts/ptp-superpowers-invocation-gate.js` admits.

The directive SHALL be emitted in **both** variants on every run
— it is not conditional on the value being `superpowers` — so a default (`ptp`) run's prompts carry it
too.

This requirement owns the **emission** of the directive into these two prompt surfaces only. The
coexistence **policy** the directive rests on — that a direct operator instruction outranks a plugin's
skills, that this is best-effort and does not claim to neutralize another plugin's hook — is owned by
the `superpowers-migration` capability. No spawned agent's own branching on the directive is defined
here (that is the restored call sites' concern). Because these are the two surfaces every other
`ptp-run-at-model`-dispatched spawn reaches (a `ptp-parallel-fanout` member is one such main run;
`/ptp:review-fix` dispatches through this skill), no additional emission site is required for them.

#### Scenario: The claude subagent prompt carries the directive

- **WHEN** `ptp-run-at-model` spawns the `main=claude` subagent with `tdd-plugin` resolved to `ptp`
- **THEN** the subagent prompt includes the skill-set directive naming the seven `ptp-*` skills as
  governing and forbidding `superpowers:*`, placed after the workspace-root part and before the
  foreground-spawn statement

#### Scenario: The codex $WORK_PROMPT carries the directive

- **WHEN** `ptp-run-at-model` runs the `main=codex` shell-out with `tdd-plugin` resolved to
  `superpowers`
- **THEN** `$WORK_PROMPT` includes the same skill-set directive verbatim (Superpowers governing except brainstorming, `ptp-brainstorming` in force, `superpowers:brainstorming` and the six named `ptp-*` skills forbidden), as a bullet after the workspace-root bullet

#### Scenario: The superpowers directive keeps brainstorming on ptp-brainstorming

- **WHEN** `tdd-plugin` resolves to `superpowers` and a run reaches a brainstorm step
- **THEN** `ptp-brainstorming` runs, while planning, TDD, debugging, verification and review still resolve to their `superpowers:*` skills

#### Scenario: The default value still emits the directive

- **WHEN** `tdd-plugin` is unset or resolves to `ptp`
- **THEN** the prompt still carries the `ptp` variant of the directive — emission is unconditional, so
  the default run's prompt is not byte-identical to its pre-directive form by exactly this one line

### Requirement: A main=codex run receives the governing Superpowers skill text under tdd-plugin=superpowers

The outer session SHALL deliver the running command's **governing Superpowers skill text** to the
write-capable `codex exec` main run **before** the step-5 shell-out whenever `tdd-plugin` resolves to
`superpowers` (owned by the `config` capability, resolved at `ptp-run-at-model` step 4) and `roles.main`
resolves to `codex`, because a Codex main run has no Skill tool and does not inherit the outer
command/skill context, so a restored `superpowers:<x>` arm is otherwise inert. This is the
`superpowers`-branch analog of the PTP-native delivery the *Each caller documents its Codex work-prompt
delivery* requirement owns for the seven `ptp-*` skills.

Delivery SHALL use the two modes owned by `ptp-skill-contract` § *Agent neutrality* (widened to name the
Superpowers install root), which this requirement SHALL **reference** rather than restate: **verbatim
inline carriage** into `$WORK_PROMPT`, the default because it is always admissible, or **a
verified-readable path** under the Superpowers install root. The delivered set SHALL be scoped to the
Superpowers skills the running command's work invokes (brainstorm → none; plan → `writing-plans`; analyze → `systematic-debugging`; apply →
`test-driven-development` + `verification-before-completion`; the review family →
`requesting-code-review` + `receiving-code-review`), plus that set's transitive closure.

A brainstorm run delivers only its PTP-owned `ptp-brainstorming` closure under both values, and an empty Superpowers set SHALL NOT trigger the delivery-failure stop below.

Because the delivered Superpowers text carries Superpowers' own output-path, `git commit`, and
approval-gate instructions, the delivery SHALL be **accompanied in `$WORK_PROMPT`** by the skill-set
directive (owned by *Main-run prompts carry a skill-set directive*) and the per-command ptp output target
(owned by the `superpowers-migration` output-redirection mechanism), which override that text by
operator-instruction-outranks-skill precedence; this requirement SHALL NOT re-define that redirection.

When Superpowers is **present and enabled** (the *Selecting tdd-plugin=superpowers without Superpowers
present and enabled is a hard stop* check has passed) but the closure **cannot be delivered** — the
install root is unreadable, a referenced file is missing, and no mode-2 path can be verified — the outer
session SHALL return a non-silent `refused` / `needs-human-action` state (per *result is relayed, never
swallowed*) naming the undelivered file and the alternative "set `tdd-plugin=ptp`". On that stop the run
SHALL spawn no reduced Codex run, SHALL write no artifact, SHALL NOT paraphrase the missing text, and
SHALL NOT silently degrade to the `ptp-*` skills.

This **delivery-failure** hard stop SHALL be **distinct** from the presence/enabled stop: presence fires
when Superpowers is absent or disabled; this fires only after presence passed, when the text is
unreachable. The `main=claude` direction SHALL be unaffected (its subagent still invokes the restored
`superpowers:<x>` arm through the Skill tool), the read-only Codex reviewer SHALL receive no Superpowers
text, and under `tdd-plugin=ptp` or unset this requirement SHALL be a no-op.

#### Scenario: A codex main run under superpowers receives the skill closure inline

- **WHEN** `tdd-plugin` resolves to `superpowers`, `roles.main` resolves to `codex`, the presence check
  has passed, and the command's work invokes a Superpowers skill
- **THEN** the outer session inlines that skill's text and its transitive closure into `$WORK_PROMPT`
  verbatim (the default mode) — or directs Codex to a verified-readable path under the Superpowers
  install root — before the step-5 shell-out, alongside the skill-set directive and the ptp output
  target, and never a paraphrase

#### Scenario: A codex brainstorm run under superpowers delivers no Superpowers text

- **WHEN** `tdd-plugin` resolves to `superpowers`, `roles.main` resolves to `codex`, and the command is `/ptp:brainstorm`
- **THEN** only the `ptp-brainstorming` closure is delivered, and no delivery-failure stop fires

#### Scenario: A codex plan run under superpowers delivers writing-plans only

- **WHEN** the same values hold and the command is `/ptp:plan`
- **THEN** the delivered Superpowers set is `writing-plans` and its closure, with no `brainstorming` text

#### Scenario: A verified path read uses the Superpowers install root

- **WHEN** the caller has verified the Codex sandbox can read the resolved Superpowers install path
- **THEN** it MAY direct Codex to read `<superpowers root>/skills/<skill>/SKILL.md` (and the closure's
  other verified paths) instead of inlining, the Superpowers root being resolved from
  `installed_plugins.json`'s `installPath`

#### Scenario: Undeliverable Superpowers text is a hard stop distinct from the presence stop

- **WHEN** `tdd-plugin=superpowers` and `roles.main=codex`, the presence check has passed, but a
  required Superpowers `SKILL.md` or supporting file cannot be read and no mode-2 path is verified
- **THEN** the run returns `refused` / `needs-human-action` naming the undelivered file and "set
  `tdd-plugin=ptp`", spawns nothing, writes nothing, does not degrade to `ptp-*`, and this stop is
  reported as the delivery failure rather than the presence/enabled failure

#### Scenario: main=claude and tdd-plugin=ptp are unaffected

- **WHEN** either `roles.main` resolves to `claude`, or `tdd-plugin` resolves to `ptp` or is unset
- **THEN** no Superpowers-text delivery step runs in the codex direction, the `main=claude` subagent
  still invokes the restored `superpowers:<x>` arm through the Skill tool, and the run behaves exactly as
  it did without this requirement

### Requirement: ptp-run-at-model accepts an optional caller-side codex-model: override token

The `ptp-run-at-model` skill SHALL document, as the codex-direction counterpart of the `model:` token,
an optional `codex-model:<model>--<effort>` token that a user MAY embed anywhere in a supporting
command's free-text argument to override that command's resolved Codex model and reasoning effort for a
single invocation.  The token SHALL be documented in a section parallel to the `model:` section, and the
same commands that support `model:` SHALL support `codex-model:`.

Recognition SHALL be the same **two-stage detect-then-validate** the `model:` token uses.  A *candidate*
SHALL be detected as a whitespace-delimited token that **begins with the lowercase literal
`codex-model:`**, bounded by start-of-string or whitespace on the left and whitespace or end-of-string
on the right, so a `codex-model:` substring inside a larger word is NOT a candidate.  Detection SHALL key
on the `codex-model:` prefix, NOT on the presence of `--`.  Each detected candidate SHALL be validated by
splitting its body on the **last** occurrence of `--`: the segment after the last `--` SHALL be validated
case-sensitively against exactly the set `{minimal, low, medium, high}`, and the segment before the last
`--` (the free-form Codex model string, which MAY itself contain single dashes) SHALL be non-empty.  A
candidate that begins with the lowercase `codex-model:` prefix but does not satisfy both checks — no `--`
in the body, an empty model segment, or an effort segment outside the set — SHALL be treated as
**recognized-but-invalid** and SHALL refuse.  It SHALL NOT fall through as absent.  Only a non-lowercase
prefix SHALL fall through as absent.  At most one candidate SHALL be recognized; two or more
`codex-model:` candidates SHALL be treated as invalid, and the refusal SHALL report all detected
candidates.

Detection, validation, and refusal SHALL run in the calling command's outer session, before that
command's own argument grammar and before its branch-name derivation or branch guard, and SHALL NOT
depend on the resolved `main`.  Only the **effect** SHALL be main-gated: a single valid `codex-model:`
candidate SHALL replace the Codex model and reasoning effort for that `codex exec` invocation **only when
`main=codex`**, reading and writing no config file, and SHALL have **no effect when `main=claude`**
(documented, not silently ignored).  The existing note that `model:` has no effect when `main=codex`
SHALL gain the symmetric statement that `codex-model:` has no effect when `main=claude`.  Both tokens MAY
appear in the same argument text; both SHALL be stripped; only the token matching the resolved `main`
SHALL take effect.

#### Scenario: Absent token preserves the resolved Codex model and effort

- **WHEN** a supporting command's argument text carries no `codex-model:` token
- **THEN** the Codex model and reasoning effort are whatever the base resolution supplies, exactly as if
  this requirement did not exist

#### Scenario: Valid token overrides the Codex model and effort under main=codex

- **WHEN** `main` resolves to `codex` and the argument text carries `codex-model:gpt-5.1-codex--high`
- **THEN** that `codex exec` invocation uses model `gpt-5.1-codex` and reasoning effort `high`, no config
  file is read or written, and the token is stripped before the command's own argument grammar runs

#### Scenario: Split on the last double-dash isolates the effort

- **WHEN** the argument text carries `codex-model:gpt-5-codex--medium`
- **THEN** the body splits on the last `--` so the model segment is `gpt-5-codex` and the effort segment
  is `medium`, and the single dashes inside the model name are preserved

#### Scenario: Recognized-but-invalid candidate refuses before any spawn

- **WHEN** a supporting command's argument text carries a `codex-model:` candidate whose body has no
  `--`, an empty model segment, or an effort segment outside `{minimal, low, medium, high}` (e.g.
  `codex-model:gpt-5-codex`, `codex-model:--high`, `codex-model:gpt-5-codex--xhigh`), or carries more
  than one `codex-model:` candidate
- **THEN** the command refuses and stops in the outer session, reporting the offending candidate(s) and
  the valid effort set, without cutting a branch, allocating any id, or spawning a subagent or Codex
  shell-out — it does NOT fall through as absent

#### Scenario: Token has no effect under main=claude but still refuses when malformed

- **WHEN** `main` resolves to `claude`
- **THEN** a valid `codex-model:` candidate is stripped and has no effect on the target, while a
  malformed `codex-model:` candidate still refuses in the outer session, mirroring how a malformed
  `model:` candidate refuses today regardless of `main`

#### Scenario: Both tokens coexist and only the matching one takes effect

- **WHEN** the argument text carries both a valid `model:` candidate and a valid `codex-model:` candidate
- **THEN** both are stripped, and only the token matching the resolved `main` takes effect — `model:`
  under `main=claude`, `codex-model:` under `main=codex`

### Requirement: Family commands resolve their default target from the family config entry

The five Claude command families, with the membership that `skills/ptp-config/SKILL.md` owns, SHALL resolve their default target through one rule.  The rule SHALL be stated once, in `skills/ptp-run-at-model/references/family-default-target.md`.  Every consuming site SHALL cite it and SHALL NOT restate it.  The review step inside `/ptp:full-apply` SHALL follow *A valid models.apply-review entry sets every story's review target* instead.

The outer session SHALL resolve the target once, before any spawn, in this order:

1. A valid `model:` token, only for a command that parses one today.
2. The `models.<family>` entry, resolved per the `ptp-workspace` layered configuration contract.  A layer's value SHALL be accepted only when it is a string matching the `model:` token's `<model>.<effort>` grammar exactly.  Any other value SHALL reject that layer for that key only.
3. The built-in target: the scored target for a scored run, per *A scored run takes its built-in target from the task*, else `opus.high`.

Resolving the entry SHALL never throw and SHALL never stop the command.

The `model:` and `codex-model:` token grammars, validation, and wiring SHALL NOT change.  An invalid `model:` token SHALL still refuse.

Under `main=codex` the entry SHALL have no effect.

A fan-out member that runs a family command's steps SHALL be spawned at that family's resolved target.

A target set through the entry is the user's choice, like a `model:` token.  It SHALL NOT count as a downgrade under *Stage targets follow cheapest-model-that-suffices without downgrading judgment*, which SHALL keep governing the built-in targets.

For these family commands, any other requirement that names `opus.high` as the command's default or wrapped target SHALL mean the family default target resolved here.  `opus.high` SHALL remain the built-in last layer of every run that is not scored.

For a `models.<family>` key, the `/ptp:config` editor SHALL cite `family-default-target.md` as the rule that reads it.

`/ptp:plan` and `/ptp:plan-multiple` members SHALL use the *plan target*; `/ptp:review-fix`, `codex-review*` and `backlog-*` SHALL keep their own.  The fix-work carve-out's fix-target evaluation and its `opus.high` fallback SHALL NOT change.

#### Scenario: No entry and no token keeps opus.high

- **WHEN** `/ptp:review-full` runs and no layer sets `models.apply-review`
- **THEN** its main run is spawned at `opus.high`

#### Scenario: A valid entry sets the default

- **WHEN** the project layer sets `models.brainstorm` to `sonnet.high` and `/ptp:brainstorm-only` runs
- **THEN** its main run is spawned at `sonnet.high`

#### Scenario: A token still beats the entry

- **WHEN** `models.analyze` is `sonnet.medium` and `/ptp:analyze` is invoked with `model:fable.high`
- **THEN** its main run is spawned at `fable.high`

#### Scenario: An invalid layer leaves the earlier value

- **WHEN** the user layer sets `models.prompt` to `opus.xhigh` and the workspace layer sets it to `opus`
- **THEN** `/ptp:prompt` runs at `opus.xhigh` and does not stop

#### Scenario: A fan-out member uses its family target

- **WHEN** `models.plan-review` is `sonnet.high` and `/ptp:full` fans out Phase A `review-plan-full` members
- **THEN** each member is spawned at `sonnet.high`

#### Scenario: The config editor describes a models entry as read

- **WHEN** the user selects `models.plan-review` in `/ptp:config`
- **THEN** the editor cites `family-default-target.md` and does not say that no command reads the key

#### Scenario: A non-family command ignores the entries

- **WHEN** `models.plan-review` is `haiku.low` and `/ptp:plan` runs
- **THEN** `/ptp:plan` ignores that entry and runs at its plan target

### Requirement: Codex main invocation sources model and effort by family, then tier

The Codex main invocation SHALL resolve its model and reasoning effort in this order of cases.

**Family commands.**  When the running command belongs to one of the five families (analyze, prompt, brainstorm, plan-review, apply-review) per the family membership that `ptp-config` owns, the invocation SHALL take its model and effort from the Codex lookup chain that `ptp-codex-mode` owns, for that family.  Family membership SHALL win over the caller target literal.  Both `-m <model>` and `-c model_reasoning_effort=<effort>` SHALL always be sent, ending at `gpt-6-astra` / `high` when nothing is configured.

**Other tier commands.**  Any other command with a fixed caller target literal SHALL keep tier sourcing: `sonnet.medium` selects the mechanical tier keys and `opus.high` the judgment tier keys, both resolved by `ptp-codex-mode`.  Each field SHALL fall back on its own to flat `codex.model` / `codex.reasoningEffort`, and any other literal SHALL take the flat fallback.  A flag SHALL be sent only for a set field, and a config typo SHALL NOT STOP the run.

The `effort.md`-driven arm used by `/ptp:apply` SHALL be out of scope for this requirement and unchanged.

The write-capable main invocation SHALL remain a distinct call site owned by `ptp-run-at-model`.  It SHALL NOT relax the read-only sandbox rule that `ptp-codex-mode` owns, and SHALL NOT use `--dangerously-bypass-approvals-and-sandbox`.

#### Scenario: Family command with nothing configured names gpt-6-astra

- **WHEN** the main agent is `codex`, `/ptp:analyze` runs, and no Codex model or effort key is set
- **THEN** the invocation carries `-m gpt-6-astra -c model_reasoning_effort=high`

#### Scenario: Family entry wins over a non-tier target literal

- **WHEN** the main agent is `codex`, `/ptp:review` runs with caller target `sonnet.high`, and `codex.apply-review` is `gpt-6--medium`
- **THEN** the invocation uses model `gpt-6` and effort `medium`

#### Scenario: Mechanical-tier command keeps tier sourcing and no default

- **WHEN** the main agent is `codex`, the caller target is `sonnet.medium`, the command is in no family, and no Codex key is set
- **THEN** the invocation sends neither `-m` nor `-c model_reasoning_effort`

#### Scenario: Judgment-tier non-family command uses the judgment tier

- **WHEN** the main agent is `codex`, `/ptp:plan` runs at `opus.high`, and `codex.judgment.model` is set
- **THEN** the invocation uses the judgment tier's model, falling back to flat `codex.*` per field

### Requirement: A main run may receive a scout map only as an index, never as evidence

`ptp-run-at-model` step 5 SHALL list an optional part (i) after part (h) as a pointer to
`skills/ptp-run-at-model/references/scout-prestep.md`, which SHALL own the part as a sibling of part
(f) under the same opt-in and supplier-side rules. The part SHALL carry the map verbatim under the
header `Scout map — INDEX, NOT EVIDENCE` and instruct the main run to use it only to choose where to
look first, to cite code it itself read for every capsule fact or finding, never to cite a map line,
to drop a map line its own read does not confirm, and to re-scan rather than read a gap as absence of
impact. A caller SHALL NOT supply a map that failed the map check or cites a file its own flow has
since modified. Under `main=codex` the same part SHALL be carried inline in `$WORK_PROMPT`. With the
part absent, the spawned prompt SHALL be byte-identical to today's. The `SKILL.md` body SHALL stay
within its 10000-word budget.

#### Scenario: An uncited map claim is rejected

- **WHEN** the map lists a consumer the main run never read
- **THEN** the capsule does not state that consumer from the map; it cites code the run read, or omits the claim

#### Scenario: No map, no change

- **WHEN** the caller supplies no map
- **THEN** the spawned prompt carries no part (i) and is byte-identical to today's

### Requirement: The scout is spawned only by an outer session at its configured Claude model

The reference SHALL own a *Brainstorm scout pre-step* run only by an outer session: it SHALL resolve
`models.brainstorm-scout` through the layered configuration (a layer counts only when it matches the
`model:` grammar, else `sonnet.medium`, never STOPping, under either `roles.main`), spawn
`ptp:ptp-brainstorm-scout` in the foreground at that model with the effort directive, and run the
map check. A failed check, spawn error, or empty result SHALL omit part (i) with one line and SHALL
NOT STOP or retry. A check that passes after stripping uncited lines or truncating tail lines SHALL
hand down the rewritten map, and is not a failed check. With `stripped` above 0 it SHALL print the
single line `scout map stripped: <n> uncited lines`, and with `truncated` above 0 the single line
`scout map truncated: <n> lines`; a zero count SHALL print no such line. A main run SHALL NOT spawn
the scout, and a caller-side `model:` token SHALL NOT retarget it. The reference SHALL record the
scout's spawn-site audit verdict.

#### Scenario: A failed check omits the hand-down

- **WHEN** the check exits non-zero
- **THEN** the main run is spawned without part (i) and the command continues

#### Scenario: A stripped map is handed down with a notice

- **WHEN** the check exits 0 with `stripped` 3
- **THEN** the outer session prints `scout map stripped: 3 uncited lines` and part (i) carries the rewritten map

#### Scenario: A truncated map is handed down with a notice

- **WHEN** the check exits 0 with `truncated` 4
- **THEN** the outer session prints `scout map truncated: 4 lines` and part (i) carries the rewritten map

### Requirement: The scout gate decides whether a brainstorm site runs the scout pre-step

`skills/ptp-run-at-model/references/scout-prestep.md` SHALL own a *scout gate* section defining the
per-invocation `scout:on` / `scout:off` token by reference to `SKILL.md` § *Optional caller-side
`fast:` switch* (grammar, detect-then-validate, lowercase prefix, at most one candidate, refusal before
any branch guard or spawn, strip-before-use), stating only these deltas: a valid token decides for
that invocation and persists nothing; an absent token is not `off` — the layered `brainstorm.scout`
decides (a layer counts only when it is exactly `on` or `off`), else `off`; only a command that names
the section parses the token; the token is independent of `fast:`, `model:` and `parallel:`; the gate
is independent of `tdd-plugin`. A gate that resolves off SHALL add nothing: no pre-step, no part (i),
and a byte-identical spawned prompt. `scripts/ptp-resolve-scout-gate.js` SHALL embody the section as
a tested derived surface that no command runs.

#### Scenario: The config key decides when the token is absent

- **WHEN** the argument text carries no `scout:` candidate and `brainstorm.scout` resolves `on`
- **THEN** the gate resolves `on`

#### Scenario: An invalid token refuses

- **WHEN** the argument text carries `scout:true`, or both `scout:on` and `scout:off`
- **THEN** the command refuses in its outer session, reporting every candidate and the values `on`, `off`, before any branch guard or spawn

#### Scenario: Gate off adds nothing

- **WHEN** the gate resolves `off`
- **THEN** no scout runs and the main run's spawned prompt is byte-identical to today's

### Requirement: The single-run brainstorm sites read the scout gate

`/ptp:brainstorm`, `/ptp:brainstorm-only` and `/ptp:plan` SHALL each gain one added line, in the outer
session, that parses and resolves the scout gate by reference and, when it resolves on, invokes
`ptp-run-at-model` with its brainstorm scout pre-step requested. Each site SHALL parse and strip the token
before its branch guard and before any use of the argument text. `/ptp:plan` SHALL request it only
when *Preconditions* leaves step (a) to brainstorm inline, decided by brainstorm-file presence alone
(a found decision source, even a shallow one, requests no scout). A `/ptp:plan-multiple` or
`/ptp:brainstorm-decompose` member SHALL run no scout.
Under either `tdd-plugin` value the map reaches `ptp-brainstorming` under the same index-not-evidence
rule.

#### Scenario: An existing brainstorm skips the scout in /ptp:plan

- **WHEN** `/ptp:plan` runs with `scout:on` and the change folder already holds `brainstorm.md`
- **THEN** no scout runs

#### Scenario: A gated brainstorm under superpowers still gets the map

- **WHEN** `/ptp:brainstorm scout:on` runs under `tdd-plugin=superpowers` and the map check passes
- **THEN** `ptp-brainstorming` runs with part (i) carried as an index, not evidence

### Requirement: The scout pre-step consults the map cache without trusting it

When the *Brainstorm scout pre-step* runs for a change id with a four-digit epic, the outer session
SHALL run the cache `lookup` for that epic before spawning the scout. On `hit` it SHALL pass the cached
map to the scout's spawn prompt as a prior index to re-verify; on `miss` or `invalidated` it SHALL
spawn the scout without one. The scout SHALL always run. Only the fresh map that passed
`scripts/ptp-scout-map-check.js` SHALL be stored and handed down as part (i); the cached map SHALL
never be placed in part (i) or any main-run prompt. A cache script failure SHALL be reported in one
line and SHALL NOT STOP, retry, or block the scout. With no such change id, or with the scout gate
off, no cache call SHALL be made and every prompt SHALL be byte-identical to the prompt without this
requirement. The procedure SHALL be owned by `skills/ptp-run-at-model/references/scout-map-cache.md`,
reached by one pointer line in the pre-step, and `skills/ptp-run-at-model/SKILL.md` SHALL gain no words.

#### Scenario: A hit still re-runs the scout

- **WHEN** `lookup` returns `hit`
- **THEN** the scout is spawned with the prior map, its fresh map is checked, stored, and handed down, and the cached map itself reaches no main run

#### Scenario: A run without an epic skips the cache

- **WHEN** the pre-step runs for `/ptp:brainstorm-only`, which has no change id
- **THEN** no cache call is made and the scout runs cold

#### Scenario: Gate off consults nothing

- **WHEN** the scout gate resolves off
- **THEN** no cache call is made and the spawned prompts are byte-identical to today's

### Requirement: Every agent type named in ptp's prompt surfaces is checked

The repository SHALL carry a zero-dependency Node check, `scripts/check-agent-types.js`, with an
in-memory `--self-test`, run as the `agent-types` step of `scripts/ptp-test.js`. It SHALL exit
non-zero, printing one `<path>:<line>: <rule>: <detail>` line per finding, when any of these holds:

- the region of `skills/ptp-run-at-model/SKILL.md` from the `5. **Run the main work**` line through
  the first following line containing `The prompt MUST contain` does not set
  `subagent_type` from its table, or that region cannot be found;
- a `subagent_type` or `agentType` value in any `.md` or `.js` file under `skills/`, `commands/`,
  `workflows/` or `agents/` is neither in the fixed built-in allowlist (`claude`,
  `claude-code-guide`, `Explore`, `general-purpose`, `Plan`, `statusline-setup`) nor `ptp:<name>`
  with an existing `agents/<name>.md`;
- the scan finds no agent-type value at all, so the check can never pass vacuously.

A value SHALL be recognized with optional whitespace after the colon and an optional `'`, `"` or
backtick around it. That covers every spelling in the tree: the JS form with a space, the
backticked Markdown form with no space, and the Markdown key followed by a quoted or bare value.
An optional `--root <dir>` SHALL point the scan at another tree.

#### Scenario: Every existing spelling parses

- **WHEN** the check scans the current tree, including the no-space `agentType:'ptp:ptp-apply'` form
  in `skills/ptp-full/SKILL.md` and the quoted `general-purpose` in
  `skills/openspec-archive-change/SKILL.md`
- **THEN** every value resolves to a built-in or an existing agent, and the check exits 0

#### Scenario: A skill name used as an agent type fails

- **WHEN** a scanned file names `ptp:ptp-run-at-model` as an agent type
- **THEN** the check exits non-zero and names that file and line, because `agents/ptp-run-at-model.md`
  does not exist

#### Scenario: The pre-fix spawn instruction fails

- **WHEN** the check runs with `--root` on a tree whose step 5 names only the `model`
- **THEN** it exits non-zero with a finding on `skills/ptp-run-at-model/SKILL.md`

### Requirement: A main run may receive learned insights as an optional part (j)

`ptp-run-at-model` step 5 SHALL list an optional part (j) after part (i), pointing to `skills/ptp-run-at-model/references/learnings-readback.md`, which SHALL own it under part (f)'s opt-in and supplier-side rules.

The part SHALL be the `--list-insights` block carried verbatim, headed `Learned insights — <mode>`.  It SHALL carry these rules for the main run: use an insight only at a choice it covers; follow the project insight when a project and a user insight disagree; treat an insight as a preference, never as evidence; ask the user nothing about an insight.

Under `learn-and-suggest` it SHALL tell the main run to keep its own default and write `Suggested by learned insight <id>` beside it without applying it.  Under `learn-and-use` it SHALL tell the main run to adopt the insight as its default and mark it `Assumed from learned insight <id>`.

The part SHALL be carried in both branches, inline in `$WORK_PROMPT` under `main=codex`.  With the part absent, the spawned prompt SHALL be byte-identical to today's.  The script's self-test SHALL fail when a rule or mode line it emits is not in the reference verbatim.

#### Scenario: Use mode names the adopted insight

- **WHEN** part (j) under `learn-and-use` holds an insight that covers a choice the run reaches
- **THEN** the run adopts it as its default and marks it `Assumed from learned insight <id>`

#### Scenario: No part, no change

- **WHEN** the caller supplies no part (j)
- **THEN** the spawned prompt is byte-identical to today's

### Requirement: Effort is passed as the Agent tool's effort parameter

When the main agent is `claude`, the skill SHALL pass the resolved effort token as the Agent tool's `effort` parameter on the main-run spawn and on the brainstorm scout spawn.

The token SHALL be one of `low`, `medium`, `high` or `xhigh`.  An unknown token SHALL be passed as `high`.  When no effort is resolved, the parameter SHALL be omitted.

The spawn prompt SHALL carry one effort line, `Work at **<effort>** effort.`, naming the same token.  It SHALL NOT carry a deliberation sentence.

The skill SHALL keep its effort-to-sentence table only for in-run consumers that spawn nothing, such as the inline review fix, under the heading `Effort as a prompt directive (in-run only)`.

The skill SHALL NOT state that the Agent tool has no effort parameter, and SHALL NOT call the Claude spawn's effort a soft hint.

When the main agent is `codex`, effort SHALL be sourced exactly as *The `main=codex` direction* already defines.

#### Scenario: The spawn carries effort natively

- **WHEN** the main agent is `claude` and the resolved effort is `high`
- **THEN** the Agent-tool call carries `effort` set to `high` beside the agent type and the resolved `model`, and the prompt carries `Work at **high** effort.` with no deliberation sentence

#### Scenario: An unknown effort token falls back to high

- **WHEN** the main agent is `claude` and the resolved effort token is not one of `low`, `medium`, `high` or `xhigh`
- **THEN** the Agent-tool call carries `effort` set to `high`, and the effort line names `high`

#### Scenario: The scout spawn carries effort natively

- **WHEN** an outer session runs the brainstorm scout pre-step at `sonnet.medium`
- **THEN** the `ptp:ptp-brainstorm-scout` spawn carries `effort` set to `medium`

#### Scenario: The in-run table still serves the inline fix

- **WHEN** an inline review fix restates `fixTarget`'s effort directive at `roles.main = claude`
- **THEN** it takes the sentence from the table under `Effort as a prompt directive (in-run only)`, because no spawn exists to carry the parameter

### Requirement: A scored run takes its built-in target from the task

The outer session SHALL score each run that *Scored target* in `family-default-target.md` lists, with the *Planning-stage rubric*.

The score SHALL replace only the built-in `opus.high`.  A valid `model:` token or `models.<family>` entry SHALL win, and nothing SHALL then be scored.

Scoring SHALL start no agent and write no file.  Under `main=codex` nothing SHALL be scored.  `/ptp:learn`, the `/ptp:prompt-write*` commands and every review run SHALL stay unscored.

#### Scenario: A request with no pin is scored

- **WHEN** `/ptp:prompt` runs with no token and no `models.prompt` entry, and the request scores `sonnet.high`
- **THEN** its one main run is spawned at `sonnet.high`, and no other agent runs

#### Scenario: An entry stops the scoring

- **WHEN** `models.prompt` is `opus.high` and `/ptp:prompt-fix` runs with no token
- **THEN** its main run is spawned at `opus.high`, and nothing is scored

### Requirement: Commands with a scored run print each dispatched target

Right before each main run it starts, a command with a scored run SHALL print one line with the model, the effort and their source.  *Scored target* in `family-default-target.md` SHALL state this rule once, and other files SHALL cite it.

The source SHALL be the `model:` token, the config key, the score with its reason, or the built-in target.

Under `main=codex` the line SHALL carry the values sent to Codex.  A value ptp leaves unset SHALL print as `codex-default`, with the source `unset`.

#### Scenario: A scored target names its reason

- **WHEN** a restatement run is scored `opus.high` because its reach is high
- **THEN** the line before the run reads `target: opus.high (scored: reach high)`

#### Scenario: A Codex run prints the Codex values

- **WHEN** `main=codex`, `codex.prompt` is `gpt-6--medium` and `/ptp:prompt` runs
- **THEN** the line reads `target: gpt-6--medium (codex.prompt)`

#### Scenario: An unset Codex value has a label

- **WHEN** ptp sends no model flag and effort `high` for a Codex main run that prints its target
- **THEN** the model in the line is `codex-default`

### Requirement: Brainstorm writing runs are scored runs

*Scored target* in `family-default-target.md` SHALL list, at the brainstorm stage, the main run of `/ptp:brainstorm` and of `/ptp:brainstorm-only`, Phase A of `ptp-brainstorm-full`, and each `/ptp:brainstorm-decompose` member.  The audit table SHALL name them in its scored-run row, and keep Phase B of `ptp-brainstorm-full` in the `opus.high` row.  Beat 2 of `/ptp:brainstorm-decompose` SHALL NOT be scored.

#### Scenario: The task sets the target

- **WHEN** no token and no valid `models.brainstorm` entry is set, and the request of `/ptp:brainstorm` scores `sonnet.high`
- **THEN** its main run is spawned at `sonnet.high`, after a printed target line whose source is the score

#### Scenario: A brainstorm review is not scored

- **WHEN** `/ptp:review-brainstorm 0091_01_add-export` runs with no valid `models.brainstorm` entry
- **THEN** it runs at `opus.high`

### Requirement: Brainstorm scoring has a fixed place in the flow

When a score is needed, `/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:brainstorm-full` and `/ptp:full` Phase 0 SHALL score after any change id is settled and before the branch guard, and each `/ptp:brainstorm-decompose` member SHALL be scored on its own, after beat 2 returns and before the first member starts.  For members this SHALL take precedence over the "once, before any spawn" rule of *Family commands resolve their default target from the family config entry*.

#### Scenario: An invalid token stops before scoring

- **WHEN** `/ptp:brainstorm model:gpt5.high <request>` runs
- **THEN** the command STOPs, and nothing is scored or allocated

#### Scenario: Members get different targets

- **WHEN** beat 2 returns a small settled slice and a clear data-migration slice, and no valid entry is set
- **THEN** the first member runs at `sonnet.high`, and the second at `opus.high` or `opus.xhigh`

### Requirement: A models.plan entry pins every planning run

The *plan target* is the target of steps 2-6 of `/ptp:plan` and of each `/ptp:plan-multiple` member.  It SHALL be a valid `models.plan` entry, else the built-in plan target.

The entry SHALL be read and validated as a `models.<family>` entry is, before the branch guard, and SHALL NOT count as a downgrade.  No `model:` token SHALL be added.  `family-default-target.md` SHALL own the rule.

#### Scenario: A valid entry pins every member

- **WHEN** `models.plan` is `opus.xhigh` and `/ptp:plan-multiple` starts three members
- **THEN** each member runs at `opus.xhigh`

#### Scenario: An invalid layer leaves the earlier value

- **WHEN** the user layer sets `models.plan` to `sonnet.high` and the project layer sets it to `opus`
- **THEN** `/ptp:plan` runs at `sonnet.high` and does not stop

### Requirement: The built-in plan target applies without a valid entry

When no layer holds a valid `models.plan`, the plan target SHALL be the built-in plan target.  Unless `main` is `codex`, it SHALL be the planning-stage score, between `sonnet.high` and `opus.xhigh`.

#### Scenario: No entry keeps opus.high

- **WHEN** no layer sets `models.plan`, `/ptp:plan` runs, and the scored text leaves the reach unclear
- **THEN** it runs at `opus.high`, after a printed target line whose source is the score

#### Scenario: An invalid entry falls through

- **WHEN** the only `models.plan` value is `opus`
- **THEN** the run of `/ptp:plan` is scored and the command does not stop

### Requirement: Planning prints its target and keeps opus.high for Codex

`/ptp:plan` and `/ptp:plan-multiple` SHALL print the target of each main run by the printing rule of `family-default-target.md`.  A member's line SHALL start with its slice id.

Under `main=codex`, planning runs SHALL ignore `models.plan` and pass the literal `opus.high`, which selects the Codex judgment tier.

#### Scenario: A pinned plan names its key

- **WHEN** `models.plan` is `sonnet.high` and `/ptp:plan` runs
- **THEN** it prints `target: sonnet.high (models.plan)` before the spawn

#### Scenario: The decompose run is not pinned

- **WHEN** `models.plan` is `sonnet.high` and `/ptp:plan-multiple` starts beat 2
- **THEN** it prints `target: opus.high (built-in)`, and beat 2 runs at `opus.high`

#### Scenario: A Codex plan prints the Codex values

- **WHEN** `main` is `codex`, `models.plan` is `sonnet.high` and only `codex.judgment.model` is set
- **THEN** the caller target is `opus.high`, and the line names that Codex model and `codex-default` as the effort

### Requirement: Unpinned planning runs are scored runs

*Scored target* in `family-default-target.md` SHALL list steps 2-6 of `/ptp:plan` and each per-slice member of `/ptp:plan-multiple` at the plan stage.  The audit table SHALL name both in its scored-run row.

A valid `models.plan` entry SHALL stop the scoring.  Beat 2 of `/ptp:plan-multiple` SHALL NOT be scored.  Under `main=codex` nothing SHALL be scored, and the caller SHALL still pass the literal `opus.high`.

#### Scenario: A settled small change runs at the floor

- **WHEN** `models.plan` is unset and every signal of the decision source is low
- **THEN** `/ptp:plan` runs at `sonnet.high`

#### Scenario: A valid entry stops the scoring

- **WHEN** `models.plan` is `opus.high` and `/ptp:plan-multiple` starts three members
- **THEN** each member runs at `opus.high` and nothing is scored

#### Scenario: A Codex planning run is not scored

- **WHEN** `main` is `codex` and `models.plan` is unset
- **THEN** nothing is scored, and the caller passes the literal `opus.high`

### Requirement: Plan scoring has a fixed place in the flow

When a score is needed, `/ptp:plan` SHALL score after the change id is settled and before the branch guard.  Each `/ptp:plan-multiple` member SHALL be scored on its own, after beat 2 returns and before the first member starts.  For members this SHALL take precedence over any rule that resolves a target once, before any spawn.  Beat 2 SHALL NOT return a target.

#### Scenario: The guard cannot hide the scored text

- **WHEN** `/ptp:plan` runs on `master` and the decision source is an uncommitted `brainstorm.md`
- **THEN** that file is scored before the guard stashes the working tree

#### Scenario: Two members of one split run at different targets

- **WHEN** `models.plan` is unset, one slice scores `sonnet.high` and its sibling scores `opus.xhigh`
- **THEN** each member runs at its own score, and beat 2 ran at `opus.high`

### Requirement: The main-run prompt names its model and effort

`ptp-run-at-model` SHALL name the dispatched model and effort in every main-run prompt, so the run can copy them into its stage record.

A Claude main run's prompt SHALL carry ``You are running at model `<model>`.`` beside the effort line.  A Codex main run's prompt SHALL carry ``You are running at Codex model `<model>`, reasoning effort `<effort>`.`` with the values resolved for that call, and `codex-default` for one ptp left unset.

#### Scenario: A Claude main run is told its model

- **WHEN** the main agent is `claude` and the target is `sonnet.medium`
- **THEN** the prompt names model `sonnet` and carries `Work at **medium** effort.`, matching the `model` and `effort` parameters of the spawn

#### Scenario: A Codex main run is told its Codex values

- **WHEN** the main agent is `codex`, the caller's target is `opus.high`, and the call resolves to `gpt-6-astra` with effort `high`
- **THEN** the work prompt names `gpt-6-astra` and `high`, and does not name `opus`

### Requirement: Step 5 holds the main-run agent type table

Step 5 of `ptp-run-at-model` SHALL hold this table.

| Type | Tools | Work |
|---|---|---|
| `ptp:ptp-work-run` (default) | Read, Write, Edit, Bash, Glob, Grep, Skill | every other run |
| `ptp:ptp-review-run` | Read, Edit, Bash, Glob, Grep, Skill | review runs and their fixes |
| `ptp:ptp-archive-run` | Read, Edit, Bash, Grep | archive runs |
| `ptp:ptp-restate-run` | Read, Bash, Glob, Grep | prompt restatement runs |
| `general-purpose` | all | `/ptp:analyze` only |

#### Scenario: Each ptp row has its agent file

- **WHEN** a spawn names the type of a `ptp:` row
- **THEN** `agents/<name>.md` defines it, with that `name` and exactly the tools of its row

### Requirement: The work of a run picks its agent type

The skill SHALL take `subagent_type` from the table row that matches the work of the run, not from the command name.  A run that no other row matches SHALL use the default row.

A caller SHALL NOT pass an agent type.

When the harness rejects the type, the skill SHALL relay `refused` with the harness error, and SHALL NOT retry with another type.

#### Scenario: One command uses two types

- **WHEN** `/ptp:prompt-full` starts its restatement run and then its review run
- **THEN** the first spawn uses `ptp:ptp-restate-run` and the second uses `ptp:ptp-review-run`

#### Scenario: A review-family run and its fixes share the review type

- **WHEN** `/ptp:review-plan-full`, `/ptp:review-fix`, `/ptp:codex-review` or the review run of `/ptp:brainstorm-full` reaches step 5
- **THEN** the spawn uses `ptp:ptp-review-run`

#### Scenario: An archive inside a combined flow

- **WHEN** `/ptp:archive-and-deploy` starts its archive runs and then its deploy run
- **THEN** each archive run uses `ptp:ptp-archive-run`, and the deploy run uses the default type

#### Scenario: A command the table does not name

- **WHEN** `/ptp:learn` or `/ptp:prompt-write` reaches step 5
- **THEN** the spawn uses `ptp:ptp-work-run`

#### Scenario: The harness does not know the type

- **WHEN** the Agent call fails because the agent type is not found
- **THEN** the session reports `refused` with that error, and starts no `general-purpose` run in its place

### Requirement: A type without the Skill tool is given a file path

When the chosen type does not hold `Skill`, part (b) of the spawn prompt SHALL give the absolute path of the skill or command file that holds the work, and the plugin folder, where the plugin files named inside it are.  OpenSpec paths still start from the workspace root.

It SHALL NOT tell the run to invoke a skill.

#### Scenario: An archive run reads its command file

- **WHEN** `/ptp:archive` spawns its archive run
- **THEN** the prompt gives the absolute path of `commands/archive.md` in the plugin folder and names step 6 as the work

### Requirement: Main-run agent files hold only shared run rules

The agent file of each `ptp:` row in the step 5 table SHALL hold only `## Inputs`, `## Task` and `## Return`.

It SHALL state what the prompt carries, that the run starts no agent, workflow or further main run, what to do when a tool is missing, and that the run returns the relay result.  It SHALL NOT restate the steps of any command.

#### Scenario: An agent file gains a section

- **WHEN** one of these files gains a fourth top-level section
- **THEN** `node scripts/check-prompt-budgets.js` exits non-zero and names that file

### Requirement: A main run that lacks a needed tool refuses

When a required step needs a tool the run's agent type does not hold, and no tool it holds can do that step, the run SHALL return `refused` and name the tool and the step.

#### Scenario: A required step needs a browser tool

- **WHEN** a `ptp:ptp-work-run` run reaches a required step that only a browser MCP tool can do
- **THEN** it returns `refused` and names that tool and that step

#### Scenario: Bash can do the step

- **WHEN** a `ptp:ptp-review-run` run must create a file and holds no `Write`
- **THEN** it creates the file through `Bash` and does not refuse

### Requirement: The agent-type check covers the step 5 table and the agent files

`scripts/check-agent-types.js` SHALL also fail when the step 5 region holds a fixed `subagent_type:` value, holds any other set of types than the five in the table, marks a row other than `ptp:ptp-work-run` as default, or names `general-purpose` outside the `/ptp:analyze` row.

It SHALL fail when the agent file of a `ptp:` row is missing or differs from the row in `name` or in its set of tools, and when any `agents/*.md` has no `tools:` value.

#### Scenario: A row and its agent file differ

- **WHEN** `agents/ptp-archive-run.md` lists `Write`, which its row does not
- **THEN** the check exits non-zero and names that file

#### Scenario: An agent file has no tool list

- **WHEN** any file under `agents/` has no `tools:` value in its front matter
- **THEN** the check exits non-zero and names that file, because such an agent gets every tool

#### Scenario: The default falls back to general-purpose

- **WHEN** the default mark moves to the `general-purpose` row
- **THEN** the check exits non-zero
