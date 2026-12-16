# effort-rubric Specification Delta

## ADDED Requirements

### Requirement: The model+effort decision table is a non-exhaustive anchor set covering opus.medium and sonnet.low

The model+effort rubric SHALL be stated authoritatively in `commands/effort.md` (step 3's signal
table and step 4's decision table) and mirrored in `commands/plan.md` under *Model + effort rubric for
`/ptp:apply`*. Where the two disagree, `commands/effort.md` SHALL win, and `commands/plan.md` SHALL
say so.

Model and effort SHALL be two independent dials. The step-4 decision table SHALL be presented as a set
of **non-exhaustive calibration anchors**, not as an enumeration of the legal pairs: any
`{model}` × `{effort}` combination SHALL be a valid recommendation when the two dials independently
point there. Where more than one row matches a change, the row with the **more specific condition**
SHALL win; the `sonnet | low` and `opus | medium` rows SHALL be understood as strictly narrower than the
rows they overlap, so a change matching both a broad row and one of them resolves to the narrower row.
Row order SHALL remain a capability ladder and SHALL NOT be read as a first-match order. The valid effort tokens SHALL remain exactly `low`, `medium`, `high`, and `xhigh`, and
the valid models SHALL remain exactly `haiku`, `sonnet`, and `opus` — this requirement adds no token
and removes none.

This capability governs the `{model}.{effort}` pair written to `openspec/changes/<id>/effort.md`, which
`commands/effort.md` scopes to the default `roles.main=claude` direction. The `roles.main=codex`
preamble in `commands/effort.md` SHALL be untouched by this capability: when Codex is the main agent the
runtime model still comes from `codex.model` and the runtime reasoning effort still comes solely from
`codex.reasoningEffort`, while the `{model}.{effort}` line keeps this rubric's vocabulary so the file
stays parseable. Making `opus.medium` and `sonnet.low` reachable therefore changes nothing about how a
Codex main run resolves its model or effort.

The decision table SHALL contain a row recommending `opus` with effort `medium`, conditioned on the
compound condition that an opus trigger has fired (broad blast radius or opus-triggering subject
matter) **and** `tasks.md` leaves no design judgment open. That row's condition SHALL itself exclude the
executional-risk categories (concurrency, invariants, security, auth, data migration), so an
executional-risk change SHALL NOT reach `opus.medium` by matching this row; it SHALL continue to match
the pre-existing `Security / concurrency / migration (any size)` row or the deep/subtle `xhigh` row. The decision table SHALL also contain a row
recommending `sonnet` with effort `low` for mechanical work in a sonnet-scope change whose `tasks.md`
leaves no design judgment open. Both new rows SHALL express that condition with the same wording the
round-down trigger uses, so that each is demonstrably the narrower of the rows it overlaps and
demonstrably already carries the trigger's condition.
Both rows SHALL be positioned so the table continues to read top-to-bottom in increasing capability:
`haiku·low`, `sonnet·low`, `sonnet·medium`, `sonnet·high`, `opus·medium`, `opus·high`, `opus·high`,
`opus·xhigh`.

No pre-existing row SHALL change its condition text, its recommended model, or its effort. The opus
triggers in `commands/effort.md` step 3 (concurrency/locking/race conditions, security/auth/
permissions/encryption, database migration/schema change, novel architecture pattern, cross-app or
cross-service coordination) and the Opus model bullet in `commands/plan.md` SHALL remain unweakened.

The strict output contract SHALL be unchanged: line 1 of `openspec/changes/<id>/effort.md` remains
exactly `{model}.{effort}`, lowercase and dot-joined, line 2 empty, lines 3+ the justification.

#### Scenario: An opus-triggering change with a fully-specified tasks.md reaches opus.medium from the table

- **WHEN** a change has broad blast radius or contract subtlety sufficient to fire an opus trigger, and
  its `tasks.md` names the file to touch, the concrete edit, and the verification for each task
- **THEN** the recommendation resolves to `opus.medium` directly from a decision-table row, with no
  manual override of the table, and line 1 of `effort.md` reads exactly `opus.medium`

#### Scenario: A pair absent from the table is still a legal recommendation

- **WHEN** the two dials independently point to a `{model}` × `{effort}` combination that no table row
  enumerates
- **THEN** that combination is a valid recommendation, because the table is stated to be a
  non-exhaustive anchor set rather than the list of legal pairs

#### Scenario: Existing recommendations are unaffected

- **WHEN** a change matches one of the six pre-existing table rows and the round-down trigger does not
  fire
- **THEN** it receives the same `{model}.{effort}` pair it received before this change, and every
  previously written `effort.md` remains valid and parseable by its consumers

### Requirement: A tasks.md detail round-down trigger governs the effort dial and outranks the round-up rule

The rubric SHALL define a **round-down trigger** stated once in `commands/effort.md` step 4, below the
decision table, and mirrored in `commands/plan.md` immediately after the round-up rule. The step-3
signal row for a detailed `tasks.md` SHALL point at that trigger rather than restating it as
independent advisory prose.

The trigger SHALL fire when `tasks.md` is written at a level of detail that leaves no design judgment
open during implementation — each task naming the file to touch, the concrete edit to make, and how to
verify it, so the implementer transcribes decisions rather than making them. The verification half of
that test SHALL be satisfiable either per task or by a verification section that maps back to the same
edits and to `proposal.md > Success criteria`; a per-task `Verify:` clause SHALL NOT be required
literally on every task. The test SHALL be about whether any decision is left open, not about the
presence of a keyword. When it fires, the EFFORT
dial SHALL be rounded down exactly one step (`xhigh`→`high`, `high`→`medium`, `medium`→`low`), and the
justification SHALL say so.

The round-down SHALL NOT be applied twice on the same condition. The `sonnet | low` and `opus | medium`
rows already encode this trigger in their own conditions, so when the selected anchor row is one of
those two, the row's effort SHALL be taken as written and SHALL NOT be lowered again — an
`opus | medium` match resolves to `opus.medium`, never to `opus.low`. The rubric prose SHALL state this
explicitly.

The trigger SHALL be bounded by four conditions:

1. **EFFORT dial only.** It SHALL NEVER lower the MODEL dial. A fired opus trigger SHALL still resolve
   to `opus`.
2. **One step, never two.** `xhigh` SHALL round down to `high` and never to `medium`; `low` SHALL be
   the floor.
3. **Precedence.** When a change straddles two levels **and** this trigger fires, this trigger SHALL
   win on the EFFORT dial and the justification MUST name it. The round-up rule SHALL retain full
   force on the MODEL dial, and SHALL retain force on the EFFORT dial for straddles unrelated to
   `tasks.md` detail. The round-up rule SHALL NOT be deleted, narrowed, or re-scoped.
4. **Executional-risk carve-out.** The trigger SHALL NOT fire when the risk is executional rather than
   design. Concurrency, invariants, security, auth, and data migration SHALL keep their `high` or
   `xhigh` effort regardless of how precisely `tasks.md` is written.

#### Scenario: The round-down trigger outranks a competing round-up

- **WHEN** a change straddles two levels on the effort dial, so the round-up rule would raise it, and
  its `tasks.md` simultaneously leaves no design judgment open
- **THEN** the effort dial rounds down one step rather than up, and the justification names the
  round-down trigger as the reason

#### Scenario: The trigger never lowers the model dial

- **WHEN** the round-down trigger fires on a change whose subject matter fired an opus trigger
- **THEN** the model remains `opus` and only the effort token is lowered, most commonly producing
  `opus.medium`

#### Scenario: Executional risk blocks the round-down

- **WHEN** a concurrency, invariants, security, auth, or data-migration change has a `tasks.md` that
  names the file, the edit, and the verification for every task
- **THEN** the round-down trigger does not fire, the change does not match the `opus | medium` row
  (whose condition excludes those categories), and the recommendation keeps its `high` or `xhigh`
  effort

#### Scenario: The round-down is not applied a second time to a row that already encodes it

- **WHEN** a change matches the `opus | medium` row (an opus trigger fired and its `tasks.md` leaves no
  design judgment open), which is the same condition the round-down trigger fires on
- **THEN** the recommendation is `opus.medium` — the row's effort stands as written and the trigger is
  not applied again to produce `opus.low`

#### Scenario: The round-down is capped at one step

- **WHEN** the round-down trigger fires on a change whose anchor row recommends `xhigh`
- **THEN** the effort resolves to `high`, never to `medium` or lower
