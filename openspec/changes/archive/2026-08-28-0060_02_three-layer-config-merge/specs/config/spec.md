## MODIFIED Requirements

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

### Requirement: backlog.* resolves from layered config with a forgiving per-key reader

ptp SHALL define exactly **two** scalar configuration parameters under a single `backlog` parent with the
JSON shape `{ "backlog": { "projectOwner": "<string>", "projectNumber": <integer> } }`, naming
respectively **which GitHub organization or user login owns the project board** and **which project
number that board is**. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`,
restating neither its layer list nor its precedence — the identical layers and precedence used to
resolve `codex.mode`, `review.*`, `telemetry.*`, `roles.main`, and `parallel.*`.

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
