## MODIFIED Requirements

### Requirement: The parameter registry carries per-family model entries

The `/ptp:config` parameter registry SHALL carry ten `string`-kind parameters, one Claude entry and
one Codex entry for each of the families `analyze`, `prompt`, `brainstorm`, `plan-review` and
`apply-review`:

- `models.<family>` at `["models","<family>"]`, default `opus.high`, shown as `scored per task` for `prompt` and `brainstorm`.
- `codex.<family>` at `["codex","<family>"]`, default `gpt-6-astra--high`.

Each entry SHALL appear in the parameter menu by its label and
SHALL be settable in the User, Project and Workspace targets under the existing target rules.

The editor SHALL trim the input and validate it by reference, never by a copied or altered rule:

- A `models.<family>` value SHALL satisfy the `model:` token grammar and validation owned by
  `skills/ptp-run-at-model/SKILL.md`, applied to the bare value with no prefix.
- A `codex.<family>` value SHALL satisfy the grammar and validation owned by
  `skills/ptp-run-at-model/references/codex-model-token.md`, applied to the bare value with no prefix.

An invalid value SHALL be rejected and re-prompted, and never written.  A valid value SHALL be written
as a JSON string.

The `models` parent SHALL follow the existing parent rules.  When `models` is present but is not a
JSON object, the command SHALL STOP without overwriting.  When absent, it SHALL be created as an
empty object on write.  A `codex.<family>` entry SHALL fall under the existing `codex` parent rule.
Writing one SHALL preserve every sibling `codex` member.

The skill SHALL define each family's commands:

- `analyze`: `/ptp:analyze`.
- `prompt`: `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`, `/ptp:prompt-full`, `/ptp:prompt-fix-full`, `/ptp:prompt-write`, `/ptp:prompt-write-to-backlog`, `/ptp:learn`.
- `brainstorm`: `/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:brainstorm-full`,
  `/ptp:review-brainstorm`, `/ptp:review-brainstorm-full`.
- `plan-review`: `/ptp:review-plan`, `/ptp:review-plan-loop`, `/ptp:review-plan-full`.
- `apply-review`: `/ptp:review`, `/ptp:review-loop`, `/ptp:review-full`, and the review step inside
  `/ptp:full-apply`.

At selection, the editor SHALL state that a `models.<family>` entry is read by that family's commands, per `skills/ptp-run-at-model/references/family-default-target.md`.

#### Scenario: A valid Claude family entry is written

- **WHEN** the user selects `models.analyze` and enters ` sonnet.medium `
- **THEN** the string `"sonnet.medium"` is written at `["models","analyze"]` and every other key is preserved

#### Scenario: An invalid Claude family entry is rejected

- **WHEN** the user enters `opus`, `gpt.high`, `opus.max` or `model:opus.high` for a `models.*` entry
- **THEN** the value is rejected and re-prompted, and nothing is written

#### Scenario: A valid Codex family entry coexists with the tier objects

- **WHEN** the target file holds `{"codex":{"judgment":{"model":"x"}}}` and the user sets
  `codex.plan-review` to `gpt-6-astra--medium`
- **THEN** `"gpt-6-astra--medium"` is written at `["codex","plan-review"]`, and `codex.judgment` is unchanged

#### Scenario: An invalid Codex family entry is rejected

- **WHEN** the user enters `gpt-6-astra`, `--high`, `gpt-6-astra--max` or `gpt-6-astra.high` for a `codex.<family>` entry
- **THEN** the value is rejected and re-prompted, and nothing is written

#### Scenario: A non-object models parent stops the command

- **WHEN** the target file contains `{"models":"opus.high"}` and a `models.*` entry is selected
- **THEN** the command STOPs and reports, and the file is left unchanged

#### Scenario: An unset family entry shows its built-in default

- **WHEN** `codex.brainstorm` is absent from the selected target
- **THEN** the current value displays as `unset (default: "gpt-6-astra--high")`

#### Scenario: An unset prompt entry shows that the target is scored

- **WHEN** `models.prompt` is absent from the selected target
- **THEN** the current value displays as `unset (default: "scored per task")`, and that text is never written

#### Scenario: An unset brainstorm entry shows that the target is scored

- **WHEN** `models.brainstorm` is absent from the selected target
- **THEN** the current value displays as `unset (default: "scored per task")`, and that text is never written
