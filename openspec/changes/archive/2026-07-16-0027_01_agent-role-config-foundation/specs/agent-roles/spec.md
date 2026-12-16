# agent-roles — spec delta (0027_01)

## ADDED Requirements

### Requirement: roles.main resolution from layered config

The system SHALL provide a single canonical contract (the `ptp-agent-roles` skill) for
resolving which agent is the **main** planning/implementation agent. Resolution SHALL read the
global config (`~/.claude/ptp/config.json`) then the project config
(`<repo>/.claude/ptp/config.json`), with the project value overriding the global value
key-by-key. The resolved value of `roles.main` SHALL be one of `claude` or `codex`. Each layer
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

- **WHEN** neither config file supplies a valid `roles.main` — every layer is missing, has the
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
