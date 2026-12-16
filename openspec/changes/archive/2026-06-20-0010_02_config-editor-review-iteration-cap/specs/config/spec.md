# config — spec delta for `0010_02_config-editor-review-iteration-cap`

## MODIFIED Requirements

### Requirement: Interactive config editor command

The system SHALL provide a `/ptp:config` command that interactively edits ptp's layered
configuration files. The command SHALL be a thin entry point that delegates its methodology to a
`ptp-config` skill. The flow SHALL, in order: (1) let the user select the **target** config layer
— user/global (`~/.claude/ptp/config.json`) or project (`<repo>/.claude/ptp/config.json`); (2)
select the **parameter** to set, driven by a parameter registry that currently contains two
parameters — `codex.mode` ("Use Codex for review", an enum parameter) and `review.maxIterations`
("Max review-loop iterations", an integer parameter); (3) select the **value**; and (4) write the
chosen value into the chosen file. Each registry entry SHALL declare a parameter **kind** (`enum`
or `integer`) so the editor knows how to prompt for and validate its value. Because the registry
holds more than one parameter, the command SHALL present a parameter-selection menu listing every
registered parameter by its label and proceed using the selected entry's path, kind, and value
rules. The command SHALL be read-only with respect to git — it SHALL NOT commit, push, or stage
the edited file.

#### Scenario: Global target resolves to the home-directory path

- **WHEN** the user selects the user/global target
- **THEN** the command resolves the path to `~/.claude/ptp/config.json` under the user's home
  directory and operates on that file

#### Scenario: Project target resolves to the repository-root path

- **WHEN** the user selects the project target
- **THEN** the command resolves the repository root via `git rev-parse --show-toplevel` and
  operates on `<repo>/.claude/ptp/config.json`, falling back to the current working directory
  (and noting the fallback) when not inside a git repository

#### Scenario: Multiple registered parameters present a selection menu

- **WHEN** more than one parameter is registered (`codex.mode` and `review.maxIterations`) and the
  user reaches the parameter step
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
`codex.mode` or `review.maxIterations`) and SHALL preserve every other existing key (including the
`deploy` block and any unknown keys). Here "preserve" means semantic preservation of JSON keys and
values, not byte-for-byte formatting — re-serialization MAY normalize indentation and key ordering.
It SHALL create the parent directory and file when they do not exist. When the target file exists
but does not parse as valid JSON, the command SHALL STOP and report the parse failure WITHOUT
overwriting the file. When the file parses but its root is not a JSON object, or an existing parent
along the target key path (the `codex` value for `codex.mode`, or the `review` value for
`review.maxIterations`) is present but is not a JSON object, the command SHALL likewise STOP and
report WITHOUT overwriting. An empty or whitespace-only file SHALL be treated as an empty JSON
object and safely populated.

#### Scenario: Existing keys are preserved

- **WHEN** the target file already contains a `deploy` block (and/or other keys) and the user
  sets a parameter
- **THEN** the written file contains the new parameter value and retains the `deploy` block and
  all other pre-existing keys unchanged as data (indentation/key-ordering MAY be normalized)

#### Scenario: Wrong-shape JSON on the target path is not clobbered

- **WHEN** the target file parses as valid JSON but its root is not an object (e.g. `[]`, a
  string, a number, or `null`), or the parent of the selected key exists but is not an object
  (e.g. `{"codex":"auto"}` or `{"codex":null}` when setting `codex.mode`, or `{"review":"x"}` or
  `{"review":null}` when setting `review.maxIterations`)
- **THEN** the command STOPs and reports, leaving the file unchanged, rather than replacing the
  non-object value

#### Scenario: Missing file and directory are created

- **WHEN** the target file (or its parent directory) does not exist and the user selects a value
- **THEN** the command creates the directory and file and writes the selected parameter at its
  `jsonPath` (e.g. `{ "codex": { "mode": "<chosen>" } }` or
  `{ "review": { "maxIterations": <chosen> } }`)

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

### Requirement: codex.mode value selection is enum-constrained

The `/ptp:config` command SHALL offer exactly the three valid `codex.mode` values — `auto`,
`required`, and `off` — for selection, and SHALL NOT write any value outside that set. The
introduction of the integer-kind `review.maxIterations` parameter SHALL NOT change how `codex.mode`
is prompted, validated, or written: `codex.mode` remains an enum-kind parameter selected from its
fixed value menu.

#### Scenario: Only enum values are offered and written

- **WHEN** the user reaches `codex.mode` value selection
- **THEN** the only selectable values are `auto`, `required`, and `off`, each shown with a
  one-line description of its meaning, and the value written to the file is exactly the selected
  one

## ADDED Requirements

### Requirement: review.maxIterations value selection is positive-integer-validated

The `/ptp:config` command SHALL treat `review.maxIterations` as an integer-kind parameter. When the
user selects it, the command SHALL prompt for an integer value and SHALL accept only a positive
integer (`>= 1`). On any input that is not a positive integer — a non-numeric value, a non-integer
such as `5.5`, a string such as `"5"`, or a non-positive integer such as `0` or `-1` — the command
SHALL reject the input and re-prompt rather than writing it. The command SHALL NOT write a value
that fails this validation. The integer value written SHALL be a JSON number (not a string). The
default presented when the key is unset SHALL be `5`.

This validity rule is the SAME rule the slice-01 review-loop resolver uses to decide whether a
configured `review.maxIterations` is honored (positive integer `>= 1`), so the editor never writes a
value the resolver would silently reject. The relationship is complementary: the editor is STRICT
(interactive — it rejects and re-prompts on an invalid value), whereas the resolver is FORGIVING
(non-interactive — it ignores the invalid layer and continues layered resolution rather than
stopping, defaulting to `5` only when no layer supplies a valid value).

#### Scenario: Only a positive integer is accepted and written

- **WHEN** the user reaches `review.maxIterations` value selection and enters a positive integer
  such as `8`
- **THEN** the value `8` is written to the file as a JSON number at `["review","maxIterations"]`

#### Scenario: Non-positive-integer input is rejected and re-prompted

- **WHEN** the user enters a value that is not a positive integer (for example `0`, `-1`, `5.5`,
  `"5"`, or a non-numeric string)
- **THEN** the command rejects the input, re-prompts for a valid positive integer, and does NOT
  write the invalid value to the file

#### Scenario: Unset value shows the default of 5

- **WHEN** the target file does not set `review.maxIterations`
- **THEN** the command reports the current value as unset with a default of `5` before asking for
  the new value
