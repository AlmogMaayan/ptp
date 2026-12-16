## ADDED Requirements

### Requirement: README documents `/ptp:backlog-continue-and-deploy` and the 0.31.0 bump

`README.md` SHALL list `/ptp:backlog-continue-and-deploy` in the Epic backlog command table, in the quick-reference card, and its skill in the Skills list.  The table row SHALL say the command runs the `/ptp:backlog-continue` flow unchanged and deploys once when every prefix settled.  It SHALL keep `/ptp:backlog-continue`'s flow as the only one that writes `done`.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move from `0.30.0` to `0.31.0`.  The changelog SHALL gain one `0.31.0` row directly above `0.30.0`, tagged `0098_01`.  Existing rows SHALL NOT change.

#### Scenario: The command is documented

- **WHEN** the README is read
- **THEN** `/ptp:backlog-continue-and-deploy` appears in the Epic backlog table and the quick-reference card, and `ptp-backlog-continue-and-deploy` appears in the Skills list

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare `0.31.0`, one `0.31.0` row heads the changelog, and the `0.30.0` row is unchanged
