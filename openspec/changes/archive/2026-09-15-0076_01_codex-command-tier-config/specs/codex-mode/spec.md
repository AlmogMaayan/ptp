## ADDED Requirements

### Requirement: codex.mechanical.* and codex.judgment.* resolution from layered config

The system SHALL resolve two per-command-tier Codex-invocation override groups through the same
canonical contract (the `ptp-codex-mode` skill) and the same layered configuration contract as
`codex.model` and `codex.reasoningEffort`. The **mechanical** tier serves the command family that
resolves `sonnet.medium` under `roles.main=claude`, and the **judgment** tier serves the family that
resolves `opus.high`; the mechanical-vs-judgment classification is the one `ptp-run-at-model`'s Claude
table already carries. Each tier SHALL carry two keys under the existing `codex` parent:

- `codex.mechanical.model` and `codex.judgment.model` SHALL each be a non-empty string; a
  missing/empty/non-string value SHALL resolve to **unset**.
- `codex.mechanical.reasoningEffort` and `codex.judgment.reasoningEffort` SHALL each be one of
  `minimal`, `low`, `medium`, or `high`; any other value SHALL resolve to **unset**.

Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither
its layer list nor its precedence. The four keys SHALL resolve **independently** — any one MAY be set
while the others are unset, and setting one SHALL never imply another. A layer whose file is missing,
whose key is absent, whose JSON is unparseable, or whose value is of the wrong type or out of set SHALL
leave the previously resolved value for that key unchanged, unset applying only when no layer supplies a
valid value — resolution SHALL NOT fail or stop the command over a configuration typo.

These four keys SHALL be **resolve-only in this change**: no ptp command, skill, workflow, or dispatch
SHALL consume or act on the resolved values, and the flat `codex.model` / `codex.reasoningEffort` pair
and every `codex exec` invocation SHALL behave identically to their behavior before this change. The
first consumer SHALL be `0076_02_run-at-model-codex-tier-consume`, and the resolution block SHALL name
it so no reader concludes that setting a tier key changes dispatch today.

#### Scenario: Each tier key resolves independently

- **WHEN** `codex.judgment.model` is set to `gpt-5.6-codex` and no layer sets any other tier key
- **THEN** the resolved `codex.judgment.model` is `gpt-5.6-codex` and
  `codex.judgment.reasoningEffort`, `codex.mechanical.model`, and `codex.mechanical.reasoningEffort`
  are each unset

#### Scenario: Project value overrides global for a tier key

- **WHEN** the global config sets `codex.mechanical.reasoningEffort` to `low` and the project config
  sets it to `medium`
- **THEN** the resolved `codex.mechanical.reasoningEffort` is `medium`

#### Scenario: Missing or malformed tier values resolve to unset

- **WHEN** no configuration layer supplies a valid value for a tier key — every layer is missing, has
  the key absent, has unparseable JSON, sets a tier `model` to an empty string, or sets a tier
  `reasoningEffort` to a value that is not one of `minimal`/`low`/`medium`/`high`
- **THEN** the affected key resolves to unset and the command proceeds without stopping

#### Scenario: An invalid layer does not clear an earlier valid tier value

- **WHEN** the global config validly sets `codex.judgment.reasoningEffort` to `high` and the project
  config sets it to an out-of-set value such as `xhigh`
- **THEN** the invalid project layer is ignored, the resolved value stays `high`, and nothing throws
  or STOPs

#### Scenario: Tier keys are resolved but consumed by nothing in this change

- **WHEN** any of the four tier keys is set to a valid value and any ptp command runs
- **THEN** every `codex exec` invocation, the flat `codex.model`/`codex.reasoningEffort` resolution,
  and every dispatch target are identical to their behavior before this change, because no consumer
  reads a tier key in this change
