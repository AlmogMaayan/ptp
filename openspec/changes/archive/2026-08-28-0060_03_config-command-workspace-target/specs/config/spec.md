# config Specification Delta

## MODIFIED Requirements

### Requirement: Interactive config editor command

The system SHALL provide a `/ptp:config` command that interactively edits ptp's layered
configuration files. The command SHALL be a thin entry point that delegates its methodology to a
`ptp-config` skill. The flow SHALL, in order: (1) let the user select the **target** config layer
— user/global (`~/.claude/ptp/config.json`), project (`<repo>/.claude/ptp/config.json`), or
workspace (`<workspace-root>/.claude/ptp/config.json`, offered under the conditions the *Workspace
config target in the interactive editor* requirement states); (2)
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

`telemetry.root` SHALL remain **repository**-relative and SHALL continue to be validated as resolving
strictly below the repository root even when the workspace target is selected; it SHALL NOT be
re-anchored to the workspace root.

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

- **WHEN** the user sets `telemetry.root` with the workspace target selected
- **THEN** the accepted value is still a repository-relative path resolving strictly below the
  repository root, and a value anchored to the workspace root instead is rejected and re-prompted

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
