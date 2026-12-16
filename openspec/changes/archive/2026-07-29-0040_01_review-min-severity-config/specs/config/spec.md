## MODIFIED Requirements

### Requirement: Interactive config editor command

The system SHALL provide a `/ptp:config` command that interactively edits ptp's layered
configuration files. The command SHALL be a thin entry point that delegates its methodology to a
`ptp-config` skill. The flow SHALL, in order: (1) let the user select the **target** config layer
— user/global (`~/.claude/ptp/config.json`) or project (`<repo>/.claude/ptp/config.json`); (2)
select the **parameter** to set, driven by a parameter registry that contains twelve parameters —
`codex.mode` ("Use Codex for review", an enum parameter), `codex.model` ("Codex model override", a
string parameter), `codex.reasoningEffort` ("Codex reasoning effort", an enum parameter over
`minimal`/`low`/`medium`/`high`), `review.maxIterations` ("Max review-loop iterations", an
integer parameter), `review.minSeverity` ("Lowest severity to handle", an enum parameter over
`low`/`medium`/`high`/`critical`), `roles.main` ("Main agent", an enum parameter over
`claude`/`codex`), `telemetry.mode` ("Record ptp run telemetry", an enum parameter over `off`/`on`),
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
  `codex.reasoningEffort`, `review.maxIterations`, `review.minSeverity`, `roles.main`,
  `telemetry.mode`, `telemetry.root`, `telemetry.port`, `telemetry.retentionDays`, `parallel.mode`,
  and `parallel.maxConcurrency`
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
- **THEN** each enumerates the same twelve parameters, so no registered parameter is reachable in one
  enumeration and missing from another

## ADDED Requirements

### Requirement: review.minSeverity value selection is enum-constrained

The `/ptp:config` command SHALL treat `review.minSeverity` as an **enum-kind** parameter at JSON path
`["review","minSeverity"]`, whose only writable values are `low`, `medium`, `high`, and `critical`,
with `low` presented as the default. Each value SHALL be offered with a one-line description that
makes clear the value is a **threshold** — the lowest severity that is in scope, so the configured
value and every severity above it are in scope. The value written SHALL be exactly the selected
string, verbatim and lowercase. Free-form input and any value outside that set SHALL be rejected and
re-prompted rather than written.

`review.minSeverity` SHALL share the existing `review` parent object with `review.maxIterations`.
It SHALL therefore reuse the existing `review` parent shape-validation rule (when `review` is present
but is not a JSON object the command STOPs and reports WITHOUT overwriting) and the existing `review`
parent-creation clause (when `review` is absent it is created as `{}` on write), rather than
introducing a second rule or a second clause. Writing `review.minSeverity` SHALL preserve a sibling
`review.maxIterations` value and every other key in the file.

The parameter SHALL be added to every enumeration in `skills/ptp-config/SKILL.md` and
`commands/config.md` that lists parameters, so that no enumeration lists a different set from another.

The editor SHALL state at the point of selection that **no ptp command reads this key yet** — it is
resolved but not consumed until the review-loop consumer slice lands — so a user cannot conclude from
the menu that setting it changes review behavior today.

#### Scenario: Only the four enum values are offered and written

- **WHEN** the user reaches `review.minSeverity` value selection
- **THEN** the only selectable values are `low`, `medium`, `high`, and `critical`, each shown with a
  one-line description of which severities it puts in scope, and the value written to the file is
  exactly the selected one

#### Scenario: An out-of-enum severity is rejected, not written

- **WHEN** the user supplies a `review.minSeverity` value outside `low|medium|high|critical` — for
  example `none`, `all`, `blocker`, `High`, or `2`
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: Unset value shows the default of low

- **WHEN** the target file does not set `review.minSeverity`
- **THEN** the command reports the current value as unset with a default of `low` before asking for
  the new value

#### Scenario: The key joins the existing review parent

- **WHEN** the user writes `review.minSeverity` into a file that already sets `review.maxIterations`
- **THEN** the written file contains both keys under a single `review` object, the
  `review.maxIterations` value is unchanged, no second parent is created, and every other
  pre-existing key in the file is preserved

#### Scenario: A wrong-shape review parent stops the write

- **WHEN** the target file has a `review` value that is not an object (e.g. `{"review":"x"}` or
  `{"review":null}`) and the user selects `review.minSeverity`
- **THEN** the command STOPs and reports, and the file is not overwritten

### Requirement: review.minSeverity resolves from layered config as a severity threshold

ptp SHALL define a configuration parameter `review.minSeverity` with the JSON shape
`{ "review": { "minSeverity": "low" | "medium" | "high" | "critical" } }`, naming the **lowest
finding severity that is in scope for handling**. Its resolution SHALL read the global config
(`~/.claude/ptp/config.json`) and then the project config (`<repo>/.claude/ptp/config.json`), with
the project value overriding the global value key-by-key — the identical two files and precedence
used to resolve `codex.mode` and `review.maxIterations`. The default value SHALL be `low`.

The four values SHALL be **ordered** by the rank `low` = 1, `medium` = 2, `high` = 3, `critical` = 4,
and the parameter SHALL be interpreted as a **floor**: a finding is in scope when
`rank(finding severity) >= rank(resolved review.minSeverity)`. It SHALL NOT be interpreted as an
equality test. Consequently `low` puts every severity in scope, `medium` puts medium, high, and
critical in scope, `high` puts high and critical in scope, and `critical` puts only critical in
scope. Because the default `low` admits every severity, an unset `review.minSeverity` SHALL be
equivalent to the behavior in force before this parameter existed.

A valid value SHALL be a JSON string that, after trimming leading and trailing whitespace, is exactly
one of the four lowercase values. Comparison SHALL be case-**sensitive**: a value differing only in
case (such as `"High"` or `"CRITICAL"`) SHALL be treated as invalid, so that an ignored layer degrades
toward the default `low` — the direction that puts *more* findings in scope rather than silently
putting fewer in scope.

Each layer SHALL be evaluated independently with a forgiving posture: a layer whose file is missing,
is unparseable JSON, lacks the key, or carries an invalid value (a value outside the set, a value
differing in case, or a wrong type such as a number, a boolean, `null`, an array, or an object) SHALL
be ignored, leaving the value established by the prior valid layer in force. Resolution SHALL fall
back to the default `low` only when no layer supplies a valid value. Resolution SHALL NOT throw and
SHALL NOT stop the command over a configuration typo.

The set of values the `/ptp:config` editor may write SHALL be a subset of what this rule accepts —
the editor writes only the four canonical lowercase strings, each of which the resolver accepts —
so the editor can never write a value the resolver would reject. The resolver additionally tolerates
surrounding whitespace, which only ever arises from a hand edit and which the editor never produces.
The two surfaces SHALL remain
complementary rather than aligned: the editor is STRICT (interactive — it rejects an invalid value
and re-prompts), whereas the resolver is FORGIVING (non-interactive — it ignores the invalid layer
and continues rather than stopping).

The resolution contract SHALL be documented in `skills/ptp-review-loop/SKILL.md`, alongside the
existing `review.maxIterations` resolution, and in the `README.md` Configuration section, which SHALL
state the key, its type, its default, its four values, the two-layer precedence, and the
forgiving-reader posture.

**This parameter SHALL be resolve-only in this change: no review loop, reviewer, reviewer verdict,
review agent, or archive gate SHALL consume or act on the resolved value.** The only permitted reads
are the non-behavioral ones this change itself specifies — `/ptp:config` displaying the parameter's
current value (or its default) before editing, and the resolver in `skills/ptp-review-loop/SKILL.md`
producing the value that nothing then consumes. Every review loop's
convergence rule, every reviewer's verdict, and every archive gate SHALL behave identically to their
behavior before this parameter existed, for every configured value of `review.minSeverity` including
an unset one. Three specific places SHALL state that the parameter is not yet consumed and name the
review-loop consumer slice as its first consumer — the `/ptp:config` value-selection subsection for
`review.minSeverity` (the writer's point of use), the `review.minSeverity` resolution block in
`skills/ptp-review-loop/SKILL.md` (the reader's point of definition), and the `README.md`
Configuration subsection (the user's point of discovery) — so no reader concludes that setting it
changes review behavior today. Bare mentions that merely list the parameter (the registry array, the
selection menu, the parent-shape rules, the error-handling table) SHALL NOT be required to repeat the
note.

#### Scenario: Default is low when no config is present

- **WHEN** neither the global nor the project config file exists, or neither defines
  `review.minSeverity`
- **THEN** the resolved value is `low`, every severity is in scope, and resolution proceeds without
  stopping

#### Scenario: Project value overrides global

- **WHEN** the global config sets `review.minSeverity` to `medium` and the project config sets it to
  `critical`
- **THEN** the resolved value is `critical`

#### Scenario: The threshold is a floor, not an equality test

- **WHEN** the resolved `review.minSeverity` is `medium`
- **THEN** findings of severity medium, high, and critical are in scope and only low findings are out
  of scope — the resolved value is never interpreted as putting medium findings alone in scope

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `review.minSeverity` to `high` and the project config is
  unparseable, omits the key, or carries an invalid value (such as `"none"`, `"High"`, `3`, `true`,
  or `null`)
- **THEN** the invalid project layer is ignored, the resolved value is `high`, and the command
  proceeds without stopping

#### Scenario: No valid value anywhere defaults to low

- **WHEN** no layer supplies a valid `review.minSeverity` — for example every config file is absent,
  is unparseable JSON, omits the key, or carries an invalid value
- **THEN** the resolved value is `low` and the command proceeds without stopping, mirroring the
  forgiving-reader posture used for `codex.mode` and `review.maxIterations`

#### Scenario: A case-differing value is invalid

- **WHEN** the only configuration file present sets `review.minSeverity` to `"High"` or `"CRITICAL"`
- **THEN** the layer is ignored and the resolved value is the default `low`, putting more findings in
  scope rather than fewer, and nothing throws or STOPs

#### Scenario: Surrounding whitespace is tolerated

- **WHEN** a config layer sets `review.minSeverity` to `" high "`
- **THEN** the value is trimmed and resolves to `high`

#### Scenario: Resolving the value changes no review behavior in this change

- **WHEN** `review.minSeverity` is set to any of `low`, `medium`, `high`, or `critical`, or left
  unset, and any ptp review loop, reviewer, or archive gate runs
- **THEN** its findings, its convergence decision, its iteration count, its verdict, and its gate
  outcome are identical to what they would be before this parameter existed, because no consumer
  reads the resolved value in this change
