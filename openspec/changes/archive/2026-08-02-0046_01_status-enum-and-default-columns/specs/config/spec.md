# config — delta for `0046_01_status-enum-and-default-columns`

The configuration half: `backlog.statusOptions`'s recognized key set, its collision worked examples, and
the `/ptp:config` member menu all widen from five statuses to seven.

**No mechanism changes.** The forgiving per-status-key resolver, the STRICT editor, the replace-not-extend
rule, the collision rule, the written form, the idempotency comparison, and the two-level parent-shape
rule are all carried forward verbatim. `backlog.statusOptions` remains **one** registry entry of sixteen;
only its member set widens, so no parameter count changes anywhere.

**Scope note on the README obligation.** The first requirement below carries forward, verbatim, the
existing clause requiring the `README.md` Configuration section to state the key, its shape, its default,
the per-status-key precedence, and the forgiving-reader posture. The clause is unchanged, but the
**content** it obliges the README to state changes with the widened key set, and `README.md` is
deliberately **not** edited by this slice — it is `0046_04`'s, per
`proposal.md > Deliberate residue for later slices`. Between this slice and `0046_04` the README states
the pre-split five keys and the old default table. That gap is disclosed here rather than papered over by
weakening the clause, exactly as the `/ptp:backlog-add` gap is disclosed in `design.md` §8.

## MODIFIED Requirements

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

Resolution SHALL read the global config (`~/.claude/ptp/config.json`) and then the project config
(`<repo>/.claude/ptp/config.json`), with the project value overriding the global value **key by key** —
and, within this parameter, **status key by status key**. A layer whose file is missing or unreadable, is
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
