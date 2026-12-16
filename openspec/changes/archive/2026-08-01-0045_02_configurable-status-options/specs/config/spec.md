# config — delta for 0045_02_configurable-status-options

Adds the sixteenth registered parameter, `backlog.statusOptions` — the schema's first **map**-kind
parameter and its first **three-level** JSON path — with its layered per-status-key resolution, its
unactionable-collision verdict, and its interactive value-entry flow.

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
`backlog.mcpServer` ("Backlog MCP server", a string parameter), `backlog.projectOwner` ("Backlog
project owner", a string parameter), `backlog.projectNumber` ("Backlog project number", an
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
  `telemetry.mode`, `telemetry.root`, `telemetry.port`, `telemetry.retentionDays`, `parallel.mode`,
  `parallel.maxConcurrency`, `backlog.mcpServer`, `backlog.projectOwner`, `backlog.projectNumber`, and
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
- **THEN** each enumerates the same sixteen parameters, so no registered parameter is reachable in one
  enumeration and missing from another

#### Scenario: The command entry point's hard rules cover the same set

- **WHEN** the hard-rules list in `commands/config.md` is compared with the hard-rules list in
  `skills/ptp-config/SKILL.md`
- **THEN** both cover all sixteen parameters, including `backlog.statusOptions`

## ADDED Requirements

### Requirement: backlog.statusOptions resolves per status key from layered config

ptp SHALL define a configuration parameter `backlog.statusOptions` at JSON path
`["backlog","statusOptions"]`, sharing the existing `backlog` parent, whose value is a JSON **object**
naming, per entry status value, the board `Status` option name or names that carry it:

```json
{ "backlog": { "statusOptions": {
    "pending": "Backlog",
    "in-progress": ["Doing", "WIP"],
    "done": "Shipped"
} } }
```

The **recognized** keys SHALL be exactly the five entry status values — `pending`, `in-progress`,
`done`, `blocked`, `cancelled`. A key outside that set SHALL be **ignored**, SHALL NOT be an error, and
SHALL NOT add a sixth status. The key SHALL default to **unset**, meaning the built-in default option
table in full.

A valid value for a recognized key SHALL be a JSON **string** that is non-empty after trimming, or a
JSON **array** whose elements are all strings and which, after trimming each element, dropping empty
elements, and dropping elements equal to an earlier element ignoring case, is **non-empty**. An empty
string, an empty array, an array of only empty or whitespace-only strings, an array containing a
non-string element, and any other type SHALL be **invalid**. Trimming SHALL apply to the **resolved**
value, not only to the validity test.

Resolution SHALL read the global config (`~/.claude/ptp/config.json`) and then the project config
(`<repo>/.claude/ptp/config.json`), with the project value overriding the global value **key by key** —
and, within this parameter, **status key by status key**. A layer whose file is missing or unreadable,
is unparseable JSON, has a non-object root, has a non-object `backlog`, has a non-object
`statusOptions`, omits a given status key, or carries an invalid value for a given status key SHALL be
ignored **for that status key**, leaving the value established by the prior valid layer in force. An
invalid value for one status key SHALL NOT discard that same layer's valid values for the other status
keys, and SHALL NOT reset an earlier layer's valid value for that status key.

A status key for which no layer supplies a valid value SHALL resolve to **no override**, and the resolver
SHALL publish no entry for it — the resolver SHALL NOT substitute a default row, because the built-in
default table and the merge onto it belong to the backlog board contract, not to this resolution. The
effect SHALL nonetheless be that the status keeps **its own** built-in default row, and only that row,
once that merge is applied. The whole map SHALL NOT be discarded because one status key is invalid.
Resolution SHALL NOT throw and SHALL NOT stop the command over a configuration typo.

The set of values the `/ptp:config` editor may write SHALL be a subset of what these rules accept, so
the editor can never write a value the resolver would reject; the resolver additionally tolerates
surrounding whitespace, which only ever arises from a hand edit. The two surfaces SHALL remain
complementary rather than aligned: the editor is STRICT and the resolver is FORGIVING.

The resolution contract SHALL be documented in the canonical GitHub-Projects transport skill that owns
the other `backlog.*` keys, and in the `README.md` Configuration section, which SHALL state the key, its
shape, its default, the per-status-key precedence, and the forgiving-reader posture.

#### Scenario: Unset means the built-in default table

- **WHEN** no layer sets `backlog.statusOptions`
- **THEN** every one of the five statuses resolves to its built-in default row and every read and every
  write behaves exactly as it did before this parameter existed

#### Scenario: One configured status leaves the other four at their defaults

- **WHEN** a layer sets only `{"done": "Shipped"}`
- **THEN** `done` resolves to `Shipped` and `pending`, `in-progress`, `blocked`, and `cancelled` each
  resolve to their own built-in default rows

#### Scenario: One invalid status key does not discard the layer's valid ones

- **WHEN** a layer sets a valid `done`, a valid `blocked`, and an invalid `pending` (such as `""`, `[]`,
  `3`, `true`, or `null`)
- **THEN** the valid `done` and `blocked` are honored, only `pending` is ignored, and any earlier
  layer's valid `pending` — otherwise `pending`'s own default row — remains in force

#### Scenario: An unrecognized map key is ignored rather than an error

- **WHEN** a layer's `statusOptions` object carries a key outside the five status values, such as
  `"archived"` or `"Done"`
- **THEN** that key is ignored, no error is raised, nothing throws or STOPs, and the five recognized
  keys resolve normally

#### Scenario: Names are trimmed and de-duplicated in the resolved value

- **WHEN** a layer sets `{"pending": [" Backlog ", "backlog", "Todo"]}`
- **THEN** the resolved row is `Backlog`, `Todo` — trimmed, with the case-insensitive duplicate dropped
  and first-seen order preserved

#### Scenario: A wrong-shape statusOptions value is an ignored layer, not an error

- **WHEN** a config layer sets `"statusOptions"` to a non-object such as a string, an array, or `null`
- **THEN** that layer is ignored for all five status keys, the prior layer's values or the defaults
  remain in force, and nothing throws or STOPs

### Requirement: A colliding resolved status-option table is unactionable

The **resolved status-option table** SHALL be the built-in default table with each status's row
**replaced** by that status's resolved override where one exists, and left at its default row where none
does. A configured row SHALL replace, never extend, its default row.

No **normalized** option name — trimmed and compared case-insensitively, the same normalization the read
already applies — SHALL appear on **two or more** rows of the resolved table. Where one does, the
configuration SHALL be **unactionable**, and a consuming command SHALL refuse **non-silently**, naming
`backlog.statusOptions`, the colliding option name, and **every** status claiming it. The collision
SHALL NOT be resolved by choosing one status, whether by declaration order, by canonical status order,
or by any other precedence, and SHALL NOT cause the configured map to be silently discarded in favor of
the default table.

The collision SHALL be evaluated on the **resolved** table, so a configured row colliding with an
**unconfigured default** row SHALL count. Two or more names on the **same** row that normalize
identically SHALL NOT be a collision; they SHALL be de-duplicated as the resolution rules require.

Evaluating the collision SHALL NOT throw and SHALL NOT stop an unrelated command: as with completeness,
the rule's output SHALL be a **verdict**, and the refusal SHALL be the consuming command's obligation.

**That verdict SHALL be computed where the resolved table lives, and SHALL NOT be a field of the
transport skill's `backlog.*` completeness verdict.** A collision is a property of the **resolved** table,
which requires the built-in default table; the transport skill that owns the key deliberately does not
hold that table and SHALL publish only the validated per-status **overrides**. The canonical backlog
board-contract skill SHALL therefore merge the overrides onto the default table, evaluate the collision,
and expose it at its own configuration gate.

The refusal SHALL be raised at the same configuration gate as the incompleteness and invalid-server
refusals — before the capability preflight and before any board call — because it is decidable from
configuration alone. It SHALL NOT be reported as a board-document problem code.

#### Scenario: A configured row colliding with a default row refuses

- **WHEN** `backlog.statusOptions` sets `{"pending": "Done"}` and `done` is left unconfigured
- **THEN** the configuration is unactionable, the consuming command refuses non-silently naming
  `backlog.statusOptions`, the colliding name `Done`, and both `pending` and `done`, and no board call
  is made

#### Scenario: Duplicates within one row are not a collision

- **WHEN** `backlog.statusOptions` sets `{"pending": ["Todo", "todo", "TODO"]}`
- **THEN** the row normalizes to the single name `Todo`, no collision is reported, and the
  configuration is actionable

#### Scenario: The collision refusal precedes the preflight

- **WHEN** a consuming command runs against a configuration whose resolved table collides
- **THEN** it refuses before running the capability preflight and before any board call, and the
  refusal names the configuration key rather than raising a board-document problem code

### Requirement: backlog.statusOptions value selection in the interactive editor

The `/ptp:config` command SHALL treat `backlog.statusOptions` as a **map**-kind parameter whose members
are the five entry status values in the schema's canonical order — `pending`, `in-progress`, `done`,
`blocked`, `cancelled` — each declaring its built-in default row.

After the user selects the parameter, the command SHALL present a **member-selection** menu of those
five statuses, each shown with its current or default row, and SHALL then edit the single JSON path
`["backlog","statusOptions",<selected status>]`. **Exactly one** status row SHALL be written per
invocation.

The row's value SHALL be entered as a **comma-separated** list of option names. The command SHALL
**accept** a value that, after splitting on commas and trimming each element, yields at least one
element with every element non-empty; it SHALL normalize the row by dropping elements equal to an
earlier element ignoring case, preserving first-seen order. It SHALL **reject and re-prompt** — never
writing the value — on empty or whitespace-only input, on any empty element arising from a leading,
trailing, or doubled comma, and on a row that **would collide** with another row of the resolved table,
the rejection naming the colliding option name and the other status. The editor's collision check SHALL
be evaluated against the **target layer merged onto the default table**, and the specification SHALL
state the residual plainly: a **cross-layer** collision can still arise, and it is the consuming
command's refusal that covers it.

A **one-name** row SHALL be written as a JSON **string** and a **multi-name** row as a JSON **array of
strings**. The idempotency no-op check SHALL compare the **normalized row** rather than the raw JSON, so
re-entering a single name over a stored one-element array SHALL report a no-op and leave the stored form
unchanged.

`backlog.statusOptions` SHALL reuse the existing `backlog` parent shape-validation rule and add a
**second level** of the same rule for `statusOptions`: when `backlog` is present but is not a JSON
object, or when `backlog.statusOptions` is present but is not a JSON object, the command SHALL STOP and
report WITHOUT overwriting. When either parent is absent it SHALL be created as `{}` on write, in the
same manner as the existing parents. Writing one status row SHALL preserve every sibling status row,
every sibling `backlog.*` key, and every other key in the file.

At the point of selection the editor SHALL state three things: that leaving the key unset means the
built-in default table; that **returning a row to its default requires deleting that key by hand**,
because the editor writes values and never removes them — the same limitation `codex.model`,
`codex.reasoningEffort`, and `backlog.mcpServer` already carry, and re-typing the default row's names is
equivalent in effect; and that an option name **containing a comma** cannot be entered here and must be
hand-edited into the config file, which the forgiving resolver accepts.

The parameter SHALL be added to every enumeration in `skills/ptp-config/SKILL.md` and
`commands/config.md` that lists parameters, so that no enumeration lists a different set from another.

#### Scenario: A member menu precedes value entry

- **WHEN** the user selects `backlog.statusOptions`
- **THEN** the command presents a menu of the five statuses, each with its current or default row, and
  edits only the selected status's key

#### Scenario: A single name is written as a string

- **WHEN** the user selects the `done` member and enters `Shipped`
- **THEN** the value `"Shipped"` is written as a JSON string at `["backlog","statusOptions","done"]`

#### Scenario: Several names are written as an array

- **WHEN** the user selects the `cancelled` member and enters `Dropped, Won't do`
- **THEN** the value `["Dropped", "Won't do"]` is written as a JSON array of strings at
  `["backlog","statusOptions","cancelled"]`

#### Scenario: An empty element from a doubled comma is rejected

- **WHEN** the user enters `Doing,,WIP`, a value ending in a comma, or an empty or whitespace-only value
- **THEN** the input is rejected and re-prompted, and nothing is written to the target file

#### Scenario: A row that would collide is rejected before it is written

- **WHEN** the user sets the `pending` row to `Done` while the `done` row resolves to `done`, `Done`
- **THEN** the input is rejected and re-prompted, naming the colliding option name and the status
  already claiming it, and nothing is written to the target file

#### Scenario: Re-entering an equivalent row reports a no-op

- **WHEN** the stored `pending` row is `["Backlog"]` and the user enters `Backlog`
- **THEN** the command reports that the value is already set, makes no change, and leaves the stored
  array form as it is

#### Scenario: A wrong-shape statusOptions parent stops the write

- **WHEN** the target file has a `backlog.statusOptions` value that is not an object (for example
  `"statusOptions": "Todo"` or `"statusOptions": null`)
- **THEN** the command STOPs and reports, and the file is not overwritten

#### Scenario: Missing parents are created at both levels

- **WHEN** the target file parses as a JSON object and has no `backlog` key
- **THEN** the write creates `backlog` as an object containing a `statusOptions` object containing only
  the selected status row, and every pre-existing key in the file is preserved unchanged

#### Scenario: Writing one row preserves its siblings

- **WHEN** the user writes the `blocked` row into a file that already sets `pending` and `done` rows and
  a `backlog.projectNumber`
- **THEN** the written file contains all three status rows under a single `statusOptions` object, the
  pre-existing rows and `backlog.projectNumber` are unchanged, and every other key is preserved
