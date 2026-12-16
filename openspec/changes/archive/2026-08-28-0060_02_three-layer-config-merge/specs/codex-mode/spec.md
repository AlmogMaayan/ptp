## MODIFIED Requirements

### Requirement: codex.mode resolution from layered config

The system SHALL provide a single canonical contract (the `ptp-codex-mode` skill) for resolving
`codex.mode`. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`,
restating neither its layer list nor its precedence. The resolved value SHALL be one of `auto`, `required`, or `off`. A layer whose file is missing,
whose key is absent, whose JSON is unparseable, or whose value is out of enum SHALL leave the
previously resolved value unchanged, the default `auto` applying only when no layer supplies a valid
value — resolution SHALL NOT fail or stop the command over a configuration typo.

#### Scenario: Project value overrides global

- **WHEN** the global config sets `codex.mode` to `off` and the project config sets it to `required`
- **THEN** the resolved mode is `required`

#### Scenario: Missing or malformed config defaults to auto

- **WHEN** no configuration layer supplies a valid `codex.mode` — every layer is missing, has the
  key absent, has unparseable JSON, or has a value that is not one of `auto`/`required`/`off`
- **THEN** the resolved mode is `auto` and the command proceeds without stopping

### Requirement: codex.model and codex.reasoningEffort resolution from layered config

The system SHALL resolve two optional Codex-invocation overrides, `codex.model` and
`codex.reasoningEffort`, through the same canonical contract (the `ptp-codex-mode` skill) and the same
layered contract as `codex.mode`. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`,
restating neither its layer list nor its precedence. `codex.model` SHALL be a non-empty string; a
missing/empty/non-string value SHALL resolve to **unset**. `codex.reasoningEffort` SHALL be one of
`minimal`, `low`, `medium`, or `high`; any other value SHALL resolve to **unset**. The two keys SHALL
resolve **independently** — one MAY be set while the other is unset. A layer whose file is missing,
whose key is absent, whose JSON is unparseable, or whose value is of the wrong type or out of set
SHALL leave the previously resolved value for that key unchanged, unset applying only when no layer
supplies a valid value — resolution SHALL NOT fail or stop the command over a configuration typo. When a key is unset, no corresponding flag SHALL be
appended to the Codex invocation.

#### Scenario: Project value overrides global for each key

- **WHEN** the global config sets `codex.model` to `gpt-5.5` and the project config sets it to
  `gpt-5.6`
- **THEN** the resolved model is `gpt-5.6`

#### Scenario: Each key resolves independently

- **WHEN** `codex.model` is set to `gpt-5.6` and `codex.reasoningEffort` is not set in any layer
- **THEN** the resolved model is `gpt-5.6` and the resolved reasoning effort is unset

#### Scenario: Missing or malformed values resolve to unset

- **WHEN** no configuration layer supplies a valid value for a key — every layer is missing, has the
  key absent, has unparseable JSON, sets `codex.model` to an empty string, or sets
  `codex.reasoningEffort` to a value that is not one of `minimal`/`low`/`medium`/`high`
- **THEN** the affected key resolves to unset, no corresponding flag is appended, and the command
  proceeds without stopping
