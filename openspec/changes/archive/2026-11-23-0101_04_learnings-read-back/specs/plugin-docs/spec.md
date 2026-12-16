## ADDED Requirements

### Requirement: README documents learnings read-back and its release bump

`README.md` SHALL say that under `learn-and-suggest` and `learn-and-use` the prompt and brainstorm runs read stored insights back: suggest shows an insight beside the run's own default, use adopts and names it, and a project insight beats a user insight.  It SHALL say that `off` and `learn-only` read nothing back.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this slice is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0101_04`.  Existing rows SHALL NOT change.

#### Scenario: Read-back is documented

- **WHEN** the README is read
- **THEN** it names both read-back modes, the suggest and use behavior, and that `off` and `learn-only` read nothing back

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, and one row for it heads the changelog, tagged `0101_04`
