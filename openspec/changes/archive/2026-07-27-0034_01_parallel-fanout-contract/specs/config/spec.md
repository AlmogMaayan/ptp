## ADDED Requirements

### Requirement: parallel.mode and parallel.maxConcurrency value selection

`/ptp:config` SHALL offer `parallel.mode` as an enum parameter at JSON path `["parallel","mode"]`
whose only writable values are `off` and `on`, with `off` presented as the default. Free-form values
SHALL be rejected and re-prompted rather than written.

`/ptp:config` SHALL offer `parallel.maxConcurrency` as an integer parameter at JSON path
`["parallel","maxConcurrency"]`, presenting `3` as the default. Only an integer within the inclusive
range 1 to 10 SHALL be writable; any other value — zero, a negative number, a non-integer, a
numeric string, or a value above 10 — SHALL be rejected and re-prompted rather than written, so the
editor cannot produce a configuration that disables the cap or invites a rate-limit incident.

The safe merge-write SHALL create the `parallel` parent object when it is absent, and SHALL refuse to
write — without overwriting — when an existing `parallel` value is present but is not an object, in
the same manner as the existing `codex`, `review`, `roles`, and `telemetry` parents.

#### Scenario: An out-of-enum parallel mode is rejected, not written

- **WHEN** the user supplies a `parallel.mode` value other than `off` or `on`
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: An out-of-range concurrency cap is rejected, not written

- **WHEN** the user supplies a `parallel.maxConcurrency` value of `0`, `-1`, `2.5`, `"3"`, or `11`
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: A missing parallel parent is created without disturbing other keys

- **WHEN** the target file exists, parses as a JSON object, and has no `parallel` key
- **THEN** the write creates the `parallel` object containing only the selected key, and every
  pre-existing key in the file — including the `codex`, `review`, `roles`, `telemetry`, and `deploy`
  blocks — is preserved unchanged

#### Scenario: A wrong-shape parallel parent stops the write

- **WHEN** the target file has a `parallel` value that is not an object
- **THEN** the command STOPs and reports, and the file is not overwritten

## MODIFIED Requirements

### Requirement: Interactive config editor command

The system SHALL provide a `/ptp:config` command that interactively edits ptp's layered
configuration files. The command SHALL be a thin entry point that delegates its methodology to a
`ptp-config` skill. The flow SHALL, in order: (1) let the user select the **target** config layer
— user/global (`~/.claude/ptp/config.json`) or project (`<repo>/.claude/ptp/config.json`); (2)
select the **parameter** to set, driven by a parameter registry that contains eleven parameters —
`codex.mode` ("Use Codex for review", an enum parameter), `codex.model` ("Codex model override", a
string parameter), `codex.reasoningEffort` ("Codex reasoning effort", an enum parameter over
`minimal`/`low`/`medium`/`high`), `review.maxIterations` ("Max review-loop iterations", an
integer parameter), `roles.main` ("Main agent", an enum parameter over `claude`/`codex`),
`telemetry.mode` ("Record ptp run telemetry", an enum parameter over `off`/`on`),
`telemetry.root` ("Telemetry store root", a string parameter), `telemetry.port` ("Telemetry
receiver port", an integer parameter), `telemetry.retentionDays` ("Telemetry raw retention days",
an integer parameter), `parallel.mode` ("Run planning stages in parallel", an enum parameter over
`off`/`on`), and `parallel.maxConcurrency` ("Max parallel fan-out members", an integer parameter);
(3) select the **value**; and (4) write the chosen value into the chosen file.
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
  `codex.reasoningEffort`, `review.maxIterations`, `roles.main`, `telemetry.mode`,
  `telemetry.root`, `telemetry.port`, `telemetry.retentionDays`, `parallel.mode`, and
  `parallel.maxConcurrency`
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
- **THEN** each enumerates the same eleven parameters, so no registered parameter is reachable in one
  enumeration and missing from another
