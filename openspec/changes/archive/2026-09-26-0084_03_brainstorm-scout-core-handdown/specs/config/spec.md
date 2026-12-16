## ADDED Requirements

### Requirement: The parameter registry carries the brainstorm scout model entry

The `ptp-config` registry SHALL carry `models.brainstorm-scout` at `["models","brainstorm-scout"]`,
kind `string`, default `sonnet.medium`, validated by the `model:` token grammar like every `models.*`
entry and covered by the `models` parent-shape STOP. It SHALL NOT be a command family and SHALL have
no `codex.*` twin; the editor SHALL state that the scout pre-step in `ptp-run-at-model` reads it.

#### Scenario: A valid scout model is written

- **WHEN** the user selects `models.brainstorm-scout` and enters `haiku.low`
- **THEN** the target file holds `"models": { "brainstorm-scout": "haiku.low" }` and sibling members are preserved

#### Scenario: An invalid scout model is refused

- **WHEN** the user enters `sonnet` for `models.brainstorm-scout`
- **THEN** the editor rejects it, re-prompts, and writes nothing
