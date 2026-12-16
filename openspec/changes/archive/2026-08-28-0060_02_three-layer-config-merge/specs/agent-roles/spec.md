## MODIFIED Requirements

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
