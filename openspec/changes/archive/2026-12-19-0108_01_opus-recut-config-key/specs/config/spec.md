## ADDED Requirements

### Requirement: plan.recutOpusSlices configuration key

The `ptp-config` registry SHALL carry `plan.recutOpusSlices` as entry 7, directly after `review.autoRecutOnBudgetExceeded`.  It SHALL have label "Re-cut opus-rated slices when planning", JSON path `["plan", "recutOpusSlices"]`, kind `boolean`, and default `false`.  The step-2 menu SHALL list it as line 7, and every later line SHALL move down by one.

The editor SHALL offer only `on (true)` and `off (false)`, and SHALL write only the JSON boolean `true` or `false`, never a string.  At selection it SHALL state that the key gates only the opus re-cut pass of `/ptp:full` and `/ptp:full-plan`, that `off` is the default, and that the `NEEDS SPLIT` and budget re-cuts do not read it.

The editor SHALL STOP without overwriting when the `plan` parent is present but is not a JSON object.  An absent `plan` parent SHALL be created as `{}` on write.  The error table SHALL carry both rows and a row saying a selection outside the two options is not offered.  The hard rules SHALL forbid writing a non-boolean value for the key.

#### Scenario: Writing true for the opus re-cut key

- **WHEN** the user selects "Re-cut opus-rated slices when planning" and chooses `on (true)`
- **THEN** the JSON boolean `true` is written at `["plan", "recutOpusSlices"]`, and every other key is preserved

#### Scenario: A malformed plan parent refuses the write

- **WHEN** the target file holds `"plan": "x"` or `"plan": null`
- **THEN** the command STOPs, reports the malformed parent, and does not overwrite the file

## MODIFIED Requirements

### Requirement: The top-level epic-id-generator configuration key

The `ptp-config` registry SHALL carry `epic-id-generator` as entry 34, a **top-level** key at JSON path `["epic-id-generator"]`, label "Epic id generator", kind `enum`, values `self` and `github`, default `self`.  It SHALL be a sibling of `tdd-plugin` with no parent object, so the editor SHALL add no parent-shape STOP rule and no parent-creation clause for it.

The editor SHALL write only `self` or `github`, verbatim and lowercase, from the enum menu and never from free-form input.  Its value subsection SHALL state that the epic allocator reads the key: `self` allocates from the local scan, and `github` claims the number on the git remote.

Validity SHALL be owned by `ptp-change-selector` §4, and `ptp-workspace`'s *This contract owns no key's validity rule* list SHALL name that owner.  Resolution SHALL follow the layered contract owned by `ptp-workspace`: a missing or invalid value is skipped for that layer only, `self` applies when no layer is valid, and nothing STOPs.

#### Scenario: Writing github

- **WHEN** the user selects "Epic id generator" and chooses `github`
- **THEN** `"github"` is written as a JSON string at `["epic-id-generator"]` on the config root, and every other key is preserved

#### Scenario: Only the two enum values are offered

- **WHEN** the user reaches `epic-id-generator` value selection
- **THEN** the only selectable values are `self` and `github`, each with a one-line description

### Requirement: The top-level learning-mode configuration key

The `ptp-config` registry SHALL carry `learning-mode` as entry 35, directly after `epic-id-generator`.  It SHALL be a **top-level** key at JSON path `["learning-mode"]`, label "Learning mode", kind `enum`, with values in the menu order `off`, `learn-only`, `learn-and-suggest`, `learn-and-use`, and default `off`.  The parameter-menu prose SHALL state that the registry holds thirty-five entries, and the step-2 menu SHALL list it as line 35.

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
