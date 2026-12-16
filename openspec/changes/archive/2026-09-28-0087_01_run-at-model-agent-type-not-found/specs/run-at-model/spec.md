## MODIFIED Requirements

### Requirement: Run work in a single foreground subagent via the Agent tool

When the main agent is `claude`, the skill SHALL spawn exactly **one foreground subagent via the
Agent tool** with the `model` set to the resolved target model, and SHALL wait for that subagent to
return before the command completes. In that direction it SHALL NOT use a background Workflow and
SHALL NOT fan out to multiple subagents for a single command invocation. When the main agent is
`codex`, the skill SHALL instead run the main work via the write-capable `codex exec` shell-out
defined by the "ptp-run-at-model runs main work as the resolved main agent" requirement, and SHALL
NOT spawn an Agent-tool subagent for that work.

In the `claude` direction the spawn SHALL name the harness built-in agent type `general-purpose` —
written in the skill's step 5 as `subagent_type: general-purpose` beside the resolved `model` — and
SHALL NOT leave the agent type to the caller's choice. `ptp-run-at-model` is a skill, not an agent:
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

- **WHEN** a wrapped command (for example `/ptp:archive` at `sonnet.medium`) reaches step 5 with the
  main agent resolved to `claude`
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

## ADDED Requirements

### Requirement: Every agent type named in ptp's prompt surfaces is checked

The repository SHALL carry a zero-dependency Node check, `scripts/check-agent-types.js`, with an
in-memory `--self-test`, run as the `agent-types` step of `scripts/ptp-test.js`. It SHALL exit
non-zero, printing one `<path>:<line>: <rule>: <detail>` line per finding, when any of these holds:

- the region of `skills/ptp-run-at-model/SKILL.md` from the `5. **Run the main work**` line through
  the first following line containing `The prompt MUST contain` does not name
  `subagent_type: general-purpose`, or that region cannot be found;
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
