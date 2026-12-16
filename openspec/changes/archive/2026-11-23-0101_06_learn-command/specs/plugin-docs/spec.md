## ADDED Requirements

### Requirement: README documents `/ptp:learn` and its release bump

`README.md` SHALL list `/ptp:learn` in the Prompt command table and in the quick-reference card.  The table row SHALL say that it records one lesson from a pasted model message and the user's answer, and that it writes nothing while `learning-mode` is `off`.

The `model:` and `codex-model:` rows of the per-invocation switches table SHALL name `/ptp:learn`.  The Skills list SHALL name `ptp-learn`.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this change is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0101_06`.  Existing rows SHALL NOT change.

#### Scenario: The command is documented

- **WHEN** the README is read
- **THEN** `/ptp:learn` appears in the Prompt table, the quick-reference card and both switch rows, and `ptp-learn` appears in the Skills list

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, one row for it heads the changelog tagged `0101_06`, and the row below it is unchanged
