# change-selector Specification

## ADDED Requirements

### Requirement: The telemetry report is a set-capable selector consumer

The system SHALL record `/ptp:telemetry report` as a set-capable consumer of the change selector,
resolving its argument through the existing resolution algorithm and inheriting `epic:all`,
`epic:XXXX`, `epic:XXXX story:NN`, bare-id, and empty-argument handling without any per-command
addition to the grammar.

`skills/ptp-change-selector/SKILL.md` SHALL list it among the set-capable consumers so that future
grammar additions reach it automatically, exactly as they reach the existing consumers.

The report SHALL follow the existing resolution-output rule and use the resolved id wherever an
identifier or path segment is required, never the raw selector string. Under `epic:all` it SHALL treat
each resolved epic as a separate reporting scope rather than merging them.

#### Scenario: The report inherits the full grammar with no additions

- **WHEN** the selector grammar is compared before and after this change
- **THEN** it is unchanged, and `/ptp:telemetry report` accepts every form it already defines

#### Scenario: The report appears in the consumer list

- **WHEN** the set-capable consumer list in `skills/ptp-change-selector/SKILL.md` is read
- **THEN** `/ptp:telemetry report` appears in it

#### Scenario: The resolved id is used, not the raw selector

- **WHEN** the report is invoked with `epic:0032 story:01`
- **THEN** the resolved change id is used for lookup and any path segment, and the raw selector string
  is never used as one
