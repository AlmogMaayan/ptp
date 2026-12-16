## ADDED Requirements

### Requirement: The workflow apply agent honors roles.main

The workflow apply agent `agents/ptp-apply.md` SHALL resolve the role pair `{ main, reviewer }` via `ptp-agent-roles` and implement accordingly (it is spawned as `ptp:ptp-apply` by `workflows/ptp-full-apply.js`). When `main` resolves to `claude`, it SHALL implement the change in-session,
byte-identical to its behavior before this change. When `main` resolves to `codex`, it SHALL deliver
the same apply protocol — test-first per the resolved `tdd` key, one-task-at-a-time sequencing,
checking a task `[x]` only after its acceptance condition is verified, start-of-run re-validation, the
`stages/apply.json` record, and never archiving or committing — to a write-capable
`codex exec -s workspace-write` shell-out whose model comes from `codex.model` and whose reasoning
effort comes from `codex.reasoningEffort` (both resolved by `ptp-codex-mode`), and SHALL NOT implement
the change itself in that direction.

The Codex `$WORK_PROMPT` SHALL be self-contained per `ptp-skill-contract`'s Agent-neutrality delivery
modes — inlining the protocol verbatim or directing Codex to read the specific repository files that
carry it — and SHALL NOT merely name a Claude Skill to invoke. It SHALL carry the resolved change id,
the workspace root, and the artifact paths verbatim, plus the note that HEAD is already on the feature
branch so `ptp-branch-prep` SHALL NOT be launched. The write-capable invocation SHALL append `-m` and
`-c model_reasoning_effort` only when the corresponding key is set, SHALL NOT use
`--dangerously-bypass-approvals-and-sandbox`, and SHALL NOT loosen the read-only reviewer rule that
`ptp-codex-mode` owns.

The agent's returned JSON `{ stageReached, tasksChecked, tasksTotal, validationPassed, notes }` SHALL
be byte-identical in both directions.

#### Scenario: Default main agent applies in-session unchanged

- **WHEN** `roles.main` resolves to `claude` and the workflow spawns `ptp:ptp-apply`
- **THEN** the agent implements the change in-session, byte-identical to before this change, and
  returns the same `{ stageReached, tasksChecked, tasksTotal, validationPassed, notes }` object

#### Scenario: Codex main agent applies via a write-capable shell-out

- **WHEN** `roles.main` resolves to `codex` and the workflow spawns `ptp:ptp-apply`
- **THEN** the agent delivers the apply protocol to a write-capable `codex exec -s workspace-write`
  run whose model and reasoning effort come from `codex.model` / `codex.reasoningEffort`, does not
  implement the change itself, and returns the same JSON contract

#### Scenario: The Codex work prompt is self-contained

- **WHEN** the agent builds the `$WORK_PROMPT` for the `main=codex` direction
- **THEN** the prompt spells out the apply protocol or directs Codex to read the specific repository
  files that carry it, carries the change id / workspace root / artifact paths and the
  do-not-launch-`ptp-branch-prep` note, and never merely names a Claude Skill to invoke

### Requirement: A missing Codex CLI on the apply path is surfaced, never silent

The workflow apply agent SHALL, when it resolves `main = codex` but the `codex` CLI is not available (not on PATH), return `stageReached: "blocked"` with remediation in `notes` (install `codex`, or set `roles.main=claude`) and SHALL NOT silently fall back to implementing the change as Claude.

#### Scenario: Missing codex blocks rather than falling back

- **WHEN** `roles.main` resolves to `codex` but `codex` is not on PATH when the apply agent runs
- **THEN** the agent returns `stageReached: "blocked"` naming the missing CLI and its remediation in
  `notes`, and does not implement the change as Claude

### Requirement: The full-apply workflow orchestrator stays role-agnostic

`workflows/ptp-full-apply.js` SHALL continue to spawn `agentType: ptp:ptp-apply` and SHALL read no
`roles.main` or `codex.*` configuration itself; its `APPLY_SCHEMA` and its returned contract SHALL
stay byte-identical. `/ptp:full`, `/ptp:full-apply`, and `/ptp:backlog-run` SHALL therefore inherit
the role-aware apply path without any further edit of their own.

#### Scenario: Orchestrator reads no role config and callers inherit the branch

- **WHEN** the role-aware apply agent is introduced
- **THEN** `workflows/ptp-full-apply.js` still spawns `ptp:ptp-apply`, reads no `roles.main`/`codex.*`
  config, and keeps `APPLY_SCHEMA` and its return contract byte-identical, so `/ptp:full`,
  `/ptp:full-apply`, and `/ptp:backlog-run` gain the role-aware apply path with no change of their own

### Requirement: roles.main resolution has a tested executable embodiment

PTP SHALL carry a derived executable surface, `scripts/ptp-resolve-roles.js`, that implements the
`roles.main` resolution owned by `ptp-agent-roles` — layered configuration precedence, the
`PTP_MAIN_AGENT` opt-in fallback used only when configuration leaves `roles.main` unset, the ultimate
default `claude`, and the reviewer derived as the other agent — introducing no resolution rule the
skill does not state and deferring to the skill where they disagree. The ptp dogfooding suite
(`scripts/ptp-test.js`) SHALL exercise this resolution across layered precedence, `PTP_MAIN_AGENT`,
and an out-of-enum value defaulting to `claude`.

#### Scenario: The derived resolver matches the skill's precedence

- **WHEN** `scripts/ptp-resolve-roles.js` resolves `roles.main` with a project layer, a global layer,
  the `PTP_MAIN_AGENT` env var, and an out-of-enum value in play
- **THEN** it returns `{ main, reviewer }` following `ptp-agent-roles`' precedence — explicit config
  over detection, `PTP_MAIN_AGENT` only when config leaves it unset, and `claude` when no valid value
  is found — and the ptp dogfooding suite asserts these cases

#### Scenario: An out-of-enum value defaults to claude

- **WHEN** the only `roles.main` value present is out-of-enum and `PTP_MAIN_AGENT` is absent
- **THEN** `scripts/ptp-resolve-roles.js` resolves `main = claude`, `reviewer = codex`, without
  throwing or stopping
