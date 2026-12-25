## ADDED Requirements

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

## MODIFIED Requirements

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
