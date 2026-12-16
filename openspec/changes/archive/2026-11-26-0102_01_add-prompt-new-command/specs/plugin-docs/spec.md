## ADDED Requirements

### Requirement: README documents `/ptp:prompt-new` and its release bump

`README.md` SHALL list `/ptp:prompt-new` in the Prompt command table, directly after `/ptp:prompt-fix`, and in the quick-reference card.  The table row SHALL say that it discards the understanding held from earlier prompt turns, restates the new text as a first request, and writes no file.

The `model:` and `codex-model:` rows of the per-invocation switches table, and the learnings read-back paragraph, SHALL name `/ptp:prompt-new`.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this change is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0102_01`.  Existing rows SHALL NOT change.

#### Scenario: The command is documented

- **WHEN** the README is read
- **THEN** `/ptp:prompt-new` appears in the Prompt table after `/ptp:prompt-fix`, in the quick-reference card, in both switch rows and in the read-back paragraph

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, one row for it heads the changelog tagged `0102_01`, and the row below it is unchanged
