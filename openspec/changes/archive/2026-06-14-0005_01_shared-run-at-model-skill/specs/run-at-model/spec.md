# run-at-model Specification

## ADDED Requirements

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

The skill SHALL spawn exactly **one foreground subagent via the Agent tool** with the `model` set to
the resolved target model, and SHALL wait for that subagent to return before the command completes.
It SHALL NOT use a background Workflow and SHALL NOT fan out to multiple subagents for a single
command invocation.

#### Scenario: One blocking subagent per invocation

- **WHEN** a wrapped command runs
- **THEN** the session spawns a single foreground Agent-tool subagent at the target model and blocks
  until it returns, rather than launching a background workflow or multiple agents

### Requirement: Effort is injected as a prompt directive, not a parameter

Because the Agent tool has no effort parameter, the skill SHALL inject the effort as a prompt
directive in the subagent prompt, mapping the effort token to a deliberation instruction that mirrors
`workflows/ptp-full-run.js` `effortDirective` (`xhigh`, `high`, `medium`, `low`, and an unknown value
falling back to the `high` directive). The skill SHALL document that this is a soft hint.

#### Scenario: Effort token maps to a directive

- **WHEN** the resolved effort is `high`
- **THEN** the subagent prompt includes the `high` deliberation directive (think carefully about
  interactions and edge cases before each edit)

#### Scenario: Each known effort token maps to its exact directive

- **WHEN** the resolved effort is `xhigh`, `high`, `medium`, or `low`
- **THEN** the subagent prompt includes, respectively: for `xhigh` "reason explicitly about
  invariants, edge cases, and failure modes before every edit; prefer correctness over speed."; for
  `high` "think carefully about interactions and edge cases before each edit."; for `medium` "apply
  normal care; verify each task before moving on."; for `low` "move directly on the obvious
  implementation." — matching `workflows/ptp-full-run.js` `effortDirective` verbatim

#### Scenario: Unknown effort falls back

- **WHEN** the resolved effort token is not one of `xhigh`/`high`/`medium`/`low`
- **THEN** the subagent prompt includes the `high` directive as the fallback

### Requirement: Outer session runs preconditions and the branch guard before spawning

The calling command SHALL run its cheap, abort-guaranteeing preconditions and (for write-capable
commands) the `ptp-branch-guard` preamble in the **outer session, before** `ptp-run-at-model` spawns
the subagent, because a subagent cannot launch the `ptp-branch-prep` workflow (one-level nesting).
The run/skip decision for the branch guard SHALL defer to `ptp-branch-guard` (e.g. `/ptp:master`
remains guard-exempt). A guaranteed abort SHALL NOT spawn a subagent. Because the subagent is
non-interactive (it cannot prompt the user mid-run), any step that requires an in-conversation user
confirmation SHALL run in the outer session — either before the spawn, or via the subagent returning
`needs-human-action` — and SHALL NOT be attempted inside the subagent.

#### Scenario: Branch is cut before the subagent runs

- **WHEN** a write-capable wrapped command runs while HEAD is on `master`
- **THEN** the outer session cuts the feature branch via `ptp-branch-guard` first, and only then
  spawns the subagent, whose own branch-guard check is a no-op

#### Scenario: Guaranteed abort does not spawn

- **WHEN** a cheap precondition fails (e.g. a missing change folder, or an empty-selector
  disambiguation the user must resolve)
- **THEN** the command aborts in the outer session without spawning a subagent

#### Scenario: Interactive confirmation is not attempted inside the subagent

- **WHEN** a wrapped command has a step that requires an in-conversation user confirmation (e.g.
  archive's review-clean confirm or archive-force's empty/all scope-confirm STOP)
- **THEN** that confirmation runs in the outer session (before the spawn, or surfaced via the
  subagent's `needs-human-action` terminal state), never as an interactive prompt inside the
  non-interactive subagent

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
