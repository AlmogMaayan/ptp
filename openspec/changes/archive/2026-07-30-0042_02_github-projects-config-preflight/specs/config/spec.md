## MODIFIED Requirements

### Requirement: Interactive config editor command

The system SHALL provide a `/ptp:config` command that interactively edits ptp's layered
configuration files. The command SHALL be a thin entry point that delegates its methodology to a
`ptp-config` skill. The flow SHALL, in order: (1) let the user select the **target** config layer
— user/global (`~/.claude/ptp/config.json`) or project (`<repo>/.claude/ptp/config.json`); (2)
select the **parameter** to set, driven by a parameter registry that contains fifteen parameters —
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
`backlog.mcpServer` ("Backlog MCP server", a string parameter), `backlog.projectOwner` ("Backlog
project owner", a string parameter), and `backlog.projectNumber` ("Backlog project number", an
integer parameter);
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
  `parallel.maxConcurrency`, `backlog.mcpServer`, `backlog.projectOwner`, and `backlog.projectNumber`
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
- **THEN** each enumerates the same fifteen parameters, so no registered parameter is reachable in one
  enumeration and missing from another

#### Scenario: The command entry point's hard rules cover the same set

- **WHEN** the hard-rules list in `commands/config.md` is compared with the hard-rules list in
  `skills/ptp-config/SKILL.md`
- **THEN** both cover all fifteen parameters, including `codex.model` and `codex.reasoningEffort`,
  which `commands/config.md` previously omitted

## ADDED Requirements

### Requirement: backlog.* value selection in the interactive editor

The `/ptp:config` command SHALL offer three `backlog.*` parameters, all sharing a single new `backlog`
parent object:

- **`backlog.mcpServer`** — a **string-kind** parameter at JSON path `["backlog","mcpServer"]`,
  defaulting to **unset**, naming the MCP server through which ptp reaches GitHub Projects. Only a
  non-empty string, after trimming leading and trailing whitespace, SHALL be writable; empty or
  whitespace-only input SHALL be rejected and re-prompted rather than written. The accepted value SHALL
  be written trimmed as a JSON string.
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

There SHALL be no `backlog.system` parameter and no configuration value naming a local-file backlog
system: the only choice the configuration exposes is **which MCP server** reaches GitHub Projects.

At the point of `backlog.mcpServer` value selection the editor SHALL state three things: that leaving
the key **unset** means the fixed official GitHub-plugin MCP server; that setting it names a server the
user runs themselves; and that **returning to the official server requires deleting the key by hand**,
because the editor writes values and never removes keys — the same limitation `codex.model` and
`codex.reasoningEffort` already carry.

All three keys SHALL share **one** `backlog` parent shape-validation rule (when `backlog` is present but
is not a JSON object the command STOPs and reports WITHOUT overwriting) and **one** `backlog`
parent-creation clause (when `backlog` is absent it is created as `{}` on write), in the same manner as
the existing `codex`, `review`, `roles`, `telemetry`, and `parallel` parents. The specification SHALL NOT
introduce a second rule or a second clause per key. Writing any one `backlog.*` key SHALL preserve its
sibling `backlog.*` values and every other key in the file.

All three parameters SHALL be added to every enumeration in `skills/ptp-config/SKILL.md` and
`commands/config.md` that lists parameters, so that no enumeration lists a different set from another.

The editor SHALL state at the point of selection that **no ptp command reads any `backlog.*` key yet** —
the keys are resolved but not consumed until the read-path and write-path slices land — so a user cannot
conclude from the menu that setting them changes where the epic backlog lives today.

#### Scenario: An empty MCP server name is rejected, not written

- **WHEN** the user reaches `backlog.mcpServer` value selection and enters an empty or whitespace-only
  value
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: The unset meaning and the hand-edit caveat are stated at the point of selection

- **WHEN** the user reaches `backlog.mcpServer` value selection
- **THEN** the editor states that leaving the key unset means the fixed official GitHub-plugin MCP
  server, that setting it names the user's own server, and that returning to the official server
  requires deleting the key by hand because the editor never removes keys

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
  pre-existing key in the file — including the `codex`, `review`, `roles`, `telemetry`, `parallel`, and
  `deploy` blocks — is preserved unchanged

#### Scenario: The keys join a single shared backlog parent

- **WHEN** the user writes `backlog.projectNumber` into a file that already sets `backlog.mcpServer` and
  `backlog.projectOwner`
- **THEN** the written file contains all three keys under a single `backlog` object, the pre-existing
  `backlog.*` values are unchanged, no second parent is created, and every other pre-existing key in the
  file is preserved

#### Scenario: A wrong-shape backlog parent stops the write

- **WHEN** the target file has a `backlog` value that is not an object (e.g. `{"backlog":"github"}` or
  `{"backlog":null}`) and the user selects any `backlog.*` key
- **THEN** the command STOPs and reports, and the file is not overwritten

#### Scenario: Unset keys report unset before editing

- **WHEN** the target file does not set `backlog.mcpServer`, `backlog.projectOwner`, or
  `backlog.projectNumber`
- **THEN** the command reports each current value as unset before asking for the new value

### Requirement: backlog.* resolves from layered config with a forgiving per-key reader

ptp SHALL define three configuration parameters under a single `backlog` parent with the JSON shape
`{ "backlog": { "mcpServer": "<string>", "projectOwner": "<string>", "projectNumber": <integer> } }`,
naming respectively **which MCP server reaches GitHub Projects**, **which GitHub organization or user
login owns the project board**, and **which project number that board is**. Resolution SHALL read the
global config (`~/.claude/ptp/config.json`) and then the project config
(`<repo>/.claude/ptp/config.json`), with the project value overriding the global value key-by-key — the
identical two files and precedence used to resolve `codex.mode`, `review.*`, `telemetry.*`, `roles.main`,
and `parallel.*`.

All three keys SHALL default to **unset**. An unset `backlog.mcpServer` SHALL mean **the fixed,
statically-known official GitHub-plugin MCP server**, whose concrete server name SHALL be a constant of
the transport contract held in exactly one place rather than a configured value. A set
`backlog.mcpServer` SHALL name the server to use instead. No further value SHALL be defined for that
key, and no separate parameter SHALL select between the two cases.

A valid `backlog.mcpServer` SHALL be a JSON string that is non-empty after trimming. A valid
`backlog.projectOwner` SHALL be a JSON string that is non-empty after trimming and contains no `/`, no
internal whitespace, and no `://`. A valid `backlog.projectNumber` SHALL be a JSON number that is an
integer greater than or equal to 1.

**Trimming SHALL apply to the resolved value, not only to the validity test.** A valid
`backlog.mcpServer` or `backlog.projectOwner` SHALL resolve to its **trimmed** string, so a hand-edited
`" acme "` resolves to `acme` and never reaches a consumer with its surrounding whitespace intact.
Validating a value after trimming while resolving it untrimmed is explicitly NOT conformant.

**Each key SHALL be evaluated independently, per layer, with a forgiving posture.** A layer whose file is
missing or unreadable, is unparseable JSON, has a non-object root, has a `backlog` value that is not an
object, lacks a given key, or carries an invalid value for a given key SHALL be ignored **for that key**,
leaving the value established by the prior valid layer in force. An invalid value for one key SHALL NOT
discard that same layer's valid values for the other two keys, and SHALL NOT reset an earlier layer's
valid value for that key. Resolution SHALL fall back to a key's default only when no layer supplies a
valid value for it. Resolution SHALL NOT throw and SHALL NOT stop the command over a configuration typo.

The set of values the `/ptp:config` editor may write SHALL be a subset of what these rules accept, so the
editor can never write a value the resolver would reject. The resolver additionally tolerates surrounding
whitespace, which only ever arises from a hand edit and which the editor never produces. The two surfaces
SHALL remain complementary rather than aligned: the editor is STRICT (interactive — it rejects an invalid
value and re-prompts), whereas the resolver is FORGIVING (non-interactive — it ignores the invalid layer
and continues rather than stopping).

The resolution contract SHALL be documented in the canonical GitHub-Projects transport skill that also
owns the preflight, and in the `README.md` Configuration section, which SHALL state each key, its type,
its default, the meaning of an unset `backlog.mcpServer`, the two-layer precedence, and the
forgiving-reader posture. The contract SHALL NOT be placed in the backlog file skill, whose file contract
this change does not modify.

#### Scenario: Defaults when no config is present

- **WHEN** neither the global nor the project config file exists, or neither defines any `backlog.*` key
- **THEN** all three keys resolve as unset, the unset `backlog.mcpServer` means the fixed official
  GitHub-plugin MCP server, and resolution proceeds without stopping

#### Scenario: Project value overrides global

- **WHEN** the global config sets `backlog.projectNumber` to `3` and the project config sets it to `7`
- **THEN** the resolved project number is `7`

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `backlog.mcpServer` to `mcp-github-almogmaayan` and the project
  config is unparseable, omits the key, or carries an invalid value (such as `""`, `3`, `true`, or
  `null`)
- **THEN** the invalid project layer is ignored for that key, the resolved server name is
  `mcp-github-almogmaayan`, and the command proceeds without stopping

#### Scenario: One invalid key does not discard the layer's other valid keys

- **WHEN** the project config sets a valid `backlog.mcpServer` and a valid `backlog.projectOwner` but an
  invalid `backlog.projectNumber` (such as `0`, `7.5`, or `"7"`)
- **THEN** the valid `backlog.mcpServer` and `backlog.projectOwner` from that layer are honored, only
  `backlog.projectNumber` is ignored, and any earlier layer's valid `backlog.projectNumber` remains in
  force

#### Scenario: Board identity may come from a different layer than the server name

- **WHEN** the global config sets `backlog.projectOwner` and `backlog.projectNumber` and the project
  config sets only `backlog.mcpServer`
- **THEN** the resolved values combine both layers key-by-key, because precedence is key-by-key rather
  than whole-block

#### Scenario: A wrong-shape backlog parent is an ignored layer, not an error

- **WHEN** a config layer has a `backlog` value that is not an object (e.g. `"backlog": null`)
- **THEN** that layer is ignored for all three keys, the prior layer's values or the defaults remain in
  force, and nothing throws or STOPs

#### Scenario: Surrounding whitespace is tolerated and stripped from the resolved value

- **WHEN** a config layer sets `backlog.mcpServer` to `" mcp-github-git37 "` and `backlog.projectOwner`
  to `" acme "`
- **THEN** each value is trimmed and resolves to `mcp-github-git37` and `acme` respectively, so no
  consumer ever receives a padded server name or owner login

### Requirement: backlog.* completeness is a verdict, and the keys are resolve-only

Resolution SHALL apply a **completeness rule** to the **resolved combination** of the three `backlog.*`
values, once, after per-key layered resolution — never per layer, because key-by-key precedence
legitimately allows the board identity to come from one layer while the server name comes from another.
The rule SHALL be: the configuration is **complete** when `backlog.projectOwner` and
`backlog.projectNumber` have both resolved to valid values. `backlog.mcpServer` SHALL be **neither
required nor ignored** — unset is a valid, meaningful value naming the fixed official GitHub-plugin MCP
server, and there is no configuration under which the key does not apply.

The rule's output SHALL be a **verdict, not an action**: the three resolved values, whether the
configuration is complete, the `mcpServerInvalid` boolean defined below, and — when the configuration is
not complete — the names of the missing required keys.

**A `backlog.mcpServer` that was set but invalid SHALL NOT collapse into the unset case.** Where no
configuration layer supplies a `backlog.mcpServer` key at all, the key is genuinely unset and the fixed
official GitHub-plugin MCP server applies. Where some layer supplies the key with an invalid value — an
empty or whitespace-only string, or a non-string such as a number, a boolean, or null — and no layer
supplies a valid one, resolution SHALL still not throw and SHALL still not stop, but the verdict SHALL
carry a boolean field named **`mcpServerInvalid`** recording that an invalid server name was supplied.
That field SHALL be present under every completeness outcome — `true` in exactly the case described here
and `false` otherwise — so a consumer reads it without a presence check, and its name SHALL be exactly
`mcpServerInvalid` so the verdict is a stable seam rather than a free-form message. The configuration
SHALL be reported as
**not actionable** on that ground alone even when `backlog.projectOwner` and `backlog.projectNumber` both
resolved. A consuming command SHALL refuse non-silently and name the key rather than proceeding against
the official server, because resolving a mistyped server name to a different server is exactly the
substituted server the prohibition below forbids, and the resulting writes would land on a different
GitHub account's board. A valid value supplied by any layer SHALL clear this condition, since a valid
value was in fact supplied and the ordinary per-key rule then governs the later invalid layer.

**Two prohibitions SHALL bind the rule.** First, evaluating it SHALL NOT throw and SHALL NOT stop any
command: a backlog configuration SHALL never fail an unrelated command that happens to resolve config.
Second, an incomplete or otherwise unactionable configuration SHALL NOT be silently proceeded past. A
consuming command that finds the configuration incomplete SHALL refuse non-silently and report the
missing keys; it SHALL NOT warn and continue, SHALL NOT perform a partial operation, SHALL NOT substitute
a different server, and SHALL NOT read, create, or write the local `openspec/backlog.json` file in place
of the configured board. Because a resolver that never stops cannot itself refuse, this obligation SHALL
bind the consuming slices rather than the resolver.

**The local-file prohibition SHALL be stated concretely and not treated as vacuous.** The local backlog
file still exists in the repository at the time this configuration is introduced and is removed only by
the later write-path slice, so a fallback to it is available precisely during the window in which an
implementer would reach for one. A silent fallback would record a backlog locally while the user believes
their board is the record, so the prohibition SHALL take no exception and no override flag.

Because key-by-key precedence permits one layer to supply only part of the board identity and inherit the
rest, a configuration MAY be complete while naming a board the user did not intend. This consequence
SHALL be documented and SHALL NOT be enforced by whole-block precedence, which would diverge from how
every other ptp parameter resolves.

**These parameters SHALL be resolve-only in this change: no command, skill, agent, or workflow SHALL
consume or act on any resolved `backlog.*` value.** The only permitted reads are the non-behavioral ones
this change itself specifies — `/ptp:config` displaying a parameter's current value (or its default)
before editing, and the resolver producing values that nothing then consumes. The epic backlog SHALL
remain the local `openspec/backlog.json` file, and `/ptp:backlog`, `/ptp:backlog-add`,
`/ptp:backlog-edit`, `/ptp:backlog-run`, and `/ptp:backlog-continue` SHALL behave identically to their
behavior before these parameters existed, for every combination of set and unset `backlog.*` values.
Three specific places SHALL state that the parameters are not yet consumed — the `/ptp:config`
value-selection subsection for the `backlog.*` keys (the writer's point of use), the transport skill that
defines the resolver (the reader's point of definition), and the `README.md` Configuration subsection
(the user's point of discovery). Bare mentions that merely list a parameter (the registry array, the
selection menu, the parent-shape rule, the error-handling table, the hard rules) SHALL NOT be required to
repeat the note.

#### Scenario: Board identity present makes the configuration complete

- **WHEN** `backlog.projectOwner` and `backlog.projectNumber` both resolve to valid values and
  `backlog.mcpServer` is unset
- **THEN** the verdict is complete, and the unset `backlog.mcpServer` is neither reported as missing nor
  reported as ignored

#### Scenario: A set-but-invalid server name is not treated as unset

- **WHEN** a configuration layer sets `backlog.mcpServer` to an invalid value such as `""`, `3`, `true`,
  or `null`, no layer sets a valid one, and `backlog.projectOwner` and `backlog.projectNumber` both
  resolve
- **THEN** resolution still neither throws nor stops, but the verdict sets `mcpServerInvalid` to `true`
  and reports the configuration as not actionable, so a consuming command refuses
  non-silently and names `backlog.mcpServer` rather than falling through to the fixed official server —
  the resolved values are not treated as though the key had simply been left unset

#### Scenario: A valid server name in an earlier layer clears the invalid-value condition

- **WHEN** the global config sets a valid `backlog.mcpServer` and the project config sets an invalid one
- **THEN** the project layer is ignored for that key under the ordinary per-key rule, the resolved server
  name is the global layer's valid value, and the verdict sets `mcpServerInvalid` to `false`, because a
  valid value was in fact supplied

#### Scenario: Missing board identity is incomplete and names the missing keys

- **WHEN** `backlog.projectOwner` or `backlog.projectNumber` fails to resolve to a valid value in any
  layer
- **THEN** the verdict is incomplete and it names the missing required keys

#### Scenario: Evaluating completeness never throws or stops a command

- **WHEN** the configuration is incomplete while any ptp command runs
- **THEN** evaluating the completeness rule neither throws nor STOPs the command, mirroring the
  forgiving-reader posture used for `codex.mode`, `review.*`, and `parallel.*`

#### Scenario: An incomplete configuration is never silently proceeded past

- **WHEN** a consuming command runs against an incomplete `backlog.*` configuration
- **THEN** it refuses non-silently and names the missing keys, and it does NOT warn and continue, does
  NOT perform a partial operation, does NOT substitute a different server, and does NOT read, create, or
  write the local `openspec/backlog.json` file in place of the configured board

#### Scenario: Resolving the values moves no backlog in this change

- **WHEN** the three `backlog.*` keys are set or left unset in any combination and any `/ptp:backlog*`
  command runs
- **THEN** the epic backlog it reads and writes is the local `openspec/backlog.json` file, and its
  behavior, its output, and its terminal state are identical to what they would be before these
  parameters existed, because no consumer reads the resolved values in this change
