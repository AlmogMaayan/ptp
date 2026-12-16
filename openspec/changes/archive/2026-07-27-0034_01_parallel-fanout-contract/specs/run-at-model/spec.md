## MODIFIED Requirements

### Requirement: Run work in a single foreground subagent via the Agent tool

When the main agent is `claude`, the skill SHALL spawn exactly **one foreground subagent via the
Agent tool** with the `model` set to the resolved target model, and SHALL wait for that subagent to
return before the command completes. In that direction it SHALL NOT use a background Workflow and
SHALL NOT fan out to multiple subagents for a single command invocation. When the main agent is
`codex`, the skill SHALL instead run the main work via the write-capable `codex exec` shell-out
defined by the "ptp-run-at-model runs main work as the resolved main agent" requirement, and SHALL
NOT spawn an Agent-tool subagent for that work.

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
