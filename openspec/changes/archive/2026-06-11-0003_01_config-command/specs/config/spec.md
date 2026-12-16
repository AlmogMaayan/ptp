# config — spec delta for `0003_01_config-command`

## ADDED Requirements

### Requirement: Interactive config editor command

The system SHALL provide a `/ptp:config` command that interactively edits ptp's layered
configuration files. The command SHALL be a thin entry point that delegates its methodology to a
`ptp-config` skill. The flow SHALL, in order: (1) let the user select the **target** config layer
— user/global (`~/.claude/ptp/config.json`) or project (`<repo>/.claude/ptp/config.json`); (2)
select the **parameter** to set, driven by a parameter registry that currently contains only
`codex.mode` ("Use Codex for review"); (3) select the **value**; and (4) write the chosen value
into the chosen file. The command SHALL be read-only with respect to git — it SHALL NOT commit,
push, or stage the edited file.

#### Scenario: Global target resolves to the home-directory path

- **WHEN** the user selects the user/global target
- **THEN** the command resolves the path to `~/.claude/ptp/config.json` under the user's home
  directory and operates on that file

#### Scenario: Project target resolves to the repository-root path

- **WHEN** the user selects the project target
- **THEN** the command resolves the repository root via `git rev-parse --show-toplevel` and
  operates on `<repo>/.claude/ptp/config.json`, falling back to the current working directory
  (and noting the fallback) when not inside a git repository

#### Scenario: Single registered parameter skips the parameter menu

- **WHEN** exactly one parameter (`codex.mode`) is registered and the user reaches the parameter
  step
- **THEN** the command skips the parameter-selection menu, announces that it is setting
  `codex.mode` ("Use Codex for review"), and proceeds directly to value selection

#### Scenario: Current value is shown before editing

- **WHEN** a target file is resolved before value selection
- **THEN** the command reads the file and reports the current `codex.mode` value, or reports that
  it is unset and defaults to `auto`, before asking for the new value

### Requirement: codex.mode value selection is enum-constrained

The `/ptp:config` command SHALL offer exactly the three valid `codex.mode` values — `auto`,
`required`, and `off` — for selection, and SHALL NOT write any value outside that set.

#### Scenario: Only enum values are offered and written

- **WHEN** the user reaches `codex.mode` value selection
- **THEN** the only selectable values are `auto`, `required`, and `off`, each shown with a
  one-line description of its meaning, and the value written to the file is exactly the selected
  one

### Requirement: Safe merge-write preserves existing configuration

When writing the chosen value, the `/ptp:config` command SHALL merge into the existing file
contents: it SHALL set only the targeted key (`codex.mode`) and SHALL preserve every other
existing key (including the `deploy` block and any unknown keys). Here "preserve" means semantic
preservation of JSON keys and values, not byte-for-byte formatting — re-serialization MAY
normalize indentation and key ordering. It SHALL create the parent directory and file when they
do not exist. When the target file exists but does not parse as valid JSON, the command SHALL STOP
and report the parse failure WITHOUT overwriting the file. When the file parses but its root is
not a JSON object, or an existing parent along the target key path (the `codex` value) is present
but is not a JSON object, the command SHALL likewise STOP and report WITHOUT overwriting. An
empty or whitespace-only file SHALL be treated as an empty JSON object and safely populated.

#### Scenario: Existing keys are preserved

- **WHEN** the target file already contains a `deploy` block (and/or other keys) and the user
  sets `codex.mode`
- **THEN** the written file contains the new `codex.mode` value and retains the `deploy` block and
  all other pre-existing keys unchanged as data (indentation/key-ordering MAY be normalized)

#### Scenario: Wrong-shape JSON on the target path is not clobbered

- **WHEN** the target file parses as valid JSON but its root is not an object (e.g. `[]`, a
  string, a number, or `null`), or `codex` exists but is not an object (e.g. `{"codex":"auto"}` or
  `{"codex":null}`)
- **THEN** the command STOPs and reports, leaving the file unchanged, rather than replacing the
  non-object value

#### Scenario: Missing file and directory are created

- **WHEN** the target file (or its parent directory) does not exist and the user selects a value
- **THEN** the command creates the directory and file and writes `{ "codex": { "mode": "<chosen>" } }`

#### Scenario: Malformed existing file is not clobbered

- **WHEN** the target file exists but its contents do not parse as valid JSON
- **THEN** the command STOPs and reports the parse failure, leaving the file unchanged, rather
  than overwriting it

#### Scenario: Setting an already-current value is a no-op report

- **WHEN** the selected value equals the value already stored for `codex.mode` in the target file
- **THEN** the command reports that the value is already set and makes no destructive change

#### Scenario: Result is reported with the absolute path

- **WHEN** the command finishes writing
- **THEN** it reports the absolute path of the file written and the new `codex.mode` value
