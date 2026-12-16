# run-at-model Specification Delta

## MODIFIED Requirements

### Requirement: Adopt run-at-model in the opus.high plan commands

`/ptp:plan` and `/ptp:plan-multiple` SHALL run their work via `ptp-run-at-model` at `opus.high`,
instead of running it at the in-session model. Their existing autonomous end-to-end behavior, required
outputs (`proposal.md`, `tasks.md`, spec deltas, `effort.md`, and `design.md` when the compact artifact
contract's conditional test is met, for `plan`; the per-slice plans for `plan-multiple`), validation, and
STOP semantics SHALL be preserved — only the executing model changes. `TLDR.md` SHALL NOT be among the
required outputs: `/ptp:plan` no longer writes one.
For both commands the `ptp-branch-guard` preamble SHALL run in the outer session before the subagent is
spawned (both commands are write-capable). For `/ptp:plan-multiple` the **"implementation already
started" STOP** (a guaranteed abort triggered by a checked task or matching implementation diff on the
target monolithic change) SHALL run in the outer session before the subagent is spawned, and on that
abort the command SHALL NOT spawn the `opus.high` subagent. Because `/ptp:plan-multiple` invokes the
`ptp:plan` skill once per slice, that per-slice delegation, when it runs inside the spawned subagent,
SHALL be performed as an **inline Skill invocation in the subagent's own context** and SHALL NOT be
treated as a nested Agent or Workflow spawn.

#### Scenario: plan runs at opus.high without asking to switch

- **WHEN** the user runs `/ptp:plan` while the session is on a different model/effort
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

### Requirement: apply and effort acknowledge the main agent may be Codex

The `/ptp:apply` step SHALL acknowledge that the main agent may be Codex: when the main agent is
`claude`, `/ptp:apply` SHALL implement via the Claude Agent subagent, and when it is `codex`,
`/ptp:apply` SHALL perform the implementation via the write-capable Codex main run.

`/ptp:effort` SHALL emit its `{model}.{effort}` recommendation in the unchanged haiku/sonnet/opus
vocabulary **irrespective of the resolved `roles.main`**, and SHALL persist **no** note about the Codex
direction — `openspec/changes/<id>/effort.md` is exactly one line, per the `effort-rubric` capability.
`/ptp:effort` SHALL NOT resolve `roles.main` in apply mode, the resolution having no observable effect on a
file that records nothing about it.

The `roles.main=codex` runtime invariant SHALL remain owned by `ptp-agent-roles`, `ptp-codex-mode` and
`ptp-run-at-model`: the runtime model comes from `codex.model` and the runtime reasoning effort **solely**
from `codex.reasoningEffort`, and an `effort.md` value SHALL NEVER be derived into, defaulted into, or
substituted for the `-c model_reasoning_effort` runtime value. `commands/effort.md` SHALL record that
invariant in a single pointing sentence and SHALL NOT restate its resolution.

#### Scenario: Default apply is unchanged

- **WHEN** `roles.main` resolves to `claude` and `/ptp:apply` runs
- **THEN** `/ptp:apply` implements via the Claude Agent subagent, unchanged

#### Scenario: Codex main agent implements via Codex

- **WHEN** `roles.main` resolves to `codex` and `/ptp:apply` runs
- **THEN** the implementation is performed by the write-capable Codex main run

#### Scenario: The effort file is identical under either role

- **WHEN** `/ptp:effort` runs for the same change once with `roles.main=claude` and once with
  `roles.main=codex`
- **THEN** both runs write the same single `{model}.{effort}` line, and neither writes a note about the
  main agent

#### Scenario: The codex runtime invariant is unaffected

- **WHEN** `roles.main` resolves to `codex`, `codex.reasoningEffort` is `medium`, and the change's
  `effort.md` reads `opus.xhigh`
- **THEN** the Codex run's `-c model_reasoning_effort` value is `medium` from `codex.reasoningEffort`, and
  `xhigh` is never passed as a runtime reasoning-effort value
