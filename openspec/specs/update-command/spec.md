# update-command Specification

## Purpose
TBD - created by archiving change 0008_02_update-command. Update Purpose after archive.
## Requirements
### Requirement: Plugin update command

The system SHALL provide a `/ptp:update` command that updates the installed ptp plugin to the
latest version. The command SHALL be a thin entry point that delegates installed-vs-latest version
resolution to the shared `ptp-version` skill, then runs `claude plugin update ptp@ptp` to update
the installed plugin. The command SHALL NOT re-derive version resolution and SHALL NOT use
`claude plugin list --json --available`.

#### Scenario: Command delegates resolution to the shared skill then updates

- **WHEN** the user runs `/ptp:update` and an update is available
- **THEN** the command invokes the `ptp-version` skill via the Skill tool to resolve and report the
  installed-vs-latest verdict, then runs `claude plugin update ptp@ptp` to update the installed
  plugin to the latest version

#### Scenario: Already up to date short-circuits the mutation

- **WHEN** the `ptp-version` skill reports the installed version is already the latest
- **THEN** the command reports a no-op (already on the latest version) and does NOT run
  `claude plugin update ptp@ptp`

#### Scenario: Partial resolution still attempts the update

- **WHEN** the `ptp-version` skill cannot determine the latest version (a partial verdict)
- **THEN** the command still runs `claude plugin update ptp@ptp`, reports what could not be
  resolved, and does NOT claim a false up-to-date result

### Requirement: Always surface the restart caveat

The `/ptp:update` command SHALL always inform the user that a Claude Code restart is required to
apply the update. The caveat SHALL be printed on every terminal path on which the `claude` CLI was
reachable — when an update is applied, when the plugin is already up to date, when resolution is
partial, and when the update command fails — and SHALL NOT be omitted on the up-to-date path. The
sole exception is the `claude`-CLI-not-found path: when the CLI is absent no update can occur, so
the command instead reports that the CLI was not found and that no update was applied (the restart
caveat is moot, as there is nothing to apply).

#### Scenario: Restart caveat printed after a successful update

- **WHEN** `/ptp:update` runs `claude plugin update ptp@ptp` and it succeeds
- **THEN** the command prints that a Claude Code restart is required to apply the update

#### Scenario: Restart caveat printed even when already up to date

- **WHEN** `/ptp:update` reports the plugin is already up to date and short-circuits the mutation
- **THEN** the command still prints that a Claude Code restart is required to apply the update

#### Scenario: Update failure is reported without a false success

- **WHEN** `claude plugin update ptp@ptp` exits non-zero
- **THEN** the command reports the failure and does NOT claim the update succeeded, and still prints
  the restart caveat

#### Scenario: Claude CLI not found reports a no-op instead of the caveat

- **WHEN** the `claude` CLI is not found, so no update can be attempted
- **THEN** the command reports that the CLI was not found and that no update was applied, does NOT
  claim success, and does NOT print the restart caveat (it is moot — nothing was updated to apply)

### Requirement: Read-only with respect to git and the repository

The `/ptp:update` command SHALL mutate only the installed plugin cache via the CLI. It SHALL NOT
write any repository file, SHALL NOT perform any git operation, SHALL NOT run `ptp-branch-guard`,
and SHALL NOT take a change selector.

#### Scenario: Command writes no repository file and runs no git operation

- **WHEN** `/ptp:update` runs on any branch (including `master`)
- **THEN** the command performs only the `claude plugin update ptp@ptp` CLI mutation, writes no
  repository file, performs no git operation, and does not invoke `ptp-branch-guard`

#### Scenario: Command takes no change selector

- **WHEN** the user runs `/ptp:update`
- **THEN** the command requires no change-id or selector argument and operates only on the
  `ptp@ptp` plugin

