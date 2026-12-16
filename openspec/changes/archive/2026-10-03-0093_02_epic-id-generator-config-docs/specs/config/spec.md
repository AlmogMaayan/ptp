## ADDED Requirements

### Requirement: The top-level epic-id-generator configuration key

The `ptp-config` registry SHALL carry `epic-id-generator` as entry 33, a **top-level** key at JSON path `["epic-id-generator"]`, label "Epic id generator", kind `enum`, values `self` and `github`, default `self`.  It SHALL be a sibling of `tdd-plugin` with no parent object, so the editor SHALL add no parent-shape STOP rule and no parent-creation clause for it.

The editor SHALL write only `self` or `github`, verbatim and lowercase, from the enum menu and never from free-form input.  Its value subsection SHALL state that the epic allocator reads the key: `self` allocates from the local scan, and `github` claims the number on the git remote.

Validity SHALL be owned by `ptp-change-selector` §4, and `ptp-workspace`'s *This contract owns no key's validity rule* list SHALL name that owner.  Resolution SHALL follow the layered contract owned by `ptp-workspace`: a missing or invalid value is skipped for that layer only, `self` applies when no layer is valid, and nothing STOPs.

#### Scenario: Writing github

- **WHEN** the user selects "Epic id generator" and chooses `github`
- **THEN** `"github"` is written as a JSON string at `["epic-id-generator"]` on the config root, and every other key is preserved

#### Scenario: Only the two enum values are offered

- **WHEN** the user reaches `epic-id-generator` value selection
- **THEN** the only selectable values are `self` and `github`, each with a one-line description

## MODIFIED Requirements

### Requirement: The parameter registry carries the brainstorm.scout gate entry

The `ptp-config` registry SHALL carry `brainstorm.scout` at `["brainstorm","scout"]`, kind `enum`,
values `off` and `on`, default `off`, directly before `epic-id-generator`. A `brainstorm` parent that exists but is not
a JSON object SHALL STOP the write with the file unchanged; an absent parent SHALL be created on
write. Only `off` or `on` SHALL ever be written, and the editor SHALL state that the scout gate in
`ptp-run-at-model` reads the key.

#### Scenario: The gate is turned on

- **WHEN** the user selects `brainstorm.scout` and chooses `on`
- **THEN** the target file holds `"brainstorm": { "scout": "on" }` and every other member is preserved

#### Scenario: A non-object parent stops the write

- **WHEN** the target file holds `{"brainstorm":"on"}` and the user selects `brainstorm.scout`
- **THEN** the editor STOPs, reports the shape, and leaves the file unchanged
