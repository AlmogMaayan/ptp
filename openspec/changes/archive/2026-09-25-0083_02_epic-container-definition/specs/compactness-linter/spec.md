## ADDED Requirements

### Requirement: The linter skips an epic container

The linter SHALL treat a change directory whose base name is an epic container id (story path exactly `00`, per `ptp-change-selector`) as skipped.  This SHALL hold for both `--change` and `--path`, and SHALL take precedence over `--assume-contract=ptp-compact`.

For a skipped container the linter SHALL emit no findings, SHALL report the contract as `container` with `skipped` set to true, and SHALL exit `0`.  The text form SHALL print one line saying the change is an epic container and was skipped.  No finding code SHALL be added.

#### Scenario: A container is skipped even when the contract is assumed

- **WHEN** the linter runs with `--change 0001_00_demo --assume-contract=ptp-compact --format=json`
- **THEN** it prints `contract` `container`, `skipped` true and an empty findings array, and exits `0`

#### Scenario: A container given by path is skipped

- **WHEN** the linter runs with `--path openspec/changes/0001_00_demo --format=json`
- **THEN** it reports the change as a skipped container and exits `0`

#### Scenario: A story folder is still linted

- **WHEN** the linter runs with `--change 0001_01_demo --assume-contract=ptp-compact --format=json`
- **THEN** it reports `contract` `ptp-compact` with `skipped` false
