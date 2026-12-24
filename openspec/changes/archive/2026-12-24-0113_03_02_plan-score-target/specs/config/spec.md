## MODIFIED Requirements

### Requirement: The editor shows the built-in default of models.plan

The registry default of `models.plan` SHALL be the display text `scored per task`, because the built-in plan target is a score.  The README key table SHALL show the same text.  It SHALL never be written to a config file.

#### Scenario: An unset plan model shows the default

- **WHEN** the target file has no `models.plan`
- **THEN** the current value displays as `unset (default: "scored per task")`
