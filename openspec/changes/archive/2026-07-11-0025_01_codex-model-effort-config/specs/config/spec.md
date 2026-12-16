# config Specification (delta for 0025_01_codex-model-effort-config)

## MODIFIED Requirements

### Requirement: Interactive config editor command

The system SHALL provide a `/ptp:config` command that interactively edits ptp's layered
configuration files. The command SHALL be a thin entry point that delegates its methodology to a
`ptp-config` skill. The flow SHALL, in order: (1) let the user select the **target** config layer
— user/global (`~/.claude/ptp/config.json`) or project (`<repo>/.claude/ptp/config.json`); (2)
select the **parameter** to set, driven by a parameter registry that contains four parameters —
`codex.mode` ("Use Codex for review", an enum parameter), `codex.model` ("Codex model override", a
string parameter), `codex.reasoningEffort` ("Codex reasoning effort", an enum parameter over
`minimal`/`low`/`medium`/`high`), and `review.maxIterations` ("Max review-loop iterations", an
integer parameter); (3) select the **value**; and (4) write the chosen value into the chosen file.
Each registry entry SHALL declare a parameter **kind** (`enum`, `integer`, or `string`) so the editor
knows how to prompt for and validate its value. Because the registry holds more than one parameter,
the command SHALL present a parameter-selection menu listing every registered parameter by its label
and proceed using the selected entry's path, kind, and value rules. The command SHALL be read-only
with respect to git — it SHALL NOT commit, push, or stage the edited file.

#### Scenario: Global target resolves to the home-directory path

- **WHEN** the user selects the user/global target
- **THEN** the command resolves the path to `~/.claude/ptp/config.json` under the user's home
  directory and operates on that file

#### Scenario: Project target resolves to the repository-root path

- **WHEN** the user selects the project target
- **THEN** the command resolves the repository root via `git rev-parse --show-toplevel` and
  operates on `<repo>/.claude/ptp/config.json`, falling back to the current working directory
  (and noting the fallback) when not inside a git repository

#### Scenario: All registered parameters present a selection menu

- **WHEN** the user reaches the parameter step and the registry holds `codex.mode`, `codex.model`,
  `codex.reasoningEffort`, and `review.maxIterations`
- **THEN** the command presents a parameter-selection menu listing every registered parameter by
  its label, and proceeds to value selection for the parameter the user selects, using that
  parameter's `jsonPath`, `kind`, and value rules

#### Scenario: Current value is shown before editing

- **WHEN** a target file is resolved before value selection
- **THEN** the command reads the file and reports the current value of the selected parameter, or
  reports that it is unset and names its default, before asking for the new value

### Requirement: Safe merge-write preserves existing configuration

When writing the chosen value, the `/ptp:config` command SHALL merge into the existing file
contents: it SHALL set only the targeted key (the selected parameter's `jsonPath`, e.g.
`codex.mode`, `codex.model`, `codex.reasoningEffort`, or `review.maxIterations`) and SHALL preserve
every other existing key (including the `deploy` block, sibling `codex` keys, and any unknown keys).
Here "preserve" means semantic preservation of JSON keys and values, not byte-for-byte formatting —
re-serialization MAY normalize indentation and key ordering. It SHALL create the parent directory and
file when they do not exist. When the target file exists but does not parse as valid JSON, the command
SHALL STOP and report the parse failure WITHOUT overwriting the file. When the file parses but its
root is not a JSON object, or an existing parent along the target key path (the `codex` value for
`codex.mode`/`codex.model`/`codex.reasoningEffort`, or the `review` value for `review.maxIterations`)
is present but is not a JSON object, the command SHALL likewise STOP and report WITHOUT overwriting.
An empty or whitespace-only file SHALL be treated as an empty JSON object and safely populated.

#### Scenario: Existing keys are preserved

- **WHEN** the target file already contains a `deploy` block and/or a `codex.mode` value and the user
  sets `codex.model`
- **THEN** the written file contains the new `codex.model` value and retains the `deploy` block,
  `codex.mode`, and all other pre-existing keys unchanged as data (indentation/key-ordering MAY be
  normalized)

#### Scenario: Wrong-shape JSON on the target path is not clobbered

- **WHEN** the target file parses as valid JSON but its root is not an object (e.g. `[]`, a
  string, a number, or `null`), or the `codex` parent exists but is not an object (e.g.
  `{"codex":"auto"}` or `{"codex":null}`) when setting any `codex.*` key
- **THEN** the command STOPs and reports, leaving the file unchanged, rather than replacing the
  non-object value

#### Scenario: Missing file and directory are created

- **WHEN** the target file (or its parent directory) does not exist and the user selects a value
- **THEN** the command creates the directory and file and writes the selected parameter at its
  `jsonPath` (e.g. `{ "codex": { "model": "<chosen>" } }` or
  `{ "codex": { "reasoningEffort": "<chosen>" } }`)

#### Scenario: Malformed existing file is not clobbered

- **WHEN** the target file exists but its contents do not parse as valid JSON
- **THEN** the command STOPs and reports the parse failure, leaving the file unchanged, rather
  than overwriting it

#### Scenario: Setting an already-current value is a no-op report

- **WHEN** the selected value equals the value already stored for the selected parameter in the
  target file
- **THEN** the command reports that the value is already set and makes no destructive change

#### Scenario: Result is reported with the absolute path

- **WHEN** the command finishes writing
- **THEN** it reports the absolute path of the file written and the new value of the selected
  parameter

## ADDED Requirements

### Requirement: codex.model and codex.reasoningEffort value selection

The `/ptp:config` command SHALL treat `codex.model` as a **string-kind** parameter and
`codex.reasoningEffort` as an **enum-kind** parameter. For `codex.model` the command SHALL prompt for a
free-text value and SHALL accept only a non-empty, non-whitespace-only string, rejecting empty or
whitespace-only input and re-prompting rather than writing it; the accepted value SHALL be written
verbatim (trimmed) as a JSON string. For `codex.reasoningEffort` the command SHALL offer exactly the
four valid values — `minimal`, `low`, `medium`, and `high` — for selection and SHALL NOT write any
value outside that set; the value written SHALL be exactly the selected one. Both keys default to
**unset** (no value written until the user sets one), and when unset the command SHALL report the
current value as unset. The introduction of these two parameters SHALL NOT change how `codex.mode` or
`review.maxIterations` are prompted, validated, or written.

#### Scenario: Only enum values are offered and written for reasoning effort

- **WHEN** the user reaches `codex.reasoningEffort` value selection
- **THEN** the only selectable values are `minimal`, `low`, `medium`, and `high`, each shown with a
  one-line description, and the value written to the file is exactly the selected one

#### Scenario: Empty model input is rejected and re-prompted

- **WHEN** the user reaches `codex.model` value selection and enters an empty or whitespace-only value
- **THEN** the command rejects the input, re-prompts for a non-empty string, and does NOT write the
  empty value to the file

#### Scenario: A non-empty model string is written verbatim

- **WHEN** the user enters `gpt-5.6` for `codex.model`
- **THEN** the value `gpt-5.6` is written to the file as a JSON string at `["codex","model"]`

#### Scenario: Unset keys report unset before editing

- **WHEN** the target file does not set `codex.model` or `codex.reasoningEffort`
- **THEN** the command reports the current value as unset before asking for the new value
