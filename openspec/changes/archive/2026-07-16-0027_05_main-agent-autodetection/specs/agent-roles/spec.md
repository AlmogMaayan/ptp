# agent-roles — spec delta (0027_05)

## ADDED Requirements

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
