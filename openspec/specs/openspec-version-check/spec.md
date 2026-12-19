# openspec-version-check Specification

## Purpose
TBD - created by archiving change 0107_03_openspec-version-check. Update Purpose after archive.

## Requirements

### Requirement: The plugin registers a startup OpenSpec version check

The plugin SHALL ship `hooks/hooks.json` with exactly one `SessionStart` hook group whose matcher is `startup`.  Its one hook SHALL be a `command` hook in exec form: `command` `node` and `args` `["${CLAUDE_PLUGIN_ROOT}/scripts/ptp-openspec-version-check.js"]`.  The hook SHALL be synchronous, with no `async` field, and SHALL set a `timeout` of at most 10 seconds.  `.claude-plugin/plugin.json` SHALL NOT carry a `hooks` key.

#### Scenario: The hook file is well formed

- **WHEN** `hooks/hooks.json` is parsed
- **THEN** `hooks.SessionStart` has one group with matcher `startup`
- **AND** its hook runs `node` with the script path under `${CLAUDE_PLUGIN_ROOT}` and has no `async` field

#### Scenario: Resume does not re-run the check

- **WHEN** a session is resumed, cleared or compacted
- **THEN** the matcher does not match and the check does not run

### Requirement: No workspace means no check

The script SHALL start at `CLAUDE_PROJECT_DIR`, or the process working directory when that is unset.  It SHALL find the git root with `findGitRoot` and the workspace root with `findWorkspaceRoot` from `scripts/ptp-resolve-workspace.js`.  When either is not found, the script SHALL print nothing, spawn no process, make no network call and exit 0.

#### Scenario: A project with no openspec folder

- **WHEN** the hook runs in a git repository that has no `openspec` directory between the start directory and the git root
- **THEN** stdout is empty, the exit code is 0, `openspec --version` is not run and the registry is not called

### Requirement: The check reports only when the installed version is behind

Inside a workspace the script SHALL read the installed version from `openspec --version` and the latest version from the npm registry's `latest` tag for `@fission-ai/openspec`.  It SHALL compare the first `X.Y.Z` triple of each numerically.  Only when the installed triple is lower SHALL it write one JSON object to stdout whose `systemMessage` is one line naming both versions and the command `npm install -g @fission-ai/openspec@latest`.  When the versions are equal, or the installed one is higher, it SHALL print nothing.  The registry SHALL be called only after the installed version was read.

#### Scenario: Installed version is behind

- **WHEN** `openspec --version` prints `1.13.0` and the registry's latest is `2.4.1`
- **THEN** stdout carries one `systemMessage` line naming `1.13.0`, `2.4.1` and `npm install -g @fission-ai/openspec@latest`

#### Scenario: Numeric, not text, comparison

- **WHEN** the installed version is `1.9.0` and the latest is `1.10.0`
- **THEN** the installed version counts as behind

#### Scenario: Installed version is current

- **WHEN** both versions are `2.4.1`
- **THEN** stdout is empty

### Requirement: The check is silent on failure and never blocks or updates

Outside `--self-test`, on any failure the script SHALL print nothing to stdout or stderr and exit 0.  Failures include: OpenSpec not installed, a non-zero `openspec --version` exit, no network, a non-200 registry answer, a parse error, a timeout and an unexpected exception.  The script SHALL bound its own run with a hard deadline shorter than the hook's `timeout`.  It SHALL never emit `continue`, `decision` or exit code 2.  It SHALL never install, update or write any file.

#### Scenario: OpenSpec is not installed

- **WHEN** `openspec --version` fails
- **THEN** stdout is empty, the exit code is 0 and the registry is not called

#### Scenario: The registry is unreachable or slow

- **WHEN** the registry request fails or does not finish in time
- **THEN** stdout is empty and the exit code is 0, within the hard deadline

### Requirement: The check has a self-test in the project suite

The script SHALL accept `--self-test`, which injects the versions and the workspace lookup, spawns nothing and makes no network call.  It SHALL cover behind, equal, ahead, numeric ordering, unparseable input, a failed installed read, a failed registry read, and no workspace with zero calls to either reader.  It SHALL exit 0 when every case passes and 1 otherwise.  `scripts/ptp-test.js` SHALL run it as the step `openspec-version-check-self-test`.

#### Scenario: The suite lists the step

- **WHEN** `node scripts/ptp-test.js --list` runs
- **THEN** it lists `openspec-version-check-self-test`

### Requirement: The README names the real OpenSpec package

`README.md`'s prerequisites SHALL give `npm install -g @fission-ai/openspec` as the OpenSpec install command and SHALL NOT give `npm install -g openspec`.  The README SHALL say that ptp checks the installed OpenSpec version at session start inside a ptp workspace and only recommends an update.

#### Scenario: A reader follows the prerequisite

- **WHEN** a reader runs the README's OpenSpec install command
- **THEN** it installs `@fission-ai/openspec`
