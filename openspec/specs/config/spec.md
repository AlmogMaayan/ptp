# config Specification

## Purpose
TBD - created by archiving change 0003_01_config-command. Update Purpose after archive.

## Requirements

### Requirement: The parameter registry carries the six artifact budget keys

The `/ptp:config` parameter registry SHALL carry six integer-kind parameters under a shared `artifact`
parent — `artifact.maxProposalWords` (default `400`), `artifact.maxDesignWords` (default `800`),
`artifact.maxTasksWords` (default `600`), `artifact.maxTaskCount` (default `15`),
`artifact.maxTaskWords` (default `60`), and `artifact.maxSpecDeltaWords` (default `1200`) — each
appearing in the parameter menu by its label with no control-flow change, the flow being data-driven
off the registry.

Each SHALL be validated exactly as the existing integer-kind parameters are: a plain positive integer
(`>= 1`), written as a JSON **number**; non-numeric, non-integer, string-typed, zero, and negative
input SHALL be rejected and re-prompted rather than written. No further bound SHALL be imposed.

The shared `artifact` parent SHALL follow the existing parent rules: where it is present but is not a
JSON object the command SHALL STOP without overwriting, and where it is absent it SHALL be created as
an empty object on write.

The editor SHALL state at the point of selection that these are the **artifact budgets** of the
`compact-artifact-contract` capability and that a keyed budget there is an acceptance criterion rather
than guidance, so raising one moves the line every writer and reviewer is held to rather than making a
long artifact acceptable. The editor SHALL own the value's validation and writing only, and none of
its meaning.

#### Scenario: An artifact budget is written as a number

- **WHEN** the user selects **Max design.md words** and enters `500`
- **THEN** `500` is written as a JSON number at `["artifact","maxDesignWords"]`, every other key
  preserved

#### Scenario: An invalid artifact budget is rejected

- **WHEN** the user enters `0`, `-1`, `12.5`, `"800"`, or `abc` for any `artifact.*` parameter
- **THEN** the value is rejected and re-prompted, and nothing is written

#### Scenario: A non-object artifact parent stops the command

- **WHEN** the target file contains `{"artifact": 400}` and an `artifact.*` parameter is selected
- **THEN** the command STOPs and reports, leaving the file unchanged

### Requirement: Interactive config editor command

The system SHALL provide a `/ptp:config` command that interactively edits ptp's layered
configuration files. The command SHALL be a thin entry point that delegates its methodology to a
`ptp-config` skill. The flow SHALL, in order: (1) let the user select the **target** config layer
— user/global (`~/.claude/ptp/config.json`), project (`<repo>/.claude/ptp/config.json`), or
workspace (`<workspace-root>/.claude/ptp/config.json`, offered under the conditions the *Workspace
config target in the interactive editor* requirement states); (2)
select the **parameter** to set, driven by a parameter registry that includes, among others,
`codex.mode` ("Use Codex for review", an enum parameter), `codex.model` ("Codex model override", a
string parameter), `codex.reasoningEffort` ("Codex reasoning effort", an enum parameter over
`minimal`/`low`/`medium`/`high`), `review.maxIterations` ("Max review-loop iterations", an
integer parameter), `review.minSeverity` ("Lowest severity to handle", an enum parameter over
`low`/`medium`/`high`/`critical`), `roles.main` ("Main agent", an enum parameter over
`claude`/`codex`), `parallel.mode` ("Run planning stages in parallel", an enum parameter over
`off`/`on`), `parallel.maxConcurrency` ("Max parallel fan-out members", an integer parameter),
`backlog.projectOwner` ("Backlog project owner", a string parameter), `backlog.projectNumber` ("Backlog project number", an
integer parameter), and `backlog.statusOptions` ("Backlog status option names", a **map**
parameter); (3) select the **value**; and (4) write the chosen value into the chosen file.

Each registry entry SHALL declare a parameter **kind** — `enum`, `integer`, `string`, or `map` — so the
editor knows how to prompt for and validate its value. A **`map`**-kind entry SHALL additionally declare
a closed list of **members** and a **member kind**, and its `jsonPath` SHALL be a **prefix** to which the
selected member name is appended, producing a **three-level** effective path. When the selected parameter
is `map`-kind the flow SHALL insert **one** member-selection step between parameter selection and value
selection, and SHALL then proceed through current-value display, value validation, the safe merge-write,
the idempotency no-op report, and the result report **unchanged**, so that one invocation still sets
**exactly one** key.

Because the registry holds more than one parameter, the command SHALL present a parameter-selection menu
listing every registered parameter by its label and proceed using the selected entry's path, kind, and
value rules. The command SHALL be read-only with respect to git — it SHALL NOT commit, push, or stage
the edited file.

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
  `parallel.mode`,
  `parallel.maxConcurrency`, `backlog.projectOwner`, `backlog.projectNumber`, and
  `backlog.statusOptions`
- **THEN** the command presents a parameter-selection menu listing every registered parameter by
  its label, and proceeds to value selection for the parameter the user selects, using that
  parameter's `jsonPath`, `kind`, and value rules

#### Scenario: A map-kind parameter inserts exactly one member step

- **WHEN** the user selects a `map`-kind parameter
- **THEN** the command presents a member-selection menu built from that entry's declared members,
  appends the selected member to the entry's `jsonPath`, and then runs current-value display, value
  validation, the merge-write, and the report on that three-level path — writing exactly one key

#### Scenario: Current value is shown before editing

- **WHEN** a target file is resolved before value selection
- **THEN** the command reads the file and reports the current value of the selected parameter, or
  reports that it is unset and names its default, before asking for the new value

#### Scenario: Every enumeration lists the same parameter set

- **WHEN** the registry array, the parameter-count sentence, the selection menu, the shape-validation
  rules, the value-selection subsections, the parent-creation clause, the error-handling table, and
  the hard rules in `skills/ptp-config/SKILL.md` are compared
- **THEN** each enumerates the same parameter set, so no registered parameter is reachable in one
  enumeration and missing from another

#### Scenario: The command entry point's hard rules cover the same set

- **WHEN** the hard-rules list in `commands/config.md` is compared with the hard-rules list in
  `skills/ptp-config/SKILL.md`
- **THEN** both cover the same parameter set, including `backlog.statusOptions`

#### Scenario: No telemetry parameter is offered

- **WHEN** the user reaches the parameter-selection menu
- **THEN** no `telemetry.*` parameter is listed, and a `telemetry` block already in the target file is
  preserved untouched by any write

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
the same manner as the existing `codex`, `review`, and `roles` parents.

#### Scenario: An out-of-enum parallel mode is rejected, not written

- **WHEN** the user supplies a `parallel.mode` value other than `off` or `on`
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: An out-of-range concurrency cap is rejected, not written

- **WHEN** the user supplies a `parallel.maxConcurrency` value of `0`, `-1`, `2.5`, `"3"`, or `11`
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: A missing parallel parent is created without disturbing other keys

- **WHEN** the target file exists, parses as a JSON object, and has no `parallel` key
- **THEN** the write creates the `parallel` object containing only the selected key, and every
  pre-existing key in the file — including the `codex`, `review`, `roles`, and `deploy`
  blocks — is preserved unchanged

#### Scenario: A wrong-shape parallel parent stops the write

- **WHEN** the target file has a `parallel` value that is not an object
- **THEN** the command STOPs and reports, and the file is not overwritten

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
finding severity that is in scope for handling**. Its resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its precedence — the
identical layers and precedence used to resolve `codex.mode` and `review.maxIterations`. The default
value SHALL be `low`.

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
state the key, its type, its default, its four values, the layered precedence owned by `ptp-workspace`, and the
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

- **WHEN** no configuration layer exists, or no layer defines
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

### Requirement: backlog.* value selection in the interactive editor

The `/ptp:config` command SHALL offer exactly **two** scalar `backlog.*` parameters, sharing a single
`backlog` parent object with `backlog.statusOptions`:

- **`backlog.projectOwner`** — a **string-kind** parameter at JSON path `["backlog","projectOwner"]`,
  defaulting to **unset**, holding the GitHub organization or user **login** that owns the project
  board. Only a non-empty trimmed string that contains no `/`, no internal whitespace, and no `://`
  SHALL be writable; any other input SHALL be rejected and re-prompted rather than written, and the
  rejection SHALL say that a login is expected rather than a board URL. The accepted value SHALL be
  written trimmed as a JSON string.
- **`backlog.projectNumber`** — an **integer-kind** parameter at JSON path
  `["backlog","projectNumber"]`, defaulting to **unset**. Only a positive integer (`>= 1`) SHALL be
  writable; a non-numeric, non-integer, string-typed, zero, or negative value SHALL be rejected and
  re-prompted rather than written, in the same manner as `review.maxIterations`. The value written SHALL
  be a JSON number, not a string. No upper bound SHALL be imposed, because project numbers are unbounded
  per owner.

There SHALL be **no parameter naming a transport server, endpoint, account, or host**, and no
configuration value naming a local-file backlog system. The transport identity SHALL be resolved by the
transport CLI itself rather than configured, so the only thing the configuration selects is **which
board**.

**The editor SHALL NOT offer a retired parameter, and SHALL NOT remove one from a user's file.** A
retired `backlog.*` key already present in a configuration file SHALL be left exactly as found — never
read, never reported as an error, never warned about, and never deleted — because this editor writes
values and never removes keys. No migration step SHALL be required of a user.

Both keys SHALL share **one** `backlog` parent shape-validation rule (when `backlog` is present but is
not a JSON object the command STOPs and reports WITHOUT overwriting) and **one** `backlog`
parent-creation clause (when `backlog` is absent it is created as `{}` on write), in the same manner as
the existing `codex`, `review`, `roles`, and `parallel` parents. The specification SHALL NOT
introduce a second rule or a second clause per key. Writing any one `backlog.*` key SHALL preserve its
sibling `backlog.*` values and every other key in the file.

Every enumeration of parameters in `skills/ptp-config/SKILL.md` and `commands/config.md` SHALL list the
**same** set, so that no enumeration lists a different set from another, and any stated total SHALL match
the number of parameters actually offered.

#### Scenario: No transport parameter is offered

- **WHEN** the user opens the parameter menu
- **THEN** the `backlog.*` parameters offered are `backlog.projectOwner`, `backlog.projectNumber`, and
  `backlog.statusOptions`, and no parameter naming a transport server, endpoint, account, or host is
  present

#### Scenario: A retired key already in the file is left untouched

- **WHEN** the target file carries a retired `backlog.*` key and the user writes `backlog.projectOwner`
- **THEN** the retired key is preserved byte-for-byte, no error and no warning is emitted about it, and
  the write succeeds

#### Scenario: A board URL pasted into the project owner is rejected, not written

- **WHEN** the user enters a `backlog.projectOwner` value that is empty, whitespace-only, or contains
  `/`, internal whitespace, or `://` — for example `https://github.com/orgs/acme/projects/7` or
  `orgs/acme`
- **THEN** the value is rejected and re-prompted with the explanation that a GitHub organization or user
  login is expected rather than a board URL, and nothing is written to the target file

#### Scenario: A non-positive-integer project number is rejected, not written

- **WHEN** the user supplies a `backlog.projectNumber` value that is not a positive integer — for
  example `0`, `-1`, `7.5`, `"7"`, or a non-numeric string
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: A valid project number is written as a JSON number

- **WHEN** the user enters `7` for `backlog.projectNumber`
- **THEN** the value `7` is written to the file as a JSON number at `["backlog","projectNumber"]`

#### Scenario: A missing backlog parent is created without disturbing other keys

- **WHEN** the target file exists, parses as a JSON object, and has no `backlog` key
- **THEN** the write creates the `backlog` object containing only the selected key, and every
  pre-existing key in the file — including the `codex`, `review`, `roles`, `parallel`, and
  `deploy` blocks — is preserved unchanged

#### Scenario: A wrong-shape backlog parent stops the write

- **WHEN** the target file has a `backlog` value that is not an object (e.g. `{"backlog":"github"}` or
  `{"backlog":null}`) and the user selects any `backlog.*` key
- **THEN** the command STOPs and reports, and the file is not overwritten

#### Scenario: Unset keys report unset before editing

- **WHEN** the target file does not set `backlog.projectOwner` or `backlog.projectNumber`
- **THEN** the command reports each current value as unset before asking for the new value

### Requirement: backlog.* resolves from layered config with a forgiving per-key reader

ptp SHALL define exactly **two** scalar configuration parameters under a single `backlog` parent with the
JSON shape `{ "backlog": { "projectOwner": "<string>", "projectNumber": <integer> } }`, naming
respectively **which GitHub organization or user login owns the project board** and **which project
number that board is**. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`,
restating neither its layer list nor its precedence — the identical layers and precedence used to
resolve `codex.mode`, `review.*`, `roles.main`, and `parallel.*`.

**No configuration key SHALL name the transport.** The account and host the transport acts as SHALL be
resolved by the transport CLI's own authentication state and SHALL NOT be selected, overridden, or
mirrored by any ptp configuration key, so that no ptp-held value can silently disagree with the
credential actually in use.

**A key present in a configuration file that this schema does not define SHALL be ignored.** Resolution
SHALL read only the keys it defines; an undefined key SHALL be neither read, nor validated, nor reported
as an error, nor removed. Consequently a retired `backlog.*` key left in a user's file SHALL be inert,
and **no migration SHALL be required**.

Both keys SHALL default to **unset**.

A valid `backlog.projectOwner` SHALL be a JSON string that is non-empty after trimming and contains no
`/`, no internal whitespace, and no `://`. A valid `backlog.projectNumber` SHALL be a JSON number that is
an integer greater than or equal to 1.

**Trimming SHALL apply to the resolved value, not only to the validity test.** A valid
`backlog.projectOwner` SHALL resolve to its **trimmed** string, so a hand-edited `" acme "` resolves to
`acme` and never reaches a consumer with its surrounding whitespace intact. Validating a value after
trimming while resolving it untrimmed is explicitly NOT conformant.

**Each key SHALL be evaluated independently, per layer, with a forgiving posture.** A layer whose file is
missing or unreadable, is unparseable JSON, has a non-object root, has a `backlog` value that is not an
object, lacks a given key, or carries an invalid value for a given key SHALL be ignored **for that key**,
leaving the value established by the prior valid layer in force. An invalid value for one key SHALL NOT
discard that same layer's valid value for the other, and SHALL NOT reset an earlier layer's valid value
for that key. Resolution SHALL fall back to a key's default only when no layer supplies a valid value for
it. Resolution SHALL NOT throw and SHALL NOT stop the command over a configuration typo.

The set of values the `/ptp:config` editor may write SHALL be a subset of what these rules accept, so the
editor can never write a value the resolver would reject. The two surfaces SHALL remain complementary
rather than aligned: the editor is STRICT (interactive — it rejects an invalid value and re-prompts),
whereas the resolver is FORGIVING (non-interactive — it ignores the invalid layer and continues rather
than stopping).

The resolution contract SHALL be documented in the canonical GitHub-Projects transport skill that also
owns the preflight, and in the `README.md` Configuration section, which SHALL state each key, its type,
its default, the layered precedence owned by `ptp-workspace`, and the forgiving-reader posture.

#### Scenario: Defaults when no config is present

- **WHEN** no configuration layer exists, or no layer defines any `backlog.*` key
- **THEN** both keys resolve as unset and resolution proceeds without stopping

#### Scenario: Project value overrides global

- **WHEN** the global config sets `backlog.projectNumber` to `3` and the project config sets it to `7`
- **THEN** the resolved project number is `7`

#### Scenario: An undefined backlog key is ignored rather than read or reported

- **WHEN** a config layer carries a `backlog` key this schema does not define, alongside a valid
  `backlog.projectOwner`
- **THEN** the undefined key is not read, not validated, not reported as an error, and not removed, and
  the valid `backlog.projectOwner` resolves normally

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `backlog.projectOwner` to `acme` and the project config is
  unparseable, omits the key, or carries an invalid value (such as `""`, `3`, `true`, or `null`)
- **THEN** the invalid project layer is ignored for that key, the resolved owner is `acme`, and the
  command proceeds without stopping

#### Scenario: One invalid key does not discard the layer's other valid key

- **WHEN** the project config sets a valid `backlog.projectOwner` but an invalid `backlog.projectNumber`
  (such as `0`, `7.5`, or `"7"`)
- **THEN** the valid `backlog.projectOwner` from that layer is honored, only `backlog.projectNumber` is
  ignored, and any earlier layer's valid `backlog.projectNumber` remains in force

#### Scenario: A wrong-shape backlog parent is an ignored layer, not an error

- **WHEN** a config layer has a `backlog` value that is not an object (e.g. `"backlog": null`)
- **THEN** that layer is ignored for both keys, the prior layer's values or the defaults remain in
  force, and nothing throws or STOPs

#### Scenario: Surrounding whitespace is tolerated and stripped from the resolved value

- **WHEN** a config layer sets `backlog.projectOwner` to `" acme "`
- **THEN** the value is trimmed and resolves to `acme`, so no consumer ever receives a padded owner login

### Requirement: backlog.* completeness is a verdict its consumers must act on

Resolution SHALL apply a **completeness rule** to the **resolved combination** of the `backlog.*` values,
once, after per-key layered resolution — never per layer, because key-by-key precedence legitimately
allows the owner to come from one layer while the project number comes from another. The rule SHALL be:
the configuration is **complete** when `backlog.projectOwner` and `backlog.projectNumber` have both
resolved to valid values. **That SHALL be the whole rule**: no additional key-specific unactionability
condition SHALL ride alongside it, and no key outside the board identity SHALL be able to render a
resolved configuration unactionable.

The rule's output SHALL be a **verdict, not an action**: the resolved values, whether the configuration
is complete, and — when it is not — the names of the missing required keys.

**Two prohibitions SHALL bind the rule.** First, evaluating it SHALL NOT throw and SHALL NOT stop any
command: a backlog configuration SHALL never fail an unrelated command that happens to resolve config.
Second, an incomplete configuration SHALL NOT be silently proceeded past. A consuming command that finds
the configuration incomplete SHALL refuse non-silently and report the missing keys; it SHALL NOT warn and
continue, SHALL NOT perform a partial operation, SHALL NOT substitute a different board or identity, and
SHALL NOT read, create, or write a local backlog file in place of the configured board. Because a
resolver that never stops cannot itself refuse, this obligation SHALL bind the consuming commands rather
than the resolver.

**The local-file prohibition SHALL be stated concretely and SHALL NOT be treated as vacuous.** A file at
`openspec/backlog.json` may still exist in a host repository after the store moves to a board, so a
fallback to it remains available precisely where an implementer would reach for one. A silent fallback
would record a backlog locally while the user believes their board is the record, so the prohibition
SHALL take no exception and no override flag.

Because key-by-key precedence permits one layer to supply only part of the board identity and inherit the
rest, a configuration MAY be complete while naming a board the user did not intend. This consequence
SHALL be documented and SHALL NOT be enforced by whole-block precedence, which would diverge from how
every other ptp parameter resolves.

#### Scenario: Board identity present makes the configuration complete

- **WHEN** `backlog.projectOwner` and `backlog.projectNumber` both resolve to valid values
- **THEN** the verdict is complete, and no further condition can render it unactionable

#### Scenario: Missing board identity is incomplete and names the missing keys

- **WHEN** `backlog.projectOwner` or `backlog.projectNumber` fails to resolve to a valid value in any
  layer
- **THEN** the verdict is incomplete and it names the missing required keys

#### Scenario: A retired key cannot render a complete configuration unactionable

- **WHEN** both board-identity keys resolve to valid values while the file also carries a retired
  `backlog.*` key with any value at all
- **THEN** the verdict is complete, no flag is raised over the retired key, and no consumer refuses on
  its account

#### Scenario: Evaluating completeness never throws or stops a command

- **WHEN** the configuration is incomplete while any ptp command runs
- **THEN** evaluating the completeness rule neither throws nor STOPs the command, mirroring the
  forgiving-reader posture used for `codex.mode`, `review.*`, and `parallel.*`

#### Scenario: An incomplete configuration is never silently proceeded past

- **WHEN** a consuming command runs against an incomplete `backlog.*` configuration
- **THEN** it refuses non-silently and names the missing keys, and it does NOT warn and continue, does
  NOT perform a partial operation, does NOT substitute a different board or identity, and does NOT read,
  create, or write a local backlog file in place of the configured board

### Requirement: backlog.statusOptions resolves per status key from layered config

ptp SHALL define a configuration parameter `backlog.statusOptions` at JSON path
`["backlog","statusOptions"]`, sharing the existing `backlog` parent, whose value is a JSON **object**
naming, per entry status value, the board `Status` option name or names that carry it:

```json
{ "backlog": { "statusOptions": {
    "backlog": "Icebox",
    "in-progress": ["Doing", "WIP"],
    "done": "Shipped"
} } }
```

The **recognized** keys SHALL be exactly the **seven** entry status values, in the schema's canonical
order — `backlog`, `ready`, `in-progress`, `in-review`, `done`, `blocked`, `cancelled`. A key outside that
set SHALL be **ignored**, SHALL NOT be an error, and SHALL NOT add an eighth status. **`pending` SHALL NOT
be a recognized key**, the value having been split into `backlog` and `ready`; a configuration still
carrying it SHALL be ignored for that key exactly as any other unrecognized key is, without an error and
without being remapped onto either successor. The key SHALL default to **unset**, meaning the built-in
default option table in full.

A valid value for a recognized key SHALL be a JSON **string** that is non-empty after trimming, or a
JSON **array** whose elements are all strings and which, after trimming each element, dropping empty
elements, and dropping elements equal to an earlier element ignoring case, is **non-empty**. An empty
string, an empty array, an array of only empty or whitespace-only strings, an array containing a
non-string element, and any other type SHALL be **invalid**. Trimming SHALL apply to the **resolved**
value, not only to the validity test.

Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither its
layer list nor its precedence, overriding **key by key** — and, within this parameter, **status key by
status key**. A layer whose file is missing or unreadable, is
unparseable JSON, has a non-object root, has a non-object `backlog`, has a non-object `statusOptions`,
omits a given status key, or carries an invalid value for a given status key SHALL be ignored **for that
status key**, leaving the value established by the prior valid layer in force. An invalid value for one
status key SHALL NOT discard that same layer's valid values for the other status keys, and SHALL NOT
reset an earlier layer's valid value for that status key.

A status key for which no layer supplies a valid value SHALL resolve to **no override**, and the resolver
SHALL publish no entry for it — the resolver SHALL NOT substitute a default row, because the built-in
default table and the merge onto it belong to the backlog board contract, not to this resolution. The
effect SHALL nonetheless be that the status keeps **its own** built-in default row, and only that row,
once that merge is applied. The whole map SHALL NOT be discarded because one status key is invalid.
Resolution SHALL NOT throw and SHALL NOT stop the command over a configuration typo.

The set of values the `/ptp:config` editor may write SHALL be a subset of what these rules accept, so the
editor can never write a value the resolver would reject; the resolver additionally tolerates surrounding
whitespace, which only ever arises from a hand edit. The two surfaces SHALL remain complementary rather
than aligned: the editor is STRICT and the resolver is FORGIVING.

The resolution contract SHALL be documented in the canonical GitHub-Projects transport skill that owns the
other `backlog.*` keys, and in the `README.md` Configuration section, which SHALL state the key, its
shape, its default, the per-status-key precedence, and the forgiving-reader posture.

#### Scenario: Unset means the built-in default table

- **WHEN** no layer sets `backlog.statusOptions`
- **THEN** every one of the seven statuses resolves to its built-in default row

#### Scenario: One configured status leaves the other six at their defaults

- **WHEN** a layer sets only `{"done": "Shipped"}`
- **THEN** `done` resolves to `Shipped` and `backlog`, `ready`, `in-progress`, `in-review`, `blocked`, and
  `cancelled` each resolve to their own built-in default rows

#### Scenario: A configuration still naming pending is ignored, not remapped

- **WHEN** a layer sets `{"pending": "Todo"}`
- **THEN** the key is ignored as unrecognized, no error is raised, nothing throws or STOPs, and neither
  the `backlog` row nor the `ready` row is altered by it

#### Scenario: One invalid status key does not discard the layer's valid ones

- **WHEN** a layer sets a valid `done`, a valid `blocked`, and an invalid `ready` (such as `""`, `[]`,
  `3`, `true`, or `null`)
- **THEN** the valid `done` and `blocked` are honored, only `ready` is ignored, and any earlier layer's
  valid `ready` — otherwise `ready`'s own default row — remains in force

#### Scenario: An unrecognized map key is ignored rather than an error

- **WHEN** a layer's `statusOptions` object carries a key outside the seven status values, such as
  `"archived"` or `"Done"`
- **THEN** that key is ignored, no error is raised, nothing throws or STOPs, and the seven recognized keys
  resolve normally

#### Scenario: Names are trimmed and de-duplicated in the resolved value

- **WHEN** a layer sets `{"backlog": [" Icebox ", "icebox", "Someday"]}`
- **THEN** the resolved row is `Icebox`, `Someday` — trimmed, with the case-insensitive duplicate dropped
  and first-seen order preserved

#### Scenario: A wrong-shape statusOptions value is an ignored layer, not an error

- **WHEN** a config layer sets `"statusOptions"` to a non-object such as a string, an array, or `null`
- **THEN** that layer is ignored for all seven status keys, the prior layer's values or the defaults
  remain in force, and nothing throws or STOPs

### Requirement: A colliding resolved status-option table is unactionable

The **resolved status-option table** SHALL be the built-in default table with each status's row
**replaced** by that status's resolved override where one exists, and left at its default row where none
does. A configured row SHALL replace, never extend, its default row.

No **normalized** option name — trimmed and compared case-insensitively, the same normalization the read
already applies — SHALL appear on **two or more** rows of the resolved table. Where one does, the
configuration SHALL be **unactionable**, and a consuming command SHALL refuse **non-silently**, naming
`backlog.statusOptions`, the colliding option name, and **every** status claiming it. The collision SHALL
NOT be resolved by choosing one status, whether by declaration order, by canonical status order, or by any
other precedence, and SHALL NOT cause the configured map to be silently discarded in favor of the default
table.

The collision SHALL be evaluated on the **resolved** table, so a configured row colliding with an
**unconfigured default** row SHALL count. Two or more names on the **same** row that normalize identically
SHALL NOT be a collision; they SHALL be de-duplicated as the resolution rules require.

The rule SHALL be evaluated over all **seven** rows of the resolved table, the two rows introduced by the
status split included, so a configured row colliding with the default `Backlog` or `Ready` name SHALL be
caught exactly as one colliding with `Done` is.

Evaluating the collision SHALL NOT throw and SHALL NOT stop an unrelated command: as with completeness,
the rule's output SHALL be a **verdict**, and the refusal SHALL be the consuming command's obligation.

**That verdict SHALL be computed where the resolved table lives, and SHALL NOT be a field of the transport
skill's `backlog.*` completeness verdict.** A collision is a property of the **resolved** table, which
requires the built-in default table; the transport skill that owns the key deliberately does not hold that
table and SHALL publish only the validated per-status **overrides**. The canonical backlog board-contract
skill SHALL therefore merge the overrides onto the default table, evaluate the collision, and expose it at
its own configuration gate.

The refusal SHALL be raised at the same configuration gate as the incompleteness and invalid-server
refusals — before the capability preflight and before any board call — because it is decidable from
configuration alone. It SHALL NOT be reported as a board-document problem code.

#### Scenario: A configured row colliding with a default row refuses

- **WHEN** `backlog.statusOptions` sets `{"ready": "Done"}` and `done` is left unconfigured
- **THEN** the configuration is unactionable, the consuming command refuses non-silently naming
  `backlog.statusOptions`, the colliding name `Done`, and both `ready` and `done`, and no board call is
  made

#### Scenario: A collision against one of the split rows is caught

- **WHEN** `backlog.statusOptions` sets `{"in-review": "Ready"}` and `ready` is left unconfigured
- **THEN** the configuration is unactionable and the refusal names `Ready` and both `in-review` and
  `ready`

#### Scenario: Duplicates within one row are not a collision

- **WHEN** `backlog.statusOptions` sets `{"backlog": ["Icebox", "icebox", "ICEBOX"]}`
- **THEN** the row normalizes to the single name `Icebox`, no collision is reported, and the configuration
  is actionable

#### Scenario: The collision refusal precedes the preflight

- **WHEN** a consuming command runs against a configuration whose resolved table collides
- **THEN** it refuses before running the capability preflight and before any board call, and the refusal
  names the configuration key rather than raising a board-document problem code

### Requirement: backlog.statusOptions value selection in the interactive editor

The `/ptp:config` command SHALL treat `backlog.statusOptions` as a **map**-kind parameter whose members
are the **seven** entry status values in the schema's canonical order — `backlog`, `ready`, `in-progress`,
`in-review`, `done`, `blocked`, `cancelled` — each declaring its built-in default row. `backlog.statusOptions`
SHALL remain a **single** registry entry, so the parameter count the command reports SHALL NOT change.

After the user selects the parameter, the command SHALL present a **member-selection** menu of those
seven statuses, each shown with its current or default row, and SHALL then edit the single JSON path
`["backlog","statusOptions",<selected status>]`. **Exactly one** status row SHALL be written per
invocation.

The row's value SHALL be entered as a **comma-separated** list of option names. The command SHALL
**accept** a value that, after splitting on commas and trimming each element, yields at least one element
with every element non-empty; it SHALL normalize the row by dropping elements equal to an earlier element
ignoring case, preserving first-seen order. It SHALL **reject and re-prompt** — never writing the value —
on empty or whitespace-only input, on any empty element arising from a leading, trailing, or doubled
comma, and on a row that **would collide** with another row of the resolved table, the rejection naming
the colliding option name and the other status. The editor's collision check SHALL be evaluated against
the **target layer merged onto the default table** and SHALL cover all seven rows; the specification SHALL
state the residual plainly: a **cross-layer** collision can still arise, and it is the consuming command's
refusal that covers it.

A **one-name** row SHALL be written as a JSON **string** and a **multi-name** row as a JSON **array of
strings**. The idempotency no-op check SHALL compare the **normalized row** rather than the raw JSON, so
re-entering a single name over a stored one-element array SHALL report a no-op and leave the stored form
unchanged.

`backlog.statusOptions` SHALL reuse the existing `backlog` parent shape-validation rule and add a **second
level** of the same rule for `statusOptions`: when `backlog` is present but is not a JSON object, or when
`backlog.statusOptions` is present but is not a JSON object, the command SHALL STOP and report WITHOUT
overwriting. When either parent is absent it SHALL be created as `{}` on write, in the same manner as the
existing parents. Writing one status row SHALL preserve every sibling status row, every sibling
`backlog.*` key, and every other key in the file — a stored row for an **unrecognized** status such as a
leftover `pending` included, unrecognized keys being preserved as data and never rewritten or removed by
the editor.

At the point of selection the editor SHALL state three things: that leaving the key unset means the
built-in default table; that **returning a row to its default requires deleting that key by hand**,
because the editor writes values and never removes them — the same limitation `codex.model`,
`codex.reasoningEffort`, and `backlog.mcpServer` already carry, and re-typing the default row's names is
equivalent in effect; and that an option name **containing a comma** cannot be entered here and must be
hand-edited into the config file, which the forgiving resolver accepts.

The parameter SHALL be added to every enumeration in `skills/ptp-config/SKILL.md` and `commands/config.md`
that lists parameters, so that no enumeration lists a different set from another, and every enumeration of
its **members** SHALL list the same seven statuses in the same canonical order.

#### Scenario: A member menu of seven precedes value entry

- **WHEN** the user selects `backlog.statusOptions`
- **THEN** the command presents a menu of the seven statuses in canonical order, each with its current or
  default row, and edits only the selected status's key

#### Scenario: A single name is written as a string

- **WHEN** the user selects the `done` member and enters `Shipped`
- **THEN** the value `"Shipped"` is written as a JSON string at `["backlog","statusOptions","done"]`

#### Scenario: Several names are written as an array

- **WHEN** the user selects the `cancelled` member and enters `Dropped, Won't do`
- **THEN** the value `["Dropped", "Won't do"]` is written as a JSON array of strings at
  `["backlog","statusOptions","cancelled"]`

#### Scenario: A split-successor row is editable like any other

- **WHEN** the user selects the `ready` member and enters `Next up`
- **THEN** the value `"Next up"` is written at `["backlog","statusOptions","ready"]` and every sibling row
  is preserved

#### Scenario: An empty element from a doubled comma is rejected

- **WHEN** the user enters `Doing,,WIP`, a value ending in a comma, or an empty or whitespace-only value
- **THEN** the input is rejected and re-prompted, and nothing is written to the target file

#### Scenario: A row that would collide is rejected before it is written

- **WHEN** the user sets the `in-review` row to `Ready` while the `ready` row resolves to `ready`, `Ready`
- **THEN** the input is rejected and re-prompted, naming the colliding option name and the status already
  claiming it, and nothing is written to the target file

#### Scenario: Re-entering an equivalent row reports a no-op

- **WHEN** the stored `backlog` row is `["Icebox"]` and the user enters `Icebox`
- **THEN** the command reports that the value is already set, makes no change, and leaves the stored array
  form as it is

#### Scenario: A wrong-shape statusOptions parent stops the write

- **WHEN** the target file has a `backlog.statusOptions` value that is not an object (for example
  `"statusOptions": "Todo"` or `"statusOptions": null`)
- **THEN** the command STOPs and reports, and the file is not overwritten

#### Scenario: Missing parents are created at both levels

- **WHEN** the target file parses as a JSON object and has no `backlog` key
- **THEN** the write creates `backlog` as an object containing a `statusOptions` object containing only
  the selected status row, and every pre-existing key in the file is preserved unchanged

#### Scenario: Writing one row preserves its siblings, recognized or not

- **WHEN** the user writes the `blocked` row into a file that already sets a `done` row, a leftover
  `pending` row, and a `backlog.projectNumber`
- **THEN** the written file contains all three status rows under a single `statusOptions` object, the
  pre-existing rows — the unrecognized `pending` included — and `backlog.projectNumber` are unchanged, and
  every other key is preserved

### Requirement: Workspace config target in the interactive editor

The `/ptp:config` command SHALL offer a **third** write target, **Workspace**, operating on
`<workspace-root>/.claude/ptp/config.json`. Its root SHALL be resolved through the `ptp-workspace`
skill and SHALL NOT be derived from `git rev-parse --show-toplevel`. The **project** target's own
resolution SHALL be unchanged — `git rev-parse --show-toplevel`, falling back to the current working
directory with the fallback noted when not inside a git repository.

The workspace entry SHALL be offered **only when its resolved config-file path differs from the
project target's resolved config-file path**, the two compared as absolute normalized paths under the
platform's own path-equality semantics. When the two paths denote the same file the command SHALL
offer exactly the two targets it offers without this change and SHALL state that the workspace root
coincides with the project root, so that **no two menu entries ever resolve to the same file**. When
the resolver reports no workspace root, or fails, the command SHALL omit the workspace entry, note
the reason, and SHALL NOT stop: menu construction is forgiving, and the editor's strict posture binds
the values it writes, not the targets it discovers. No separate rule SHALL be stated for running
outside a git repository; that case SHALL be covered by the omission clause immediately above,
because the resolution reports no workspace root there and so yields no path to compare.

After resolution the command SHALL display the selected target's absolute path before editing. The
command SHALL remain read-only with respect to git, the workspace resolution included.

The three-entry target menu SHALL be read as the editor's enumeration of its own **write
destinations**, not as a statement of the layered configuration contract: its order SHALL be menu
order, it SHALL state no precedence, override, or merge rule, and anything about how a value is
**resolved** SHALL cite the contract's sole owner. Naming the file each target writes SHALL therefore
not constitute restating the layer list, and the reader-side change that takes ownership of that
contract SHALL leave these write-target bullets untouched.

#### Scenario: A distinct workspace root offers a third target

- **WHEN** the resolver yields a workspace root whose config path differs from the repository root's
- **THEN** the target menu offers user/global, project, and workspace, and selecting workspace
  operates on `<workspace-root>/.claude/ptp/config.json`, whose absolute path is displayed

#### Scenario: A workspace root equal to the repository root offers two targets

- **WHEN** the resolved workspace config path and the project config path denote the same file
- **THEN** the menu offers only user/global and project, and the command states that the workspace
  root coincides with the project root rather than presenting one file under two labels

#### Scenario: Outside a git repository no workspace target is offered

- **WHEN** the command runs outside a git repository
- **THEN** the project target falls back to `<cwd>/.claude/ptp/config.json` with the fallback noted,
  and no workspace entry is offered — the resolution reports no workspace root there, so the entry is
  omitted with the reason noted by the same clause any failed resolution takes, not by a rule of its own

#### Scenario: An unresolvable workspace root is noted, not fatal

- **WHEN** the `ptp-workspace` resolution reports no workspace root or fails
- **THEN** the workspace entry is omitted with the reason noted, the remaining targets stay
  selectable, and the command does not stop

### Requirement: Every editor rule applies to the workspace target unchanged

Every rule of the editor SHALL apply to the workspace target unchanged. The parameter registry and
its menu, the member-selection step, the current-value read, the per-kind value validation, the
parent-shape STOP rules, the single-key safe merge-write that preserves every other key,
parent-directory creation, the idempotency no-op report, and the result report SHALL operate on the
**resolved target path** and SHALL NOT branch on which target was selected. No
parameter SHALL be added, removed, or restricted for the workspace target, and no per-target
parameter subset SHALL exist.

The `backlog.statusOptions` collision check SHALL remain **single-layer** — evaluated against the
selected target file merged onto the built-in default table — and SHALL read no other configuration
layer, whichever of the three targets is selected. Its stated residual, a cross-layer collision
caught by the consuming command's configuration gate, SHALL widen to the three layers without moving
to a different owner.

That rule's statement in `skills/ptp-config/SKILL.md` SHALL be made **entirely by this change**: both
the per-target clause and the pluralization of the singular sentence "Do not read the other config
layer." (the sentence spanning `:565-566`, the phrase on `:566`) SHALL be this change's, because that
sentence names no layer path and no precedence — so the layered-configuration contract's sole-owner
rule does not reach it — and because it is a rule of the **editor's** collision check, which this
requirement owns. The change that takes the configuration reader from two layers to three SHALL leave
that sentence byte-identical, and SHALL own instead the same file's reader-side cross-reference at
`:202-203`, which this change SHALL NOT edit. Exactly one change SHALL instruct each of those two
edits, so that neither is applied twice nor has its verification defeated by the other change having
already applied it.

The editor SHALL remain **strict** (an invalid value is rejected and re-prompted, never written)
while the configuration reader remains **forgiving**; this change SHALL align neither to the other.

#### Scenario: A malformed workspace file stops the write

- **WHEN** the workspace target is selected and its file exists but does not parse as JSON, or its
  root is not an object, or the selected parameter's parent is present but not an object
- **THEN** the command STOPs and reports without overwriting, exactly as it does for the project target

#### Scenario: Missing workspace file and directory are created

- **WHEN** the workspace target is selected and neither the file nor its parent directory exists
- **THEN** the directory is created, the file is written containing only the chosen parameter, and the
  absolute path is reported

#### Scenario: telemetry.root stays repository-relative under the workspace target

- **WHEN** the user opens the parameter menu with the workspace target selected
- **THEN** no `telemetry.root` parameter is offered, and the menu lists the same parameters as under
  the project target

#### Scenario: The status-option collision check reads only the selected target

- **WHEN** the user edits a `backlog.statusOptions` row with the workspace target selected
- **THEN** the collision check is evaluated against the workspace file merged onto the default table
  only, and neither the repository-root nor the global layer is read

#### Scenario: Each of the two stale sentences has exactly one owning change

- **WHEN** this change's tasks are applied to `skills/ptp-config/SKILL.md`
- **THEN** the singular "Do not read the other config layer." at `:565-566` is pluralized here and by
  no other change, while the reader-side cross-reference at `:202-203` is left exactly as the reader
  change left it, so neither sentence is edited by two changes

### Requirement: The current-value display names the layer whose value is effective

The authoritative current value SHALL be read from the **selected target file alone**, and that read
SHALL remain the sole place a malformed or wrong-shape file ends the command. The display SHALL name
the selected target and its absolute path.

The command SHALL additionally show a **display-only** provenance line naming the layer whose value
is effective at read time under the layered configuration contract owned by `ptp-workspace`,
restating neither its layer list nor its precedence and naming the layer by that contract's own
provenance label, whenever that layer is **not** the selected target. When the selected target
supplies the effective value, no provenance line SHALL be shown. For a `map`-kind parameter
provenance SHALL be evaluated at the effective path, so the answer is per member.

The provenance read SHALL be forgiving: a missing, unparseable, wrong-shape, or invalid non-target
layer SHALL contribute nothing, SHALL NOT be reported as an error, and SHALL NOT stop the command.

The provenance line SHALL NOT change what is written, and the idempotency check SHALL continue to
compare the **selected target file's own stored value** with the chosen value — never the effective
value — so that writing a value into a target that does not carry it is a write, not a no-op.

#### Scenario: Editing a shadowed layer names the layer that wins

- **WHEN** the user selects the global target for a key that the workspace layer also sets
- **THEN** the current value from the global file is shown, and a provenance line names the workspace
  layer as the one effective at read time

#### Scenario: Editing the effective layer shows no provenance line

- **WHEN** the selected target is the layer that supplies the effective value
- **THEN** the current value is shown with no provenance line

#### Scenario: An unreadable non-target layer is skipped silently

- **WHEN** a layer other than the selected target is missing, unparseable, or wrong-shaped
- **THEN** it contributes nothing to the provenance line, no error or warning about it is emitted, and
  the command proceeds to value selection

#### Scenario: A shadowed target still performs a real write

- **WHEN** the user writes a value into the selected target that equals the effective value supplied by
  another layer, and the selected target does not already store that value
- **THEN** the value is written to the selected target and reported as written, not reported as a no-op

### Requirement: review.autoRecutOnBudgetExceeded configuration key

The system SHALL provide a boolean configuration key `review.autoRecutOnBudgetExceeded`, defaulting
to `true`, editable through `/ptp:config`'s registry using the same layered write contract as every
other parameter (target selection, safe merge-write, preservation of sibling keys under the shared
`review` parent). The editor SHALL write only a JSON boolean (`true` or `false`), never a string, and
SHALL STOP without overwriting when the `review` parent key is present but is not a JSON object.

#### Scenario: Writing true

- **WHEN** the user selects `on (true)` for "Auto re-cut on plan-review budget halt"
- **THEN** the target file's `review.autoRecutOnBudgetExceeded` key is set to the JSON boolean `true`,
  and every other key in the file (including sibling `review.*` keys) is preserved unchanged

#### Scenario: Malformed review parent refuses the write

- **WHEN** the target file's `review` key is present but is not a JSON object (e.g. `"review": "x"`)
- **THEN** the command STOPs, reports the malformed parent, and does not overwrite the file

#### Scenario: The menu and the unset display show the new default

- **WHEN** the user picks this key in `/ptp:config` and the target file does not set it
- **THEN** the current value reads `unset (default: true)`, and `on (true)` is the option marked as the default

### Requirement: The top-level tdd configuration key

The system SHALL provide a **top-level** configuration key `tdd` at JSON path `["tdd"]` — the
registry's first single-segment scalar key, sitting directly on the config root rather than under a
parent object — whose value is one of the two strings `advisory` or `mandatory`, defaulting to
`advisory`. It SHALL be editable through `/ptp:config`'s registry (label "TDD enforcement", kind
`enum`) using the same layered write contract as every other parameter: target selection, the safe
merge-write that preserves every other key, the idempotency no-op report, and the result report, all
unchanged.

Because `tdd` has **no parent object**, the editor SHALL add no parent-shape STOP rule and no
parent-creation clause for it: a non-object root is already a STOP, and the value is set on the root
object directly. The editor SHALL write only one of the two enum strings, verbatim and lowercase,
and SHALL NOT write any value outside that set — the value comes from the enum menu, never from
free-form input.

Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating
neither its layer list nor its precedence, and SHALL be **forgiving**: a layer whose file is missing,
is unparseable JSON, has a non-object root, lacks the key, or carries an unrecognized value (any
string other than the two canonical values after trimming, or a wrong type such as a number, boolean,
`null`, array, or object) SHALL be ignored for that key, leaving the value an earlier valid layer
resolved. A valid value SHALL resolve to its trimmed, lowercase form. Resolution SHALL fall back to
`advisory` only when no layer supplies a valid value, SHALL NOT throw, and SHALL NOT stop the command
over a configuration typo. The set of values the editor may write SHALL be a subset of what the
resolver accepts, so the editor can never write a value the resolver would reject; the two surfaces
stay complementary — the editor is STRICT, the resolver FORGIVING.

The key's owner in `ptp-workspace`'s *This contract owns no key's validity rule* list SHALL be
`ptp-test-driven-development`, so the merge contract's one-owner-per-key invariant holds.

**This key SHALL be resolve-only in this change: no apply gate, review loop, reviewer, or planner
SHALL consume or act on the resolved value.** Every ptp command SHALL behave identically to its
behavior before this key existed, for every configured value including an unset one. The `README`
Configuration row, the `/ptp:config` value-selection subsection, and this requirement SHALL each
state that the key is not yet consumed, so no reader concludes that setting it changes behavior today.

#### Scenario: Writing mandatory

- **WHEN** the user selects `mandatory` for "TDD enforcement"
- **THEN** `"mandatory"` is written as a JSON string at `["tdd"]` on the config root, and every other
  key in the file is preserved unchanged

#### Scenario: Only the two enum values are offered and written

- **WHEN** the user reaches `tdd` value selection
- **THEN** the only selectable values are `advisory` and `mandatory`, each shown with a one-line
  description, and the value written is exactly the selected lowercase string

#### Scenario: Default is advisory when no config is present

- **WHEN** no configuration layer exists, or no layer defines `tdd`
- **THEN** the resolved value is `advisory` and resolution proceeds without stopping

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `tdd` to `mandatory` and the project config is unparseable,
  omits the key, or carries an unrecognized value (such as `"strict"`, `"Mandatory"`, `2`, `true`, or
  `null`)
- **THEN** the invalid project layer is ignored, the resolved value is `mandatory`, and the command
  proceeds without stopping

#### Scenario: No valid value anywhere defaults to advisory

- **WHEN** no layer supplies a valid `tdd` value
- **THEN** the resolved value is `advisory` and the command proceeds without stopping, mirroring the
  forgiving-reader posture used for `codex.mode` and `review.minSeverity`

#### Scenario: Resolving the value changes no behavior in this change

- **WHEN** `tdd` is set to `advisory` or `mandatory`, or left unset, and any ptp apply gate, review
  loop, or planner runs
- **THEN** its behavior is identical to what it would be before this key existed, because no consumer
  reads the resolved value in this change

### Requirement: The top-level tdd-plugin configuration key

The system SHALL provide a **top-level** configuration key `tdd-plugin` at JSON path `["tdd-plugin"]`
— a single-segment scalar key sitting directly on the config root rather than under a parent object,
a **sibling** of `tdd` — whose value is one of the two strings `superpowers` or `ptp`, defaulting to
`ptp`. It SHALL be editable through `/ptp:config`'s registry (label "TDD skill plugin", kind `enum`)
using the same layered write contract as every other parameter: target selection, the safe
merge-write that preserves every other key, the idempotency no-op report, and the result report, all
unchanged. Adding `tdd-plugin` SHALL leave `tdd` — its `advisory`/`mandatory` values, its default, and
every caller — completely unchanged.

Because `tdd-plugin` has **no parent object**, the editor SHALL add no parent-shape STOP rule and no
parent-creation clause for it: a non-object root is already a STOP, and the value is set on the root
object directly. The editor SHALL write only one of the two enum strings, verbatim and lowercase, and
SHALL NOT write any value outside that set — the value comes from the enum menu, never from free-form
input.

Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither
its layer list nor its precedence, and SHALL be **forgiving**: a layer whose file is missing, is
unparseable JSON, has a non-object root, lacks the key, or carries an unrecognized value (any string
other than the two canonical values after trimming, or a wrong type such as a number, boolean, `null`,
array, or object) SHALL be ignored for that key, leaving the value an earlier valid layer resolved. A
valid value SHALL resolve to its trimmed, lowercase form. Resolution SHALL fall back to `ptp` only
when no layer supplies a valid value, SHALL NOT throw, and SHALL NOT stop the command over a
configuration typo. The set of values the editor may write SHALL be a subset of what the resolver
accepts, so the editor can never write a value the resolver would reject; the two surfaces stay
complementary — the editor is STRICT, the resolver FORGIVING.

The key's owner in `ptp-workspace`'s *This contract owns no key's validity rule* list SHALL be
`ptp-skill-contract`, so the merge contract's one-owner-per-key invariant holds.

The value SHALL be **resolved once in the outer session**, at the same slot where `roles.main` is
resolved (`skills/ptp-run-at-model/SKILL.md` step 4, "Resolve the main agent") — earlier than any
subagent spawn or Codex shell-out. That resolution SHALL be a pure config read: it SHALL spawn
nothing, run no git, and never STOP on a configuration typo, exactly as the `roles.main` resolution in
the same slot does. It SHALL NOT alter the resolution of any other key already
resolved in that slot.

**This key SHALL be resolve-only in this change: no apply gate, review loop, reviewer, planner, prompt
surface, or Codex shell-out SHALL consume or act on the resolved value.** Every ptp command SHALL
behave identically to its behavior before this key existed, for every configured value including an
unset one. The `README` Configuration row, the `/ptp:config` value-selection subsection, and this
requirement SHALL each state that the key is not yet consumed, so no reader concludes that setting it
changes behavior today.

#### Scenario: Writing superpowers

- **WHEN** the user selects `superpowers` for "TDD skill plugin"
- **THEN** `"superpowers"` is written as a JSON string at `["tdd-plugin"]` on the config root, and
  every other key in the file — including a sibling `tdd` value — is preserved unchanged

#### Scenario: Only the two enum values are offered and written

- **WHEN** the user reaches `tdd-plugin` value selection
- **THEN** the only selectable values are `superpowers` and `ptp`, each shown with a one-line
  description, and the value written is exactly the selected lowercase string

#### Scenario: Default is ptp when no config is present

- **WHEN** no configuration layer exists, or no layer defines `tdd-plugin`
- **THEN** the resolved value is `ptp` and resolution proceeds without stopping

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `tdd-plugin` to `superpowers` and the project config is
  unparseable, omits the key, or carries an unrecognized value (such as `"sp"`, `"Superpowers"`, `2`,
  `true`, or `null`)
- **THEN** the invalid project layer is ignored, the resolved value is `superpowers`, and the command
  proceeds without stopping

#### Scenario: No valid value anywhere defaults to ptp

- **WHEN** no layer supplies a valid `tdd-plugin` value
- **THEN** the resolved value is `ptp` and the command proceeds without stopping, mirroring the
  forgiving-reader posture used for `codex.mode` and `tdd`

#### Scenario: The value is resolved once in the outer session at the main-agent slot

- **WHEN** the outer session reaches `ptp-run-at-model` step 4, where `roles.main` is resolved
- **THEN** `tdd-plugin` is resolved once there as a pure, forgiving config read that spawns nothing
  and STOPs on nothing, before any subagent spawn or Codex shell-out, and every other
  resolution in that slot is unaffected

#### Scenario: Resolving the value changes no behavior in this change

- **WHEN** `tdd-plugin` is set to `superpowers` or `ptp`, or left unset, and any ptp apply gate,
  review loop, planner, or main run runs
- **THEN** its behavior is identical to what it would be before this key existed, because no consumer
  reads the resolved value in this change

### Requirement: The parameter registry carries per-family model entries

The `/ptp:config` parameter registry SHALL carry ten `string`-kind parameters, one Claude entry and
one Codex entry for each of the families `analyze`, `prompt`, `brainstorm`, `plan-review` and
`apply-review`:

- `models.<family>` at `["models","<family>"]`, default `opus.high`, shown as `scored per task` for `prompt` and `brainstorm`.
- `codex.<family>` at `["codex","<family>"]`, default `gpt-6-astra--high`.

Each entry SHALL appear in the parameter menu by its label and
SHALL be settable in the User, Project and Workspace targets under the existing target rules.

The editor SHALL trim the input and validate it by reference, never by a copied or altered rule:

- A `models.<family>` value SHALL satisfy the `model:` token grammar and validation owned by
  `skills/ptp-run-at-model/SKILL.md`, applied to the bare value with no prefix.
- A `codex.<family>` value SHALL satisfy the grammar and validation owned by
  `skills/ptp-run-at-model/references/codex-model-token.md`, applied to the bare value with no prefix.

An invalid value SHALL be rejected and re-prompted, and never written.  A valid value SHALL be written
as a JSON string.

The `models` parent SHALL follow the existing parent rules.  When `models` is present but is not a
JSON object, the command SHALL STOP without overwriting.  When absent, it SHALL be created as an
empty object on write.  A `codex.<family>` entry SHALL fall under the existing `codex` parent rule.
Writing one SHALL preserve every sibling `codex` member.

The skill SHALL define each family's commands:

- `analyze`: `/ptp:analyze`.
- `prompt`: `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`, `/ptp:prompt-full`, `/ptp:prompt-fix-full`, `/ptp:prompt-write`, `/ptp:prompt-write-to-backlog`, `/ptp:learn`.
- `brainstorm`: `/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:brainstorm-full`,
  `/ptp:review-brainstorm`, `/ptp:review-brainstorm-full`.
- `plan-review`: `/ptp:review-plan`, `/ptp:review-plan-loop`, `/ptp:review-plan-full`.
- `apply-review`: `/ptp:review`, `/ptp:review-loop`, `/ptp:review-full`, and the review step inside
  `/ptp:full-apply`.

At selection, the editor SHALL state that a `models.<family>` entry is read by that family's commands, per `skills/ptp-run-at-model/references/family-default-target.md`.

#### Scenario: A valid Claude family entry is written

- **WHEN** the user selects `models.analyze` and enters ` sonnet.medium `
- **THEN** the string `"sonnet.medium"` is written at `["models","analyze"]` and every other key is preserved

#### Scenario: An invalid Claude family entry is rejected

- **WHEN** the user enters `opus`, `gpt.high`, `opus.max` or `model:opus.high` for a `models.*` entry
- **THEN** the value is rejected and re-prompted, and nothing is written

#### Scenario: A valid Codex family entry coexists with the tier objects

- **WHEN** the target file holds `{"codex":{"judgment":{"model":"x"}}}` and the user sets
  `codex.plan-review` to `gpt-6-astra--medium`
- **THEN** `"gpt-6-astra--medium"` is written at `["codex","plan-review"]`, and `codex.judgment` is unchanged

#### Scenario: An invalid Codex family entry is rejected

- **WHEN** the user enters `gpt-6-astra`, `--high`, `gpt-6-astra--max` or `gpt-6-astra.high` for a `codex.<family>` entry
- **THEN** the value is rejected and re-prompted, and nothing is written

#### Scenario: A non-object models parent stops the command

- **WHEN** the target file contains `{"models":"opus.high"}` and a `models.*` entry is selected
- **THEN** the command STOPs and reports, and the file is left unchanged

#### Scenario: An unset family entry shows its built-in default

- **WHEN** `codex.brainstorm` is absent from the selected target
- **THEN** the current value displays as `unset (default: "gpt-6-astra--high")`

#### Scenario: An unset prompt entry shows that the target is scored

- **WHEN** `models.prompt` is absent from the selected target
- **THEN** the current value displays as `unset (default: "scored per task")`, and that text is never written

#### Scenario: An unset brainstorm entry shows that the target is scored

- **WHEN** `models.brainstorm` is absent from the selected target
- **THEN** the current value displays as `unset (default: "scored per task")`, and that text is never written

### Requirement: The config editor does not call the Codex family entries unread

Because the Codex lookup chain owned by `ptp-codex-mode` reads them, the `/ptp:config` editor SHALL NOT state that the `codex.<family>` entries are read by no command.  For those five entries this SHALL take precedence over the no-reader statement of *The parameter registry carries per-family model entries*.

#### Scenario: Selecting a Codex family entry shows no unread notice

- **WHEN** the user selects `codex.apply-review` in `/ptp:config`
- **THEN** the editor does not state that no command reads the entry

### Requirement: The parameter registry carries the brainstorm scout model entry

The `ptp-config` registry SHALL carry `models.brainstorm-scout` at `["models","brainstorm-scout"]`,
kind `string`, default `sonnet.medium`, validated by the `model:` token grammar like every `models.*`
entry and covered by the `models` parent-shape STOP. It SHALL NOT be a command family and SHALL have
no `codex.*` twin; the editor SHALL state that the scout pre-step in `ptp-run-at-model` reads it.

#### Scenario: A valid scout model is written

- **WHEN** the user selects `models.brainstorm-scout` and enters `haiku.low`
- **THEN** the target file holds `"models": { "brainstorm-scout": "haiku.low" }` and sibling members are preserved

#### Scenario: An invalid scout model is refused

- **WHEN** the user enters `sonnet` for `models.brainstorm-scout`
- **THEN** the editor rejects it, re-prompts, and writes nothing

### Requirement: The parameter registry carries the brainstorm.scout gate entry

The `ptp-config` registry SHALL carry `brainstorm.scout` at `["brainstorm","scout"]`, kind `enum`,
values `off` and `on`, default `off`, directly before `epic-id-generator`. A `brainstorm` parent that exists but is not
a JSON object SHALL STOP the write with the file unchanged; an absent parent SHALL be created on
write. Only `off` or `on` SHALL ever be written, and the editor SHALL state that the scout gate in
`ptp-run-at-model` reads the key.

#### Scenario: The gate is turned on

- **WHEN** the user selects `brainstorm.scout` and chooses `on`
- **THEN** the target file holds `"brainstorm": { "scout": "on" }` and every other member is preserved

#### Scenario: A non-object parent stops the write

- **WHEN** the target file holds `{"brainstorm":"on"}` and the user selects `brainstorm.scout`
- **THEN** the editor STOPs, reports the shape, and leaves the file unchanged

### Requirement: The top-level epic-id-generator configuration key

The `ptp-config` registry SHALL carry `epic-id-generator` as entry 34, a **top-level** key at JSON path `["epic-id-generator"]`, label "Epic id generator", kind `enum`, values `self` and `github`, default `self`.  It SHALL be a sibling of `tdd-plugin` with no parent object, so the editor SHALL add no parent-shape STOP rule and no parent-creation clause for it.

The editor SHALL write only `self` or `github`, verbatim and lowercase, from the enum menu and never from free-form input.  Its value subsection SHALL state that the epic allocator reads the key: `self` allocates from the local scan, and `github` claims the number on the git remote.

Validity SHALL be owned by `ptp-change-selector` §4, and `ptp-workspace`'s *This contract owns no key's validity rule* list SHALL name that owner.  Resolution SHALL follow the layered contract owned by `ptp-workspace`: a missing or invalid value is skipped for that layer only, `self` applies when no layer is valid, and nothing STOPs.

#### Scenario: Writing github

- **WHEN** the user selects "Epic id generator" and chooses `github`
- **THEN** `"github"` is written as a JSON string at `["epic-id-generator"]` on the config root, and every other key is preserved

#### Scenario: Only the two enum values are offered

- **WHEN** the user reaches `epic-id-generator` value selection
- **THEN** the only selectable values are `self` and `github`, each with a one-line description

### Requirement: The top-level learning-mode configuration key

The `ptp-config` registry SHALL carry `learning-mode` as entry 35, directly after `epic-id-generator`.  It SHALL be a **top-level** key at JSON path `["learning-mode"]`, label "Learning mode", kind `enum`, with values in the menu order `off`, `learn-only`, `learn-and-suggest`, `learn-and-use`, and default `off`.  The parameter-menu prose SHALL state that the registry holds thirty-six entries, and the step-2 menu SHALL list it as line 35.

It SHALL have no parent object.  The editor SHALL add no parent-shape STOP rule and no parent-creation clause for it, and the step-5 list of top-level keys SHALL name it.

The editor SHALL write only one of the four values, verbatim and lowercase, from the enum menu and never from free-form input.  The error table SHALL record that a selection outside the four values is not offered, and the hard rules SHALL forbid writing an out-of-enum value for `learning-mode`.

Its value subsection SHALL state that `ptp-learn` reads the key, that `off` is the default and learning is opt-in, and that every value except `off` records lessons.  It SHALL recommend the User target, the global layer, for learning across all repos, and SHALL state that a repo can opt out by setting `off` at its own layer.

Validity and resolution SHALL stay with `ptp-learn` under the layered contract owned by `ptp-workspace`.  The editor SHALL own only the value's selection and writing.

#### Scenario: Writing learn-only

- **WHEN** the user selects "Learning mode" and chooses `learn-only`
- **THEN** `"learn-only"` is written as a JSON string at `["learning-mode"]` on the config root, and every other key is preserved

#### Scenario: Only the four enum values are offered, off first

- **WHEN** the user reaches `learning-mode` value selection
- **THEN** the only selectable values are `off`, `learn-only`, `learn-and-suggest` and `learn-and-use`, in that order, each with a one-line description, and `off` is marked as the default

#### Scenario: An unset key shows the off default

- **WHEN** the selected target file does not define `learning-mode`
- **THEN** the current-value display reads `Current value: unset (default: "off")`

#### Scenario: The opt-in scope is stated at selection

- **WHEN** the user reaches `learning-mode` value selection
- **THEN** the editor states that `ptp-learn` reads the key, recommends the User target for learning across all repos, and says a repo can opt out by setting `off` at its own layer

### Requirement: review.maxIterations value selection is positive-integer-validated over the built-in default

The `/ptp:config` command SHALL treat `review.maxIterations` as an integer-kind parameter. When the
user selects it, the command SHALL prompt for an integer value and SHALL accept only a positive
integer (`>= 1`). On any input that is not a positive integer — a non-numeric value, a non-integer
such as `5.5`, a string such as `"5"`, or a non-positive integer such as `0` or `-1` — the command
SHALL reject the input and re-prompt rather than writing it. The command SHALL NOT write a value
that fails this validation. The integer value written SHALL be a JSON number (not a string). The
default presented when the key is unset SHALL be `1`.

This validity rule is the SAME rule the slice-01 review-loop resolver uses to decide whether a
configured `review.maxIterations` is honored (positive integer `>= 1`), so the editor never writes a
value the resolver would silently reject. The relationship is complementary: the editor is STRICT
(interactive — it rejects and re-prompts on an invalid value), whereas the resolver is FORGIVING
(non-interactive — it ignores the invalid layer and continues layered resolution rather than
stopping, defaulting to `1` only when no layer supplies a valid value).

#### Scenario: Only a positive integer is accepted and written

- **WHEN** the user reaches `review.maxIterations` value selection and enters a positive integer
  such as `8`
- **THEN** the value `8` is written to the file as a JSON number at `["review","maxIterations"]`

#### Scenario: Non-positive-integer input is rejected and re-prompted

- **WHEN** the user enters a value that is not a positive integer (for example `0`, `-1`, `5.5`,
  `"5"`, or a non-numeric string)
- **THEN** the command rejects the input, re-prompts for a valid positive integer, and does NOT
  write the invalid value to the file

#### Scenario: Unset value shows the built-in default

- **WHEN** the target file does not set `review.maxIterations`
- **THEN** the command reports the current value as unset with a default of `1` before asking for
  the new value

### Requirement: plan.recutOpusSlices configuration key

The `ptp-config` registry SHALL carry `plan.recutOpusSlices` as entry 7, directly after `review.autoRecutOnBudgetExceeded`.  It SHALL have label "Re-cut opus-rated slices when planning", JSON path `["plan", "recutOpusSlices"]`, kind `boolean`, and default `false`.  The step-2 menu SHALL list it as line 7, and every later line SHALL move down by one.

The editor SHALL offer only `on (true)` and `off (false)`, and SHALL write only the JSON boolean `true` or `false`, never a string.  At selection it SHALL state that the key gates only the opus re-cut pass of `/ptp:full` and `/ptp:full-plan`, that `off` is the default, and that the `NEEDS SPLIT` and budget re-cuts do not read it.

The editor SHALL STOP without overwriting when the `plan` parent is present but is not a JSON object.  An absent `plan` parent SHALL be created as `{}` on write.  The error table SHALL carry both rows and a row saying a selection outside the two options is not offered.  The hard rules SHALL forbid writing a non-boolean value for the key.

#### Scenario: Writing true for the opus re-cut key

- **WHEN** the user selects "Re-cut opus-rated slices when planning" and chooses `on (true)`
- **THEN** the JSON boolean `true` is written at `["plan", "recutOpusSlices"]`, and every other key is preserved

#### Scenario: A malformed plan parent refuses the write

- **WHEN** the target file holds `"plan": "x"` or `"plan": null`
- **THEN** the command STOPs, reports the malformed parent, and does not overwrite the file

### Requirement: The parameter registry carries the plan model entry

The `ptp-config` registry SHALL carry `models.plan` at `["models","plan"]` as entry 36, directly after `learning-mode`.  Its label SHALL be "Claude model for planning runs" and its kind `string`.

It SHALL follow the grammar and parent-shape rules of every `models.*` entry.  It SHALL NOT be a command family and SHALL have no `codex.*` twin.  The editor SHALL cite `family-default-target.md` as the rule that reads it.

#### Scenario: A valid plan model is written

- **WHEN** the user selects `models.plan` and enters `sonnet.high`
- **THEN** the target file holds `"models": { "plan": "sonnet.high" }` and sibling members are preserved

#### Scenario: An invalid plan model is refused

- **WHEN** the user enters `opus` for `models.plan`
- **THEN** the editor rejects it, re-prompts, and writes nothing

### Requirement: The editor shows the built-in default of models.plan

The registry default of `models.plan` SHALL be the display text `scored per task`, because the built-in plan target is a score.  The README key table SHALL show the same text.  It SHALL never be written to a config file.

#### Scenario: An unset plan model shows the default

- **WHEN** the target file has no `models.plan`
- **THEN** the current value displays as `unset (default: "scored per task")`
