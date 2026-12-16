## ADDED Requirements

### Requirement: README documents ptp-learn and its release

`README.md`'s Skills list SHALL name `ptp-learn`.  Its dogfooding-suite sentence SHALL name the learnings resolver self-test.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this change is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0101_01`.  Existing rows SHALL NOT change.

#### Scenario: The skill list names ptp-learn

- **WHEN** the README Skills section is read
- **THEN** it names `ptp-learn`, and the suite sentence names the learnings resolver self-test

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, and one row for it, tagged `0101_01`, heads the changelog
