# version-command Specification

## Purpose
TBD - created by archiving change 0008_01_version-command-and-shared-skill. Update Purpose after archive.
## Requirements
### Requirement: Read-only version viewer command

The system SHALL provide a read-only `/ptp:version` command that reports the installed ptp plugin
version, the latest available version, and an up-to-date / update-available verdict. The command
SHALL be a thin entry point that delegates its resolution and comparison methodology to a shared
`ptp-version` skill. The command SHALL be read-only: it SHALL NOT run `ptp-branch-guard`, SHALL NOT
perform any git operation, SHALL NOT take a change selector, and SHALL NOT write any repository file.

#### Scenario: Command delegates to the shared skill and stops

- **WHEN** the user runs `/ptp:version`
- **THEN** the command invokes the `ptp-version` skill via the Skill tool to resolve installed and
  latest versions and report the verdict, then stops without writing any file

#### Scenario: Command is exempt from the branch guard

- **WHEN** `/ptp:version` runs on any branch (including `master`)
- **THEN** the command does not invoke `ptp-branch-guard`, does not switch or create a branch, and
  performs no git operation

### Requirement: Shared ptp-version resolution skill

The system SHALL provide a shared `ptp-version` skill that owns ptp plugin version resolution and
comparison as the single source of truth reused by version-reporting commands. The skill SHALL
resolve the installed version, resolve the latest available version with a fallback, and compare the
two into a verdict.

#### Scenario: Installed version resolved from the plugin list

- **WHEN** the skill resolves the installed version
- **THEN** it runs `claude plugin list --json`, parses the JSON array, selects the entry whose `id`
  is `ptp@ptp`, and reads that entry's `.version` field as the installed version

#### Scenario: --available flag is never used

- **WHEN** the skill resolves any version
- **THEN** it does NOT use `claude plugin list --json --available`, because that flag returns an
  empty array for already-installed plugins and cannot report the latest version

#### Scenario: Latest version resolved from the refreshed local marketplace

- **WHEN** the skill resolves the latest version and `claude plugin marketplace update ptp` succeeds
- **THEN** it reads `~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json` and takes
  `.plugins[0].version` as the latest version

#### Scenario: Stale local cache is not trusted when the refresh fails

- **WHEN** `claude plugin marketplace update ptp` fails (nonzero exit or offline) even though a
  local marketplace cache file still exists
- **THEN** the skill does NOT read that potentially stale local cache for the verdict and instead
  falls through to the GitHub raw fallback

#### Scenario: Latest version falls back to the GitHub raw manifest

- **WHEN** the marketplace refresh failed, or the local marketplace file is missing, unreadable, or
  unparseable
- **THEN** the skill fetches
  `https://raw.githubusercontent.com/AlmogMaayan/ptp/master/.claude-plugin/marketplace.json` and
  reads `.plugins[0].version` from it as the latest version

#### Scenario: Up-to-date verdict when versions match

- **WHEN** the installed and latest versions are both known and equal
- **THEN** the skill reports that ptp is up to date, citing the version

#### Scenario: Update-available verdict when latest is newer

- **WHEN** the installed and latest versions are both known and the latest is newer
- **THEN** the skill reports that an update is available, citing both the installed and the latest
  versions

#### Scenario: Installed-ahead verdict when installed is newer than latest

- **WHEN** the installed and latest versions are both known and the installed version is newer than
  the latest available version
- **THEN** the skill reports that the installed version is ahead of the latest available version,
  citing both versions, and does NOT report update-available

#### Scenario: Comparison is semver-aware with a string fallback

- **WHEN** the installed and latest versions are both known and differ
- **THEN** the skill compares them as `MAJOR.MINOR.PATCH` numerically (so `0.1.17` is newer than
  `0.1.9`, which a naive string compare would get wrong), reporting update-available only when
  latest is strictly newer and installed-ahead when installed is strictly newer; and **IF** either
  version is unparseable as semver, the skill falls back to string inequality, treats the
  difference as update-available, and states the comparison was string-based

### Requirement: Graceful degradation on resolution failure

The `ptp-version` skill SHALL degrade gracefully on resolution failure: it SHALL NOT crash and SHALL
NOT emit a false verdict when a version cannot be resolved. Each failure mode SHALL yield a clear
partial report naming what could not be resolved.

#### Scenario: Missing claude CLI reports installed unknown

- **WHEN** the `claude` CLI is not available
- **THEN** the skill reports the installed version as unknown and states the CLI was not found,
  without crashing

#### Scenario: Malformed JSON reports that source unknown

- **WHEN** `claude plugin list --json` output or a marketplace JSON file does not parse as valid JSON
- **THEN** the skill reports that source's version as unknown and notes the parse failure

#### Scenario: Network failure on fallback yields no false verdict

- **WHEN** the local marketplace file is unavailable and the GitHub raw fetch also fails
- **THEN** the skill reports the latest version as unknown and does not report ptp as up to date

