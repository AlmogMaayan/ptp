# config Specification

## MODIFIED Requirements

### Requirement: Interactive config editor command

The system SHALL provide a `/ptp:config` command that interactively edits ptp's layered
configuration files. The command SHALL be a thin entry point that delegates its methodology to a
`ptp-config` skill. The flow SHALL, in order: (1) let the user select the **target** config layer
— user/global (`~/.claude/ptp/config.json`) or project (`<repo>/.claude/ptp/config.json`); (2)
select the **parameter** to set, driven by a parameter registry that contains seven parameters —
`codex.mode` ("Use Codex for review", an enum parameter), `codex.model` ("Codex model override", a
string parameter), `codex.reasoningEffort` ("Codex reasoning effort", an enum parameter over
`minimal`/`low`/`medium`/`high`), `review.maxIterations` ("Max review-loop iterations", an
integer parameter), `roles.main` ("Main agent", an enum parameter over `claude`/`codex`),
`telemetry.mode` ("Record ptp run telemetry", an enum parameter over `off`/`on`), and
`telemetry.root` ("Telemetry store root", a string parameter); (3) select the **value**; and (4)
write the chosen value into the chosen file.
Each registry entry SHALL declare a parameter **kind** (`enum`, `integer`, or `string`) so the editor
knows how to prompt for and validate its value. Because the registry holds more than one parameter,
the command SHALL present a parameter-selection menu listing every registered parameter by its label
and proceed using the selected entry's path, kind, and value rules. The command SHALL be read-only
with respect to git — it SHALL NOT commit, push, or stage the edited file.

The registry SHALL be the single source of truth for the parameter set, and every place in
`skills/ptp-config/SKILL.md` and `commands/config.md` that enumerates parameters — the registry array,
the parameter-count sentence, the parameter-selection menu, the parent-shape validation rules, the
per-kind value-selection subsections, the safe-merge-write parent-creation clause, the error-handling
table, and the hard rules — SHALL list the same set, with no entry present in one enumeration and
absent from another.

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
  `codex.reasoningEffort`, `review.maxIterations`, `roles.main`, `telemetry.mode`, and
  `telemetry.root`
- **THEN** the command presents a parameter-selection menu listing every registered parameter by
  its label, and proceeds to value selection for the parameter the user selects, using that
  parameter's `jsonPath`, `kind`, and value rules

#### Scenario: Current value is shown before editing

- **WHEN** a target file is resolved before value selection
- **THEN** the command reads the file and reports the current value of the selected parameter, or
  reports that it is unset and names its default, before asking for the new value

#### Scenario: Every enumeration lists the same parameter set

- **WHEN** the registry array, the parameter-count sentence, the selection menu, the shape-validation
  rules, the value-selection subsections, the parent-creation clause, the error-handling table, and
  the hard rules in `skills/ptp-config/SKILL.md` are compared
- **THEN** each enumerates the same seven parameters, so no registered parameter is reachable in one
  enumeration and missing from another

## ADDED Requirements

### Requirement: telemetry.mode and telemetry.root value selection

`/ptp:config` SHALL offer `telemetry.mode` as an enum parameter at JSON path `["telemetry","mode"]`
whose only writable values are `off` and `on`, with `off` presented as the default. Free-form values
SHALL be rejected and re-prompted rather than written.

`/ptp:config` SHALL offer `telemetry.root` as a string parameter at JSON path `["telemetry","root"]`,
presenting `openspec/telemetry` as the default. Any value that is not a non-empty repository-relative
path resolving strictly below the repository root — an absolute path, a value containing a `..`
segment, or one that resolves to the repository root itself (`""`, `.`, `./`, `/`) — SHALL be rejected
and re-prompted rather than written, so the editor cannot produce a configuration that would direct
telemetry writes outside the repository or point the store at the repository root, where it would
overwrite the repository's own `.gitignore` and `.gitattributes`.

The safe merge-write SHALL create the `telemetry` parent object when it is absent, and SHALL refuse to
write — without overwriting — when an existing `telemetry` value is present but is not an object, in
the same manner as the existing `codex`, `review`, and `roles` parents.

#### Scenario: An out-of-enum telemetry mode is rejected, not written

- **WHEN** the user supplies a `telemetry.mode` value other than `off` or `on`
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: An escaping telemetry root is rejected, not written

- **WHEN** the user supplies a `telemetry.root` that is an absolute path, contains `..`, or resolves to
  the repository root (`""`, `.`, `./`, `/`)
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: A missing telemetry parent is created without disturbing other keys

- **WHEN** the target file exists, parses as a JSON object, and has no `telemetry` key
- **THEN** the write creates the `telemetry` object containing only the selected key, and every
  pre-existing key in the file — including the `codex`, `review`, `roles`, and `deploy` blocks — is
  preserved unchanged

#### Scenario: A wrong-shape telemetry parent stops the write

- **WHEN** the target file has a `telemetry` value that is not an object
- **THEN** the command STOPs and reports, and the file is not overwritten
