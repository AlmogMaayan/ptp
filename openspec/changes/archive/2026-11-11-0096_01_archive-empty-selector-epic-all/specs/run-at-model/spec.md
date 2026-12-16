## MODIFIED Requirements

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
  archive's review-clean confirm)
- **THEN** that confirmation runs in the outer session (before the main work, or surfaced via the
  main run's `needs-human-action` terminal state), never as an interactive prompt inside the
  non-interactive subagent or Codex shell-out
