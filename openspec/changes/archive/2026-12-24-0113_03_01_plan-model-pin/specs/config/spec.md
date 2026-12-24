## ADDED Requirements

### Requirement: The parameter registry carries the plan model entry

The `ptp-config` registry SHALL carry `models.plan` at `["models","plan"]` as entry 36, directly after `learning-mode`.  Its label SHALL be "Claude model for planning runs" and its kind `string`.

It SHALL follow the grammar and parent-shape rules of every `models.*` entry.  It SHALL NOT be a command family and SHALL have no `codex.*` twin.  The editor SHALL cite `family-default-target.md` as the rule that reads it.

#### Scenario: A valid plan model is written

- **WHEN** the user selects `models.plan` and enters `sonnet.high`
- **THEN** the target file holds `"models": { "plan": "sonnet.high" }` and sibling members are preserved

#### Scenario: An invalid plan model is refused

- **WHEN** the user enters `opus` for `models.plan`
- **THEN** the editor rejects it, re-prompts, and writes nothing

### Requirement: The editor shows the built-in default of models.plan

The registry default of `models.plan` SHALL be `opus.high`, the built-in plan target.

#### Scenario: An unset plan model shows the default

- **WHEN** the target file has no `models.plan`
- **THEN** the current value displays as `unset (default: "opus.high")`

## MODIFIED Requirements

### Requirement: The top-level learning-mode configuration key

The `ptp-config` registry SHALL carry `learning-mode` as entry 35, directly after `epic-id-generator`.  It SHALL be a **top-level** key at JSON path `["learning-mode"]`, label "Learning mode", kind `enum`, with values in the menu order `off`, `learn-only`, `learn-and-suggest`, `learn-and-use`, and default `off`.  The parameter-menu prose SHALL state that the registry holds thirty-six entries, and the step-2 menu SHALL list it as line 35.

It SHALL have no parent object.  The editor SHALL add no parent-shape STOP rule and no parent-creation clause for it, and the step-5 list of top-level keys SHALL name it.

The editor SHALL write only one of the four values, verbatim and lowercase, from the enum menu and never from free-form input.  The error table SHALL record that a selection outside the four values is not offered, and the hard rules SHALL forbid writing an out-of-enum value for `learning-mode`.

Its value subsection SHALL state that `ptp-learn` reads the key, that `off` is the default and learning is opt-in, and that every value except `off` records lessons.  It SHALL recommend the User target, the global layer, for learning across all repos, and SHALL state that a repo can opt out by setting `off` at its own layer.

Validity and resolution SHALL stay with `ptp-learn` under the layered contract owned by `ptp-workspace`.  The editor SHALL own only the value's selection and writing.

#### Scenario: Writing learn-only

- **WHEN** the user selects "Learning mode" and chooses `learn-only`
- **THEN** `"learn-only"` is written as a JSON string at `["learning-mode"]` on the config root, and every other key is preserved

#### Scenario: Only the four enum values are offered, off first

- **WHEN** the user reaches `learning-mode` value selection
- **THEN** the only selectable values are `off`, `learn-only`, `learn-and-suggest` and `learn-and-use`, in that order, each with a one-line description, and `off` is marked as the default

#### Scenario: An unset key shows the off default

- **WHEN** the selected target file does not define `learning-mode`
- **THEN** the current-value display reads `Current value: unset (default: "off")`

#### Scenario: The opt-in scope is stated at selection

- **WHEN** the user reaches `learning-mode` value selection
- **THEN** the editor states that `ptp-learn` reads the key, recommends the User target for learning across all repos, and says a repo can opt out by setting `off` at its own layer
