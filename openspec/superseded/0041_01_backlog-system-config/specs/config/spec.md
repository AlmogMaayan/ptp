## MODIFIED Requirements

### Requirement: Interactive config editor command

The system SHALL provide a `/ptp:config` command that interactively edits ptp's layered
configuration files. The command SHALL be a thin entry point that delegates its methodology to a
`ptp-config` skill. The flow SHALL, in order: (1) let the user select the **target** config layer
— user/global (`~/.claude/ptp/config.json`) or project (`<repo>/.claude/ptp/config.json`); (2)
select the **parameter** to set, driven by a parameter registry that contains sixteen parameters —
`codex.mode` ("Use Codex for review", an enum parameter), `codex.model` ("Codex model override", a
string parameter), `codex.reasoningEffort` ("Codex reasoning effort", an enum parameter over
`minimal`/`low`/`medium`/`high`), `review.maxIterations` ("Max review-loop iterations", an
integer parameter), `review.minSeverity` ("Lowest severity to handle", an enum parameter over
`low`/`medium`/`high`/`critical`), `roles.main` ("Main agent", an enum parameter over
`claude`/`codex`), `telemetry.mode` ("Record ptp run telemetry", an enum parameter over `off`/`on`),
`telemetry.root` ("Telemetry store root", a string parameter), `telemetry.port` ("Telemetry
receiver port", an integer parameter), `telemetry.retentionDays` ("Telemetry raw retention days",
an integer parameter), `parallel.mode` ("Run planning stages in parallel", an enum parameter over
`off`/`on`), `parallel.maxConcurrency` ("Max parallel fan-out members", an integer parameter),
`backlog.system` ("Epic backlog system", an enum parameter over
`local-files`/`global-github-projects`/`custom-github-projects`), `backlog.mcpServer` ("Backlog MCP
server", a string parameter), `backlog.projectOwner` ("Backlog project owner", a string parameter),
and `backlog.projectNumber` ("Backlog project number", an integer parameter);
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
  `parallel.maxConcurrency`, `backlog.system`, `backlog.mcpServer`, `backlog.projectOwner`, and
  `backlog.projectNumber`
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
- **THEN** each enumerates the same sixteen parameters, so no registered parameter is reachable in one
  enumeration and missing from another

## ADDED Requirements

### Requirement: backlog.* value selection in the interactive editor

The `/ptp:config` command SHALL offer four `backlog.*` parameters, all sharing a single new `backlog`
parent object:

- **`backlog.system`** — an **enum-kind** parameter at JSON path `["backlog","system"]` whose only
  writable values are `local-files`, `global-github-projects`, and `custom-github-projects`, with
  `local-files` presented as the default. Each value SHALL be offered with a one-line description, and
  the value written SHALL be exactly the selected string, verbatim and lowercase. Free-form input and
  any value outside that set SHALL be rejected and re-prompted rather than written.
- **`backlog.mcpServer`** — a **string-kind** parameter at JSON path `["backlog","mcpServer"]`,
  defaulting to **unset**. Only a non-empty string, after trimming leading and trailing whitespace,
  SHALL be writable; empty or whitespace-only input SHALL be rejected and re-prompted rather than
  written. The accepted value SHALL be written trimmed as a JSON string.
- **`backlog.projectOwner`** — a **string-kind** parameter at JSON path
  `["backlog","projectOwner"]`, defaulting to **unset**, holding the GitHub organization or user
  **login** that owns the project board. Only a non-empty trimmed string that contains no `/`, no
  internal whitespace, and no `://` SHALL be writable; any other input SHALL be rejected and
  re-prompted rather than written, and the rejection SHALL say that a login is expected rather than a
  board URL. The accepted value SHALL be written trimmed as a JSON string.
- **`backlog.projectNumber`** — an **integer-kind** parameter at JSON path
  `["backlog","projectNumber"]`, defaulting to **unset**. Only a positive integer (`>= 1`) SHALL be
  writable; a non-numeric, non-integer, string-typed, zero, or negative value SHALL be rejected and
  re-prompted rather than written, in the same manner as `review.maxIterations`. The value written
  SHALL be a JSON number, not a string. No upper bound SHALL be imposed, because project numbers are
  unbounded per owner.

All four keys SHALL share **one** `backlog` parent shape-validation rule (when `backlog` is present but
is not a JSON object the command STOPs and reports WITHOUT overwriting) and **one** `backlog`
parent-creation clause (when `backlog` is absent it is created as `{}` on write), in the same manner as
the existing `codex`, `review`, `roles`, `telemetry`, and `parallel` parents. The specification SHALL
NOT introduce a second rule or a second clause per key. Writing any one `backlog.*` key SHALL preserve
its sibling `backlog.*` values and every other key in the file.

All four parameters SHALL be added to every enumeration in `skills/ptp-config/SKILL.md` and
`commands/config.md` that lists parameters, so that no enumeration lists a different set from another.

At the point of value selection the editor SHALL state that the resolved cross-key requirement differs
per system — `local-files` requires nothing further, `global-github-projects` requires
`backlog.projectOwner` and `backlog.projectNumber`, and `custom-github-projects` requires
`backlog.mcpServer` in addition to both — and SHALL state that `backlog.mcpServer` is **ignored** under
`local-files` and under `global-github-projects`.

The editor SHALL state at the point of selection that **no ptp command reads any `backlog.*` key yet**
— the keys are resolved but not consumed until the consumer slices land — so a user cannot conclude
from the menu that setting them changes where the epic backlog lives today.

#### Scenario: Only the three enum values are offered and written for the system

- **WHEN** the user reaches `backlog.system` value selection
- **THEN** the only selectable values are `local-files`, `global-github-projects`, and
  `custom-github-projects`, each shown with a one-line description, and the value written to the file
  is exactly the selected one

#### Scenario: An out-of-enum system value is rejected, not written

- **WHEN** the user supplies a `backlog.system` value outside
  `local-files|global-github-projects|custom-github-projects` — for example `github`, `local`,
  `projects`, or `Local-Files`
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: An empty MCP server name is rejected, not written

- **WHEN** the user reaches `backlog.mcpServer` value selection and enters an empty or
  whitespace-only value
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: A board URL pasted into the project owner is rejected, not written

- **WHEN** the user enters a `backlog.projectOwner` value that is empty, whitespace-only, or contains
  `/`, internal whitespace, or `://` — for example `https://github.com/orgs/acme/projects/7` or
  `orgs/acme`
- **THEN** the value is rejected and re-prompted with the explanation that a GitHub organization or
  user login is expected rather than a board URL, and nothing is written to the target file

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
  pre-existing key in the file — including the `codex`, `review`, `roles`, `telemetry`, `parallel`, and
  `deploy` blocks — is preserved unchanged

#### Scenario: The keys join a single shared backlog parent

- **WHEN** the user writes `backlog.projectNumber` into a file that already sets `backlog.system` and
  `backlog.projectOwner`
- **THEN** the written file contains all three keys under a single `backlog` object, the pre-existing
  `backlog.*` values are unchanged, no second parent is created, and every other pre-existing key in
  the file is preserved

#### Scenario: A wrong-shape backlog parent stops the write

- **WHEN** the target file has a `backlog` value that is not an object (e.g.
  `{"backlog":"local-files"}` or `{"backlog":null}`) and the user selects any `backlog.*` key
- **THEN** the command STOPs and reports, and the file is not overwritten

#### Scenario: Unset keys report unset before editing

- **WHEN** the target file does not set `backlog.mcpServer`, `backlog.projectOwner`, or
  `backlog.projectNumber`
- **THEN** the command reports the current value as unset before asking for the new value, and reports
  `backlog.system` as unset with a default of `local-files`

### Requirement: backlog.* resolves from layered config with a forgiving per-key reader

ptp SHALL define four configuration parameters under a single `backlog` parent with the JSON shape
`{ "backlog": { "system": "local-files" | "global-github-projects" | "custom-github-projects",
"mcpServer": "<string>", "projectOwner": "<string>", "projectNumber": <integer> } }`, naming
respectively **which system holds the epic backlog**, **which MCP server reaches GitHub Projects**,
**which GitHub organization or user login owns the project board**, and **which project number that
board is**. Resolution SHALL read the global config (`~/.claude/ptp/config.json`) and then the project
config (`<repo>/.claude/ptp/config.json`), with the project value overriding the global value
key-by-key — the identical two files and precedence used to resolve `codex.mode`, `review.*`,
`telemetry.*`, `roles.main`, and `parallel.*`. The default value of `backlog.system` SHALL be
`local-files`, which SHALL mean the epic backlog is the local `openspec/backlog.json` file as defined by
`skills/ptp-backlog/SKILL.md`. The other three keys SHALL default to **unset**.

A valid `backlog.system` SHALL be a JSON string that, after trimming leading and trailing whitespace, is
exactly one of the three lowercase values. Comparison SHALL be case-**sensitive**: a value differing
only in case (such as `"Local-Files"`) SHALL be treated as invalid, so that an ignored layer degrades
toward the default `local-files` — the direction that keeps backlog data where it already is rather
than silently redirecting it to a remote board. A valid `backlog.mcpServer` SHALL be a JSON string that
is non-empty after trimming. A valid `backlog.projectOwner` SHALL be a JSON string that is non-empty
after trimming and contains no `/`, no internal whitespace, and no `://`. A valid
`backlog.projectNumber` SHALL be a JSON number that is an integer greater than or equal to 1.

**Trimming SHALL apply to the resolved value, not only to the validity test.** A valid
`backlog.system`, `backlog.mcpServer`, or `backlog.projectOwner` SHALL resolve to its **trimmed**
string, so a hand-edited `" github "` resolves to `github` and never reaches a consumer with its
surrounding whitespace intact. Validating a value after trimming while resolving it untrimmed is
explicitly NOT conformant.

**Each key SHALL be evaluated independently, per layer, with a forgiving posture.** A layer whose file
is missing or unreadable, is unparseable JSON, has a non-object root, has a `backlog` value that is not
an object, lacks a given key, or carries an invalid value for a given key SHALL be ignored **for that
key**, leaving the value established by the prior valid layer in force. An invalid value for one key
SHALL NOT discard that same layer's valid values for the other three keys, and SHALL NOT reset an
earlier layer's valid value for that key. Resolution SHALL fall back to a key's default only when no
layer supplies a valid value for it. Resolution SHALL NOT throw and SHALL NOT stop the command over a
configuration typo.

The set of values the `/ptp:config` editor may write SHALL be a subset of what these rules accept, so
the editor can never write a value the resolver would reject. The resolver additionally tolerates
surrounding whitespace, which only ever arises from a hand edit and which the editor never produces.
The two surfaces SHALL remain complementary rather than aligned: the editor is STRICT (interactive — it
rejects an invalid value and re-prompts), whereas the resolver is FORGIVING (non-interactive — it
ignores the invalid layer and continues rather than stopping).

The resolution contract SHALL be documented in `skills/ptp-backlog/SKILL.md`, the declared single source
of truth for the epic backlog, and in the `README.md` Configuration section, which SHALL state each
key, its type, its default, the `backlog.system` value set, the two-layer precedence, and the
forgiving-reader posture. The edit to `skills/ptp-backlog/SKILL.md` SHALL be **purely additive**: that
skill's existing statement of the backlog file's location, its v1 schema, its version gate, its
serialization rules, its IO protocol, its id allocation, its validator and problem codes, its ready
set, its status transition table, and its recovery and reconciliation machinery SHALL all remain
unchanged.

#### Scenario: Default is local-files when no config is present

- **WHEN** neither the global nor the project config file exists, or neither defines `backlog.system`
- **THEN** the resolved system is `local-files`, the other three keys resolve as unset, and resolution
  proceeds without stopping

#### Scenario: Project value overrides global

- **WHEN** the global config sets `backlog.system` to `local-files` and the project config sets it to
  `global-github-projects`
- **THEN** the resolved system is `global-github-projects`

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `backlog.system` to `custom-github-projects` and the project
  config is unparseable, omits the key, or carries an invalid value (such as `"github"`,
  `"Local-Files"`, `3`, `true`, or `null`)
- **THEN** the invalid project layer is ignored for that key, the resolved system is
  `custom-github-projects`, and the command proceeds without stopping

#### Scenario: One invalid key does not discard the layer's other valid keys

- **WHEN** the project config sets a valid `backlog.system` and a valid `backlog.projectOwner` but an
  invalid `backlog.projectNumber` (such as `0`, `7.5`, or `"7"`)
- **THEN** the valid `backlog.system` and `backlog.projectOwner` from that layer are honored, only
  `backlog.projectNumber` is ignored, and any earlier layer's valid `backlog.projectNumber` remains in
  force

#### Scenario: Board identity may come from a different layer than the system

- **WHEN** the global config sets `backlog.projectOwner` and `backlog.projectNumber` and the project
  config sets only `backlog.system` to `global-github-projects`
- **THEN** the resolved values combine both layers key-by-key — the project layer's system with the
  global layer's owner and number — because precedence is key-by-key rather than whole-block

#### Scenario: A wrong-shape backlog parent is an ignored layer, not an error

- **WHEN** a config layer has a `backlog` value that is not an object (e.g. `"backlog": null`)
- **THEN** that layer is ignored for all four keys, the prior layer's values or the defaults remain in
  force, and nothing throws or STOPs

#### Scenario: Surrounding whitespace is tolerated and stripped from the resolved value

- **WHEN** a config layer sets `backlog.system` to `" custom-github-projects "`,
  `backlog.mcpServer` to `" github "`, and `backlog.projectOwner` to `" acme "`
- **THEN** each value is trimmed and resolves to `custom-github-projects`, `github`, and `acme`
  respectively — the resolved values carry no surrounding whitespace, so no consumer ever receives a
  padded server name or owner login

### Requirement: backlog.* cross-key completeness is a verdict, and the keys are resolve-only

Resolution SHALL apply a **cross-key completeness rule** to the **resolved combination** of the four
`backlog.*` values, once, after per-key layered resolution — never per layer, because key-by-key
precedence legitimately allows the board identity to come from one layer while the system comes from
another. The rule SHALL be:

| Resolved `backlog.system` | Required keys | Ignored keys |
|---|---|---|
| `local-files` *(default)* | none | `backlog.mcpServer`, `backlog.projectOwner`, `backlog.projectNumber` |
| `global-github-projects` | `backlog.projectOwner`, `backlog.projectNumber` | `backlog.mcpServer` |
| `custom-github-projects` | `backlog.mcpServer`, `backlog.projectOwner`, `backlog.projectNumber` | none |

The rule's output SHALL be a **verdict**, not an action: the four resolved values, whether the
configuration is complete for the resolved system, and — when it is not — the names of the missing
required keys. `local-files` SHALL always be complete. A key that is set but ignored for the resolved
system SHALL be reported as ignored, SHALL NOT be treated as an error, and SHALL NOT change the resolved
system.

**Two prohibitions SHALL bind the rule.** First, evaluating it SHALL NOT throw and SHALL NOT stop any
command: a backlog configuration SHALL never fail an unrelated command that happens to resolve config.
Second, an incomplete configuration for either GitHub system SHALL NOT be silently rewritten to
`local-files`, and SHALL NOT cause the epic backlog to be read from or written to the local file as
though `local-files` had been configured — because a silent downgrade would place backlog data locally
while the user believes it is on a shared board, leaving the board empty and the failure discovered
late. Forgivingness applies to configuration **layers**, not to configured **intent**. A consuming
command that finds the configuration incomplete SHALL refuse and report the missing keys rather than
degrade; because a resolver that never stops cannot itself refuse, this obligation SHALL bind the
consumer slices.

**The no-silent-downgrade prohibition SHALL NOT be limited to cross-key incompleteness.** A
configuration can be cross-key **complete** and still not be actionable, because completeness is a
statement about the four resolved *values* and not about the environment they name. `global-github-projects`
takes no configured server name, so the resolved combination is complete as soon as `backlog.projectOwner` and
`backlog.projectNumber` are set, whatever servers exist; `custom-github-projects` is complete as soon as
`backlog.mcpServer` is also set, whether or not the server it names is present.

The **success case** SHALL be that a resolved GitHub system addresses the board identified by
`backlog.projectOwner` and `backlog.projectNumber` through a specific server: for
`global-github-projects`, the **fixed, statically-known** official GitHub-plugin MCP server —
**no discovery or selection among servers occurs at this layer**; `global-github-projects` names
exactly one, statically-known server, full stop. That fixed server's **concrete MCP server name is
deliberately NOT fixed by this change**: it is a dispatch-layer constant owned by the consuming
dispatch slice, which SHALL hold it in exactly one place so that a rename is a one-line correction.
What this change fixes is only that there is exactly **one** such server and that it is never
discovered, scanned for, or selected among alternatives. For `custom-github-projects`, the server
named by `backlog.mcpServer`. Whether that fixed or named server is actually present, connected, and usable
in a given environment is NOT a resolution-time concern of this change — it is a **preflight**
concern of the consuming dispatch slice, checked when a command actually tries to use the server.

Otherwise there are **two unactionable states, one per GitHub system, which SHALL NOT be
conflated**: **the fixed server for `global-github-projects` is absent or unusable**, and **the
server named by `backlog.mcpServer` for `custom-github-projects` is absent or unusable**. Neither
state arises from discovery, and no third state exists at this layer — there is nothing to select
among. In both states a consuming command SHALL refuse and report that
the server is unavailable — quoting the configured `backlog.mcpServer` value for
`custom-github-projects`, or naming the fixed official-plugin server for `global-github-projects` —
and SHALL NOT fall back to any other server, and SHALL NOT silently substitute one system's server
as though the other had been configured.

In either state the command SHALL NOT read or write the epic backlog from the local
`openspec/backlog.json` file as though `local-files` had been configured. Whether the fixed or named
server is actually present and usable is deliberately NOT specified here and is a preflight concern
of the dispatch slice; this prohibition SHALL bind that preflight, so that an absent or unusable
server for either GitHub system never resolves into a silent local write.

#### Scenario: The fixed global server is refused as unavailable, never downgraded to local-files

- **WHEN** the resolved `backlog.system` is `global-github-projects` with `backlog.projectOwner` and
  `backlog.projectNumber` both set — so the cross-key verdict is complete — and the fixed official
  GitHub-plugin MCP server is absent or unusable in the environment
- **THEN** a consuming command refuses and reports that the server is unavailable, and does NOT read
  or write the epic backlog from the local `openspec/backlog.json` file as though `local-files` had
  been configured

#### Scenario: A named-but-missing custom server is refused, never substituted or downgraded

- **WHEN** the resolved `backlog.system` is `custom-github-projects` with `backlog.mcpServer`,
  `backlog.projectOwner`, and `backlog.projectNumber` all set — so the cross-key verdict is complete —
  and the server named by `backlog.mcpServer` is absent or unusable
- **THEN** a consuming command refuses and reports that the named server is unavailable, quoting the
  configured `backlog.mcpServer` value, does NOT fall back to any other server or behave as though
  `global-github-projects` had been configured, and does NOT read or write the epic backlog from the
  local `openspec/backlog.json` file as though `local-files` had been configured

Because key-by-key precedence permits a project layer to set only `backlog.system` and inherit the
board identity from the global layer, a configuration MAY be complete while naming a board the user did
not intend. This consequence SHALL be documented and SHALL NOT be enforced by whole-block precedence,
which would diverge from how every other ptp parameter resolves.

**These parameters SHALL be resolve-only in this change: no command, skill, agent, or workflow SHALL
consume or act on any resolved `backlog.*` value.** The only permitted reads are the non-behavioral ones
this change itself specifies — `/ptp:config` displaying a parameter's current value (or its default)
before editing, and the resolver in `skills/ptp-backlog/SKILL.md` producing values that nothing then
consumes. The epic backlog SHALL remain the local `openspec/backlog.json` file for every configured
value of `backlog.system`, including an unset one, and `/ptp:backlog`, `/ptp:backlog-add`,
`/ptp:backlog-edit`, `/ptp:backlog-run`, and `/ptp:backlog-continue` SHALL behave identically to their
behavior before these parameters existed. Three specific places SHALL state that the parameters are not
yet consumed and name the consumer slices as their first consumers — the `/ptp:config` value-selection
subsection for the `backlog.*` keys (the writer's point of use), the resolver section in
`skills/ptp-backlog/SKILL.md` (the reader's point of definition), and the `README.md` Configuration
subsection (the user's point of discovery) — so no reader concludes that setting them moves the backlog
today. Bare mentions that merely list a parameter (the registry array, the selection menu, the
parent-shape rule, the error-handling table, the hard rules) SHALL NOT be required to repeat the note.

#### Scenario: local-files is always complete and ignores the other three keys

- **WHEN** the resolved `backlog.system` is `local-files` and `backlog.mcpServer`,
  `backlog.projectOwner`, and `backlog.projectNumber` are unset
- **THEN** the configuration is complete, and the three unset keys are neither required nor reported as
  missing

#### Scenario: A set-but-ignored key is reported as ignored, not as an error

- **WHEN** the resolved `backlog.system` is `local-files` (or `global-github-projects`) and
  `backlog.mcpServer` is set
- **THEN** `backlog.mcpServer` is reported as ignored for the resolved system, the configuration is not
  treated as erroneous, and the resolved system is unchanged

#### Scenario: A GitHub system without board identity is incomplete and names the missing keys

- **WHEN** the resolved `backlog.system` is `global-github-projects` and `backlog.projectOwner` or
  `backlog.projectNumber` is unset
- **THEN** the verdict is incomplete and it names the missing required keys

#### Scenario: The custom system additionally requires the MCP server name

- **WHEN** the resolved `backlog.system` is `custom-github-projects`, `backlog.projectOwner` and
  `backlog.projectNumber` are set, and `backlog.mcpServer` is unset
- **THEN** the verdict is incomplete and it names `backlog.mcpServer` as the missing required key

#### Scenario: An incomplete configuration is never silently downgraded to local-files

- **WHEN** the resolved `backlog.system` is `global-github-projects` or `custom-github-projects` and
  the configuration is incomplete
- **THEN** the resolved system remains the configured GitHub system, it is NOT rewritten to
  `local-files`, and the incompleteness is reported as a verdict rather than resolved by falling back
  to the local file

#### Scenario: Evaluating completeness never throws or stops a command

- **WHEN** the configuration is incomplete for the resolved system while any ptp command runs
- **THEN** evaluating the completeness rule neither throws nor STOPs the command, mirroring the
  forgiving-reader posture used for `codex.mode`, `review.*`, and `parallel.*`

#### Scenario: Resolving the values moves no backlog in this change

- **WHEN** `backlog.system` is set to any of `local-files`, `global-github-projects`, or
  `custom-github-projects`, or left unset, with the other three keys set or unset in any combination,
  and any `/ptp:backlog*` command runs
- **THEN** the epic backlog it reads and writes is the local `openspec/backlog.json` file, and its
  behavior, its output, and its terminal state are identical to what they would be before these
  parameters existed, because no consumer reads the resolved values in this change
