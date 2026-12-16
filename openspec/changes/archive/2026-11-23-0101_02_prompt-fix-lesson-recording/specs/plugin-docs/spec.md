## ADDED Requirements

### Requirement: README documents prompt-fix lesson recording

The `/ptp:prompt-fix` command row and quick-reference line in `README.md` SHALL say it writes no file unless `learning-mode` is not `off`, and then records the correction as a lesson.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this change is applied, with one changelog row for it, tagged `0101_02`, directly above the previous top row.

#### Scenario: The command row describes recording

- **WHEN** the README command table and quick reference are read
- **THEN** the `/ptp:prompt-fix` row names `learning-mode` and the lesson, and neither says it always writes no file

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, and its `0101_02` row heads the changelog
