# effort-rubric Specification Delta

## MODIFIED Requirements

### Requirement: The model+effort decision table is a non-exhaustive anchor set covering opus.medium and sonnet.low

The model+effort rubric SHALL be stated authoritatively in `commands/effort.md` (step 3's signal
table and step 4's decision table) and SHALL have **no mirror**. `commands/plan.md` SHALL point at
`commands/effort.md` as the rubric's only owner and SHALL contain no copy of the signal table, the
decision table, the effort dial definitions, or the round-down trigger.

Model and effort SHALL be two independent dials. The step-4 decision table SHALL be presented as a set
of **non-exhaustive calibration anchors**, not as an enumeration of the legal pairs: any
`{model}` × `{effort}` combination SHALL be a valid recommendation when the two dials independently
point there. Where more than one row matches a change, the row with the **more specific condition**
SHALL win; the `sonnet | low` and `opus | medium` rows SHALL be understood as strictly narrower than the
rows they overlap, so a change matching both a broad row and one of them resolves to the narrower row.
Row order SHALL remain a capability ladder and SHALL NOT be read as a first-match order. The valid effort
tokens SHALL remain exactly `low`, `medium`, `high`, and `xhigh`, and the valid models SHALL remain exactly
`haiku`, `sonnet`, and `opus` — this requirement adds no token and removes none.

This capability governs the `{model}.{effort}` pair written to `openspec/changes/<id>/effort.md`, which is a
**complexity recommendation only** and never a runtime setting. When `roles.main` resolves to `codex` the
runtime model comes from `codex.model` and the runtime reasoning effort **solely** from
`codex.reasoningEffort`, both resolved by `ptp-codex-mode`; that invariant SHALL remain owned by
`ptp-agent-roles`, `ptp-codex-mode` and `ptp-run-at-model`. `commands/effort.md` SHALL state it in a single
sentence and SHALL NOT resolve `roles.main` in apply mode, because with nothing persisted about it the
resolution has no observable effect on the output.

The decision table SHALL contain a row recommending `opus` with effort `medium`, conditioned on the
compound condition that an opus trigger has fired (broad blast radius or opus-triggering subject
matter) **and** `tasks.md` leaves no design judgment open. That row's condition SHALL itself exclude the
executional-risk categories (concurrency, invariants, security, auth, data migration), so an
executional-risk change SHALL NOT reach `opus.medium` by matching this row; it SHALL continue to match
the pre-existing `Security / concurrency / migration (any size)` row or the deep/subtle `xhigh` row. The
decision table SHALL also contain a row recommending `sonnet` with effort `low` for mechanical work in a
sonnet-scope change whose `tasks.md` leaves no design judgment open. Both rows SHALL express that condition
with the same wording the round-down trigger uses, so that each is demonstrably the narrower of the rows it
overlaps and demonstrably already carries the trigger's condition.
Both rows SHALL be positioned so the table continues to read top-to-bottom in increasing capability:
`haiku·low`, `sonnet·low`, `sonnet·medium`, `sonnet·high`, `opus·medium`, `opus·high`, `opus·high`,
`opus·xhigh`.

No pre-existing row SHALL change its condition text, its recommended model, or its effort. The opus
triggers in `commands/effort.md` step 3 (concurrency/locking/race conditions, security/auth/
permissions/encryption, database migration/schema change, novel architecture pattern, cross-app or
cross-service coordination) SHALL remain unweakened.

The persisted output contract SHALL be: `openspec/changes/<id>/effort.md` contains **exactly one line**,
`{model}.{effort}`, lowercase and dot-joined with no prefix, suffix, label, or backticks, followed by a
trailing newline — and nothing else. No blank line, no justification, no headers, and no note about the
main agent SHALL be persisted. `/ptp:effort`'s on-screen report SHALL be the single line
`effort: <model>.<effort>`.

#### Scenario: An opus-triggering change with a fully-specified tasks.md reaches opus.medium from the table

- **WHEN** a change has broad blast radius or contract subtlety sufficient to fire an opus trigger, and
  its `tasks.md` names the file to touch, the concrete edit, and the verification for each task
- **THEN** the recommendation resolves to `opus.medium` directly from a decision-table row, with no
  manual override of the table, and `effort.md` reads exactly `opus.medium`

#### Scenario: A pair absent from the table is still a legal recommendation

- **WHEN** the two dials independently point to a `{model}` × `{effort}` combination that no table row
  enumerates
- **THEN** that combination is a valid recommendation, because the table is stated to be a
  non-exhaustive anchor set rather than the list of legal pairs

#### Scenario: A newly written effort.md is one line

- **WHEN** `/ptp:effort` or `/ptp:plan` writes `openspec/changes/<id>/effort.md`
- **THEN** the file's entire content is one `{model}.{effort}` line plus a trailing newline, with no blank
  second line, no justification, and no `roles.main=codex` note

#### Scenario: Existing consumers parse the one-line file unchanged

- **WHEN** `ptp-run-at-model`'s read-from-`effort.md` target or `full-apply-review-target`'s review-model
  derivation reads a one-line `effort.md`
- **THEN** each parses line 1 exactly as before and resolves the same target it would have resolved from the
  former two-part file

#### Scenario: A legacy multi-line effort.md still resolves

- **WHEN** a consumer reads an `effort.md` written under the previous two-part contract
- **THEN** it still parses line 1 and resolves normally — landing this change rewrites no existing
  `effort.md`, which is reshaped only when `/ptp:effort` or `/ptp:plan` is deliberately re-run over that
  change

### Requirement: A tasks.md detail round-down trigger governs the effort dial and outranks the round-up rule

The rubric SHALL define a **round-down trigger** stated once in `commands/effort.md` step 4, below the
decision table, and mirrored nowhere. The step-3 signal row for a detailed `tasks.md` SHALL point at that
trigger rather than restating it as independent advisory prose.

The trigger SHALL fire when `tasks.md` is written at a level of detail that leaves no design judgment
open during implementation — each task naming the file to touch, the concrete edit to make, and how to
verify it, so the implementer transcribes decisions rather than making them. The verification half of
that test SHALL be satisfiable either per task or by a verification section that maps back to the same
edits and to the change's stated outcomes — `proposal.md > Success criteria` where that conditional section
exists, and otherwise the automated checks the change's own verification depends on; a per-task `Verify:`
clause SHALL NOT be required literally on every task. The test SHALL be about whether any decision is left
open, not about the presence of a keyword. When it fires, the EFFORT
dial SHALL be rounded down exactly one step (`xhigh`→`high`, `high`→`medium`, `medium`→`low`), and the
reasoning that selects the dial SHALL rest on the trigger.

The "SHALL say so" obligation SHALL be discharged **wherever a justification exists**, and only there. In
**apply** mode no justification exists: `effort.md` persists none and the on-screen report is the single
line `effort: <model>.<effort>`, so the obligation binds the internal reasoning that picks the dial and
produces no output of its own. In **fix** mode, whose two-part block carries a justification, that
justification SHALL name the trigger. Neither mode SHALL be read as requiring a justification line in
`effort.md` or a second reported line in apply mode.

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
   win on the EFFORT dial, and wherever a justification is emitted (fix mode) it MUST name the
   trigger. The round-up rule SHALL retain full
   force on the MODEL dial, and SHALL retain force on the EFFORT dial for straddles unrelated to
   `tasks.md` detail. The round-up rule SHALL NOT be deleted, narrowed, or re-scoped.
4. **Executional-risk carve-out.** The trigger SHALL NOT fire when the risk is executional rather than
   design. Concurrency, invariants, security, auth, and data migration SHALL keep their `high` or
   `xhigh` effort regardless of how precisely `tasks.md` is written.

#### Scenario: The round-down trigger outranks a competing round-up

- **WHEN** a change straddles two levels on the effort dial, so the round-up rule would raise it, and
  its `tasks.md` simultaneously leaves no design judgment open
- **THEN** the effort dial rounds down one step rather than up; in fix mode the emitted justification names
  the round-down trigger, and in apply mode the single reported `effort: <model>.<effort>` line carries the
  rounded-down value with no justification line added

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

#### Scenario: The trigger's test survives a proposal with no Success criteria section

- **WHEN** the change's compact `proposal.md` carries no `## Success criteria` section and its `tasks.md`
  discharges verification per task
- **THEN** the trigger's verification half is satisfied by those per-task checks, and the absence of the
  section neither blocks nor forces the round-down

### Requirement: Fix mode writes no file and never overwrites effort.md

Fix mode SHALL emit its recommendation as a **two-part block** to its caller: line 1 exactly
`{model}.{effort}` — lowercase, dot-joined, with no prefix, suffix, label, or backticks — line 2
empty, and lines 3+ a short justification naming the signals that decided each dial. That block is
**ephemeral**, and its justification is the caller's only record of the score; it is deliberately **not**
the one-line shape apply mode persists to `openspec/changes/<id>/effort.md`, and `commands/effort.md` SHALL
state the fix block self-containedly rather than by reference to apply mode's persisted shape.

Because fix mode creates and modifies no file, the branch-safety preamble that protects the apply
mode's `effort.md` write SHALL NOT run in fix mode: fix mode SHALL NOT stash, switch, or create a
branch.

Fix mode SHALL NOT write, create, overwrite, or truncate any file. In particular it SHALL NOT write
`openspec/changes/<id>/effort.md`, which SHALL remain the apply recommendation that `/ptp:apply` and
`ptp-full-apply` read, and it SHALL NOT introduce a durable sibling artifact for the fix
recommendation. The recommendation SHALL be ephemeral because its input is: a fix score is valid
only for the frozen finding set that produced it, and one review loop can produce a different set
on each iteration.

#### Scenario: A fix evaluation leaves effort.md untouched

- **WHEN** fix mode runs for a change whose `effort.md` reads `sonnet.medium` and whose fix
  recommendation is `opus.high`
- **THEN** `effort.md` still reads `sonnet.medium` afterwards, and a subsequent `/ptp:apply` for
  that change still runs at `sonnet.medium`

#### Scenario: The fix block keeps its justification

- **WHEN** fix mode scores a frozen finding set
- **THEN** it returns line 1, an empty line 2, and a 1–4 sentence justification — the one-line persisted
  shape does not apply to it, and no file is written

#### Scenario: No durable fix artifact is created

- **WHEN** fix mode completes and emits a recommendation
- **THEN** the change folder gains no new file, and the recommendation exists only in the returned
  block
