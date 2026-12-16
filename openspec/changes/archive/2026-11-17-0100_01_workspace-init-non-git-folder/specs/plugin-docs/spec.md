## ADDED Requirements

### Requirement: README documents the workspace-init git step and the 0.32.0 bump

The `/ptp:workspace-init` row in `README.md` SHALL say that outside a git repository the command runs `git init` first, with no commit, remote or branch.  It SHALL say a first commit must come before any write-capable ptp command.  It SHALL no longer say the command refuses when no git root is found.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move from `0.31.0` to `0.32.0`.  The changelog SHALL gain one `0.32.0` row directly above `0.31.0`, tagged `0100_01`.  Existing rows SHALL NOT change.

#### Scenario: The command row describes the git step

- **WHEN** the README command table is read
- **THEN** the `/ptp:workspace-init` row names `git init` and the first commit, and does not say the command refuses when no git root is found

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare `0.32.0`, one `0.32.0` row heads the changelog, and the `0.31.0` row is unchanged
