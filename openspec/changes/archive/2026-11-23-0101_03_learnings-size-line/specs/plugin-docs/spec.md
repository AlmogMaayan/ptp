## ADDED Requirements

### Requirement: README documents the learnings size line and the 0101_03 bump

The `## Commands` section of `README.md` SHALL say that, only when `learning-mode` is not `off`, every command the user invokes ends its report with the learnings size line, and SHALL show the example `learnings — project: 12 issues, 340 lines · user: 30 issues, 810 lines`.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this slice is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0101_03`.  Existing rows SHALL NOT change.

#### Scenario: The README explains the size line

- **WHEN** the README `## Commands` section is read
- **THEN** it shows the size-line example and says the line is printed only when learning is on

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, and one row for it heads the changelog
