## MODIFIED Requirements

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
the existing `codex`, `review`, `roles`, `telemetry`, and `parallel` parents. The specification SHALL NOT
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
  pre-existing key in the file — including the `codex`, `review`, `roles`, `telemetry`, `parallel`, and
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
number that board is**. Resolution SHALL read the global config (`~/.claude/ptp/config.json`) and then
the project config (`<repo>/.claude/ptp/config.json`), with the project value overriding the global value
key-by-key — the identical two files and precedence used to resolve `codex.mode`, `review.*`,
`telemetry.*`, `roles.main`, and `parallel.*`.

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
its default, the two-layer precedence, and the forgiving-reader posture.

#### Scenario: Defaults when no config is present

- **WHEN** neither the global nor the project config file exists, or neither defines any `backlog.*` key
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
