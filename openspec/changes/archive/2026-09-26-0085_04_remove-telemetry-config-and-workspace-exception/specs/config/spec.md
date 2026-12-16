## REMOVED Requirements

### Requirement: telemetry.mode and telemetry.root value selection

**Reason**: ptp no longer has a telemetry capability, so the editor no longer offers this key.

**Migration**: None.  A `telemetry` block already in a config file is left in place, unread.

### Requirement: telemetry.port value selection

**Reason**: ptp no longer has a telemetry capability, so the editor no longer offers this key.

**Migration**: None.  A `telemetry` block already in a config file is left in place, unread.

### Requirement: telemetry.retentionDays value selection

**Reason**: ptp no longer has a telemetry capability, so the editor no longer offers this key.

**Migration**: None.  A `telemetry` block already in a config file is left in place, unread.

## MODIFIED Requirements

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
