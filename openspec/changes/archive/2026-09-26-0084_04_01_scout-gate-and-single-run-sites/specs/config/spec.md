## ADDED Requirements

### Requirement: The parameter registry carries the brainstorm.scout gate entry

The `ptp-config` registry SHALL carry `brainstorm.scout` at `["brainstorm","scout"]`, kind `enum`,
values `off` and `on`, default `off`, as its last entry. A `brainstorm` parent that exists but is not
a JSON object SHALL STOP the write with the file unchanged; an absent parent SHALL be created on
write. Only `off` or `on` SHALL ever be written, and the editor SHALL state that the scout gate in
`ptp-run-at-model` reads the key.

#### Scenario: The gate is turned on

- **WHEN** the user selects `brainstorm.scout` and chooses `on`
- **THEN** the target file holds `"brainstorm": { "scout": "on" }` and every other member is preserved

#### Scenario: A non-object parent stops the write

- **WHEN** the target file holds `{"brainstorm":"on"}` and the user selects `brainstorm.scout`
- **THEN** the editor STOPs, reports the shape, and leaves the file unchanged
