## MODIFIED Requirements

### Requirement: Adopt run-at-model in the opus.high plan commands

`/ptp:plan` and `/ptp:plan-multiple` SHALL run their work via `ptp-run-at-model` at `opus.high`,
instead of running it at the in-session model. Their existing autonomous end-to-end behavior, required
outputs (`proposal.md`, `tasks.md`, spec deltas, `effort.md`, and `design.md` when the compact artifact
contract's conditional test is met, for `plan`; the per-slice plans for `plan-multiple`), validation, and
STOP semantics SHALL be preserved — only the executing model changes. `tldr.md` SHALL NOT be among the
required outputs: `/ptp:plan` writes one, but a missing one is only an advisory.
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

