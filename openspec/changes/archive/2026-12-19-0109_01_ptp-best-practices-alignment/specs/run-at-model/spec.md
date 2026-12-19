## ADDED Requirements

### Requirement: Effort is passed as the Agent tool's effort parameter

When the main agent is `claude`, the skill SHALL pass the resolved effort token as the Agent tool's `effort` parameter on the main-run spawn and on the brainstorm scout spawn.

The token SHALL be one of `low`, `medium`, `high` or `xhigh`.  An unknown token SHALL be passed as `high`.  When no effort is resolved, the parameter SHALL be omitted.

The spawn prompt SHALL carry one effort line, `Work at **<effort>** effort.`, naming the same token.  It SHALL NOT carry a deliberation sentence.

The skill SHALL keep its effort-to-sentence table only for in-run consumers that spawn nothing, such as the inline review fix, under the heading `Effort as a prompt directive (in-run only)`.

The skill SHALL NOT state that the Agent tool has no effort parameter, and SHALL NOT call the Claude spawn's effort a soft hint.

When the main agent is `codex`, effort SHALL be sourced exactly as *The `main=codex` direction* already defines.

#### Scenario: The spawn carries effort natively

- **WHEN** the main agent is `claude` and the resolved effort is `high`
- **THEN** the Agent-tool call carries `effort` set to `high` beside the `general-purpose` agent type and the resolved `model`, and the prompt carries `Work at **high** effort.` with no deliberation sentence

#### Scenario: An unknown effort token falls back to high

- **WHEN** the main agent is `claude` and the resolved effort token is not one of `low`, `medium`, `high` or `xhigh`
- **THEN** the Agent-tool call carries `effort` set to `high`, and the effort line names `high`

#### Scenario: The scout spawn carries effort natively

- **WHEN** an outer session runs the brainstorm scout pre-step at `sonnet.medium`
- **THEN** the `ptp:ptp-brainstorm-scout` spawn carries `effort` set to `medium`

#### Scenario: The in-run table still serves the inline fix

- **WHEN** an inline review fix restates `fixTarget`'s effort directive at `roles.main = claude`
- **THEN** it takes the sentence from the table under `Effort as a prompt directive (in-run only)`, because no spawn exists to carry the parameter

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Effort is injected as a prompt directive, not a parameter

**Reason**: The Agent tool now takes an `effort` parameter.

**Migration**: See "Effort is passed as the Agent tool's effort parameter".
