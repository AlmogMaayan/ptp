## ADDED Requirements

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
the same slot does. It SHALL NOT alter the resolution of `telemetry.mode` or any other key already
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
  and STOPs on nothing, before any subagent spawn or Codex shell-out, and the `telemetry.mode`
  resolution in that slot is unaffected

#### Scenario: Resolving the value changes no behavior in this change

- **WHEN** `tdd-plugin` is set to `superpowers` or `ptp`, or left unset, and any ptp apply gate,
  review loop, planner, or main run runs
- **THEN** its behavior is identical to what it would be before this key existed, because no consumer
  reads the resolved value in this change
