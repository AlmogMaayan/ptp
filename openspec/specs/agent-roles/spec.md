# agent-roles Specification

## Purpose
TBD - created by archiving change 0027_01_agent-role-config-foundation. Update Purpose after archive.
## Requirements
### Requirement: roles.main resolution from layered config

The system SHALL provide a single canonical contract (the `ptp-agent-roles` skill) for
resolving which agent is the **main** planning/implementation agent. Resolution SHALL follow
the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its
precedence. The resolved value of `roles.main` SHALL be one of `claude` or `codex`. Each layer
whose file is missing, whose key is absent, whose JSON is unparseable, or whose value is
out-of-enum SHALL leave the previously resolved value unchanged (a valid global value SHALL NOT
be overridden by a missing or malformed project layer); the default `claude` SHALL apply only
when no layer supplies a valid value. Resolution SHALL NOT fail or stop the command over a
configuration typo.

`roles.main` SHALL resolve independently of `codex.mode`, `codex.model`, and
`codex.reasoningEffort`; setting one never implies the other.

#### Scenario: Project value overrides global

- **WHEN** the global config sets `roles.main` to `claude` and the project config sets it to
  `codex`
- **THEN** the resolved main agent is `codex`

#### Scenario: No valid value anywhere defaults to claude

- **WHEN** no configuration layer supplies a valid `roles.main` — every layer is missing, has the
  key absent, has unparseable JSON, or has a value that is not one of `claude`/`codex`
- **THEN** the resolved main agent is `claude` and the command proceeds without stopping

#### Scenario: A malformed project layer preserves the valid global value

- **WHEN** the global config validly sets `roles.main` to `codex` and the project config is
  missing, unparseable, key-absent, or out-of-enum
- **THEN** the resolved main agent remains `codex` and the command proceeds without stopping

### Requirement: Reviewer agent is derived from the main agent

The `ptp-agent-roles` skill SHALL expose a role pair `{ main, reviewer }` in which `reviewer`
is the agent that is not `main` (`claude` ↔ `codex`). Only `roles.main` SHALL be stored in
config; the reviewer SHALL NOT be a separate stored key, so a state where `main` equals
`reviewer` is unrepresentable.

#### Scenario: Reviewer is the other agent

- **WHEN** the resolved `roles.main` is `codex`
- **THEN** the resolved role pair has `main = codex` and `reviewer = claude`

#### Scenario: Default role pair preserves today's roles

- **WHEN** `roles.main` is unset (resolves to the default `claude`)
- **THEN** the resolved role pair has `main = claude` and `reviewer = codex`

### Requirement: roles.main is documented and configurable

The README `## Configuration` section SHALL document `roles.main` (type string, enum
`claude|codex`, default `claude`, purpose, and an example showing the `roles` object). The
`/ptp:config` interactive editor SHALL offer `roles.main` as a selectable parameter with its
enum values and SHALL write it via the existing safe merge-write that preserves other config
keys (including `codex.*`).

#### Scenario: README documents the key

- **WHEN** a reader opens `README.md` at the `## Configuration` section
- **THEN** `roles.main` is documented with its enum `claude|codex`, default `claude`, and an
  example config block showing the `roles` object beside the `codex` object

#### Scenario: /ptp:config can set roles.main without clobbering other keys

- **WHEN** a user runs `/ptp:config`, selects `roles.main`, and chooses `codex`, while the
  target config already contains a `codex.mode` value
- **THEN** the config file is written with `roles.main = codex` and the pre-existing
  `codex.mode` value is preserved

### Requirement: Default main agent preserves all existing behavior

When `roles.main` resolves to the default `claude`, every existing ptp flow SHALL remain
byte-identical to its behavior before this change: Claude is the main planning/implementation
agent working in-session and Codex is the gated reviewer. This change SHALL NOT modify any
reviewer orchestrator, the `ptp-run-at-model` skill, the `ptp-codex-mode` skill, or the
`apply`/`effort` steps.

#### Scenario: Default resolution changes no flow

- **WHEN** `roles.main` is unset or set to `claude`
- **THEN** the resolved main agent is `claude`, the reviewer is `codex`, and no
  reviewer/implementer/apply/effort behavior differs from before this change

### Requirement: roles.main default detection from an opt-in signal

The `ptp-agent-roles` skill SHALL resolve `roles.main` with the precedence, highest to lowest:
(1) `roles.main` in the project config, (2) `roles.main` in the global config, (3) a best-effort
detection step, (4) the ultimate fallback `claude`. The detection step SHALL run **only when
`roles.main` is unset in both config layers**, and SHALL read the opt-in environment variable
`PTP_MAIN_AGENT` whose valid values are `claude` or `codex`. An explicit `roles.main` config value
SHALL always override detection. An absent, empty, or otherwise invalid `PTP_MAIN_AGENT` value SHALL
fall through to the ultimate fallback `claude`, and resolution SHALL NOT throw or stop.

#### Scenario: Explicit config overrides the env var

- **WHEN** `roles.main` is set to `claude` in config and `PTP_MAIN_AGENT` is `codex`
- **THEN** the resolved main agent is `claude` (the explicit config wins; detection does not run)

#### Scenario: Project config overrides global config

- **WHEN** `roles.main` is set to `codex` in the project config and `claude` in the global config
- **THEN** the resolved main agent is `codex` (the project layer wins; detection does not run)

#### Scenario: Env var fills an unset roles.main

- **WHEN** `roles.main` is unset in both config layers and `PTP_MAIN_AGENT` is `codex`
- **THEN** the resolved main agent is `codex`

#### Scenario: No config and no env var defaults to claude

- **WHEN** `roles.main` is unset in both config layers and `PTP_MAIN_AGENT` is absent or invalid
- **THEN** the resolved main agent is `claude`, preserving today's behavior

### Requirement: Detection is honest best-effort and uses no fabricated signal

The `ptp-agent-roles` skill and the README SHALL document that genuine CLI-driver auto-detection is
impossible in a Claude Code plugin — because every `/ptp:*` command is a Claude Code slash command,
the driving CLI is always Claude Code and there is no runtime signal that Codex is driving — and
that `PTP_MAIN_AGENT` is therefore a best-effort, opt-in default rather than driver detection, with
`/ptp:config` recommended for deterministic behavior. The resolver SHALL NOT treat the presence of
`codex` on PATH as a main-agent signal and SHALL NOT inspect process ancestry to infer a driver;
the only detection input SHALL be the opt-in environment variable.

#### Scenario: codex on PATH does not flip the main agent

- **WHEN** `roles.main` is unset, `PTP_MAIN_AGENT` is absent, and the `codex` CLI is installed on
  PATH
- **THEN** the resolved main agent is `claude` — codex being installed (the reviewer-present signal)
  does not make it the main agent

#### Scenario: Process ancestry does not flip the main agent

- **WHEN** `roles.main` is unset, `PTP_MAIN_AGENT` is absent, and the ptp command was launched from a
  parent process associated with `codex`
- **THEN** the resolved main agent is `claude` — resolution never inspects process ancestry to infer
  a driver

#### Scenario: Documentation states the limitation and the deterministic escape hatch

- **WHEN** a reader consults the `ptp-agent-roles` skill and, separately, the README
  `## Configuration` section
- **THEN** each of the skill and the README contains a plain statement that true CLI-driver detection
  is impossible here, that `PTP_MAIN_AGENT` is a best-effort opt-in default, and that setting
  `roles.main` via `/ptp:config` gives deterministic behavior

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

