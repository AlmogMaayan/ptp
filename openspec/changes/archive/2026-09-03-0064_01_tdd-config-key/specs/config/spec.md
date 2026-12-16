## ADDED Requirements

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
