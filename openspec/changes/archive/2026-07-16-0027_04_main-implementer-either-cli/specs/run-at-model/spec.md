# run-at-model — spec delta (0027_04)

## MODIFIED Requirements

### Requirement: Run work in a single foreground subagent via the Agent tool

When the main agent is `claude`, the skill SHALL spawn exactly **one foreground subagent via the
Agent tool** with the `model` set to the resolved target model, and SHALL wait for that subagent to
return before the command completes. In that direction it SHALL NOT use a background Workflow and
SHALL NOT fan out to multiple subagents for a single command invocation. When the main agent is
`codex`, the skill SHALL instead run the main work via the write-capable `codex exec` shell-out
defined by the "ptp-run-at-model runs main work as the resolved main agent" requirement, and SHALL
NOT spawn an Agent-tool subagent for that work.

#### Scenario: One blocking subagent per invocation

- **WHEN** a wrapped command runs with the main agent resolved to `claude`
- **THEN** the session spawns a single foreground Agent-tool subagent at the target model and blocks
  until it returns, rather than launching a background workflow or multiple agents

### Requirement: Effort is injected as a prompt directive, not a parameter

When the main agent is `claude`, because the Agent tool has no effort parameter, the skill SHALL
inject the effort as a prompt directive in the subagent prompt, mapping the effort token to a
deliberation instruction that mirrors `workflows/ptp-full-run.js` `effortDirective` (`xhigh`,
`high`, `medium`, `low`, and an unknown value falling back to the `high` directive). When the main
agent is `codex`, the skill SHALL instead source the reasoning effort from `codex.reasoningEffort`
(resolved by `ptp-codex-mode`) and MAY add a soft effort prompt hint to the piped prompt, rather
than injecting the `effortDirective` into a Claude Agent-tool subagent prompt. The skill SHALL
document that effort is a soft hint in both directions — the `claude` prompt directive and the
`codex` `codex.reasoningEffort` runtime setting plus optional prompt hint both influence, but never
hard-guarantee, the model's deliberation.

#### Scenario: Effort token maps to a directive

- **WHEN** the main agent is `claude` and the resolved effort is `high`
- **THEN** the subagent prompt includes the `high` deliberation directive (think carefully about
  interactions and edge cases before each edit)

#### Scenario: Each known effort token maps to its exact directive

- **WHEN** the main agent is `claude` and the resolved effort is `xhigh`, `high`, `medium`, or `low`
- **THEN** the subagent prompt includes, respectively: for `xhigh` "reason explicitly about
  invariants, edge cases, and failure modes before every edit; prefer correctness over speed."; for
  `high` "think carefully about interactions and edge cases before each edit."; for `medium` "apply
  normal care; verify each task before moving on."; for `low` "move directly on the obvious
  implementation." — matching `workflows/ptp-full-run.js` `effortDirective` verbatim

#### Scenario: Unknown effort falls back

- **WHEN** the main agent is `claude` and the resolved effort token is not one of
  `xhigh`/`high`/`medium`/`low`
- **THEN** the subagent prompt includes the `high` directive as the fallback

#### Scenario: Codex effort comes from codex.reasoningEffort

- **WHEN** the main agent is `codex`
- **THEN** the skill sources the reasoning effort from `codex.reasoningEffort` (resolved by
  `ptp-codex-mode`), optionally adding a soft effort prompt hint, rather than injecting the
  `ptp-full-run.js` `effortDirective` into a Claude Agent-tool subagent prompt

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

- **WHEN** a wrapped command has a step that requires an in-conversation user confirmation (e.g.
  archive's review-clean confirm or archive-force's empty/all scope-confirm STOP)
- **THEN** that confirmation runs in the outer session (before the main work, or surfaced via the
  main run's `needs-human-action` terminal state), never as an interactive prompt inside the
  non-interactive subagent or Codex shell-out

## ADDED Requirements

### Requirement: ptp-run-at-model runs main work as the resolved main agent

The `ptp-run-at-model` skill SHALL resolve the main agent (via `ptp-agent-roles`) and run the
command's main work accordingly: when the main agent is `claude`, it SHALL spawn ONE foreground
Claude Agent-tool subagent at the resolved model with effort injected as a prompt directive,
exactly as before this change; when the main agent is `codex`, it SHALL run the main work by
shelling out to a **write-capable** `codex exec` invocation (a `workspace-write` sandbox), with the
work description piped as the prompt. The caller-facing contract (a target plus a work description,
and a relayed terminal result of completed / refused / needs-human-action) SHALL be unchanged in
both directions.

#### Scenario: Default main agent uses the Claude Agent subagent unchanged

- **WHEN** `roles.main` resolves to `claude`
- **THEN** `ptp-run-at-model` spawns one foreground Claude Agent-tool subagent at the resolved
  model with the effort prompt directive, byte-identical to before this change

#### Scenario: Codex main agent runs a write-capable codex exec shell-out

- **WHEN** `roles.main` resolves to `codex`
- **THEN** `ptp-run-at-model` runs the main work by shelling out to a write-capable `codex exec`
  (a `workspace-write` sandbox), rather than spawning a Claude Agent-tool subagent

#### Scenario: Missing Codex CLI while codex is the main agent is surfaced, not silent

- **WHEN** the main agent is `codex` but the `codex` CLI is not available to run the main work
- **THEN** `ptp-run-at-model` relays a refused / needs-human-action terminal result (e.g. install
  `codex` or set `roles.main=claude`) and does not report a silent success

### Requirement: Codex main invocation reuses codex.model and codex.reasoningEffort

The Codex main invocation SHALL take its model from `codex.model` and its reasoning effort from
`codex.reasoningEffort`, both resolved by the `ptp-codex-mode` skill, and SHALL add no new config
keys. The write-capable main invocation SHALL be a distinct call site owned by `ptp-run-at-model`
and SHALL NOT relax the read-only sandbox rule that `ptp-codex-mode` owns for the Codex reviewer;
it SHALL NOT use `--dangerously-bypass-approvals-and-sandbox`.

#### Scenario: Codex main model and effort come from existing config

- **WHEN** the main agent is `codex` and `codex.model` / `codex.reasoningEffort` are set
- **THEN** the write-capable `codex exec` invocation uses that model and reasoning effort

#### Scenario: Reviewer read-only rule is untouched

- **WHEN** this change adds the write-capable main invocation
- **THEN** the Codex reviewer invocation owned by `ptp-codex-mode` remains `-s read-only` and is not
  loosened

### Requirement: The main-agent path documents its harness, sandbox, nesting, and effort constraints

The `ptp-run-at-model` skill SHALL document four constraints for the Codex main direction: the
Claude Code session remains the outer harness (a `codex` main run is a shell-out that returns
control to the session, not a Codex-launched session); the main implementer uses a write-capable
sandbox whose safety implications differ from the read-only reviewer; a `codex exec` main run is a
shell-out and not a Claude Agent-tool nesting level; and effort is a soft hint in both directions in
the sense that it never hard-guarantees the model's deliberation — for `claude` it is the prompt
directive, and for `codex` it is `codex.reasoningEffort` applied as an explicit Codex runtime setting
(`-c model_reasoning_effort=<effort>`) plus an optional soft prompt hint. (The requirement that the
branch guard and abort-preconditions run in the outer session before any main work in both directions
is owned by the "Outer session runs preconditions and the branch guard before spawning" requirement
above.)

#### Scenario: The four constraints are documented for the Codex main direction

- **WHEN** `ptp-run-at-model` documents the `main=codex` direction
- **THEN** it states all four constraints: the Claude Code session stays the outer harness; the main
  implementer's write-capable sandbox and its safety implications; the `codex exec` run is a
  shell-out and not a Claude Agent-tool nesting level; and effort is a soft hint (a prompt directive
  for `claude`; `codex.reasoningEffort` as an explicit runtime setting plus an optional soft prompt
  hint for `codex`)

### Requirement: apply and effort acknowledge the main agent may be Codex

The `/ptp:apply` and `/ptp:effort` steps SHALL acknowledge that the main agent may be Codex. When
the main agent is `claude`, `/ptp:apply` and `/ptp:effort` SHALL behave and output byte-identically
to before this change, including `/ptp:effort`'s haiku/sonnet/opus `{model}.{effort}` machine
format. When the main agent is `codex`, `/ptp:apply` SHALL perform the implementation via the Codex
main run, and `/ptp:effort`'s recommendation SHALL note that the model comes from `codex.model` and
the effort maps to the Codex reasoning-effort scale.

#### Scenario: Default apply is unchanged

- **WHEN** `roles.main` resolves to `claude` and `/ptp:apply` runs
- **THEN** `/ptp:apply` implements via the Claude Agent subagent, byte-identical to before this
  change

#### Scenario: Default effort recommendation is unchanged

- **WHEN** `roles.main` resolves to `claude` and `/ptp:effort` runs
- **THEN** `/ptp:effort` emits its existing haiku/sonnet/opus `{model}.{effort}` recommendation,
  byte-identical to before this change

#### Scenario: Codex main agent implements via Codex

- **WHEN** `roles.main` resolves to `codex` and `/ptp:apply` runs
- **THEN** the implementation is performed by the write-capable Codex main run

#### Scenario: Codex effort recommendation names the Codex model source

- **WHEN** `roles.main` resolves to `codex` and `/ptp:effort` runs
- **THEN** `/ptp:effort`'s recommendation notes that the model comes from `codex.model` and the
  effort maps to the Codex reasoning-effort scale
