## MODIFIED Requirements

### Requirement: Review steps render as inferred and tolerate marker absence

`/ptp:status` SHALL render the brainstorm review and plan review steps by PREFERRING the durable
review-convergence marker when it is present, and FALLING BACK to the inferred / not-tracked value when it
is absent. For the brainstorm review row it SHALL read `openspec/changes/<change-id>/stages/brainstorm.json`;
for the plan review row it SHALL read `openspec/changes/<change-id>/stages/plan.json`. When the marker file
is present and well-formed (valid JSON carrying a `terminalState` whose value is one of `"converged"` or
`"cap-reached"`), the row SHALL render the marker authoritatively — distinguishing `converged` (reviewed
and clean) from `cap-reached` (reviewed but not converged) and surfacing the
reviewer set and iteration count when those fields are present. `cap-reached` SHALL be rendered as a
generic "reviewed but not converged" state rather than asserting a specific cause, because
`cap-reached` is written by a loop that hit its iteration cap, by a `/ptp:review-fix` pass that left
confirmed findings unfixed, AND by a `/ptp:review-fix` pass whose post-fix verification stayed unclean even
though every finding was applied; `/ptp:status` SHALL NOT claim the iteration cap was specifically hit and
SHALL NOT assert that findings necessarily remain open. When the
marker carries a valid `terminalState` but omits `reviewers` and/or `iterations`, OR carries those optional
fields with an unexpected type (e.g. `reviewers` not an array of strings, `iterations` not an integer), the
row SHALL still render the `terminalState` authoritatively and simply omit the unusable part of the note
(it SHALL NOT error and SHALL NOT fall back on account of a missing or mistyped optional field). The same
tolerance SHALL apply to an optional field that is correctly typed but carries a semantically odd value
(e.g. `iterations: 0` or a negative integer, an empty `reviewers` array, or a `reviewers` entry outside
`{"ptp","codex"}`): such a value SHALL be rendered best-effort or omitted from the note, and SHALL
NOT cause an error or a fallback — only a missing/invalid `terminalState` or a missing/mismatched `kind`
triggers fallback. A
`terminalState` whose value is neither `"converged"` nor `"cap-reached"` SHALL be treated as malformed
(fall back). A marker whose `kind` field is absent, or is present but does NOT match the row it was read for (e.g. a
`stages/plan.json` whose `kind` is missing or is not `"plan"`), SHALL be treated as malformed for that row
(fall back), so a mis-stamped, wrong-row, or kind-less file never renders an authoritative-but-wrong cell.
A well-formed marker therefore requires BOTH a valid `terminalState` AND a `kind` matching the row. When the marker file is absent, unreadable, or malformed (not valid JSON, missing the
required `terminalState`, carrying a `terminalState` value other than `"converged"` / `"cap-reached"`, or
missing/mismatching the required `kind`), `/ptp:status` SHALL fall back to the inferred / not-tracked value exactly as
established by `0014_01`, SHALL NOT error, and SHALL NOT treat a missing or malformed marker as a missing
artifact. The two review rows SHALL always appear in the table. `/ptp:status` SHALL only READ the marker:
it SHALL NOT create, repair, overwrite, or delete it, and SHALL NOT run a branch guard.

`reviewers` names the review **phases** that ran, each by the skill set that governs it — not the agent
that filled the role — which is why its members are the same in either `roles.main` direction. The main
phase's identity is the literal `"ptp"`. A reader SHALL accept the legacy literal `"superpowers"` as
naming that same main-phase identity wherever `"ptp"` is specified here, so a marker written before the
Superpowers migration is read exactly as an equivalent `"ptp"` marker; a writer SHALL emit `"ptp"` only
and SHALL NOT rewrite a stored legacy value. The alias is owned by the `superpowers-migration` capability
and is restated here because a reader that missed it would fail silently rather than error.

#### Scenario: Present marker renders authoritatively

- **WHEN** `stages/brainstorm.json` exists and is well-formed with `kind: "brainstorm"`, `terminalState: "converged"`, `reviewers: ["ptp","codex"]`, and `iterations: 2`
- **THEN** the brainstorm review row renders as converged, surfacing the reviewer set and iteration count, rather than inferred / not-tracked

#### Scenario: cap-reached is distinguished from converged

- **WHEN** `stages/plan.json` exists and is well-formed with `kind: "plan"` and `terminalState: "cap-reached"`
- **THEN** the plan review row renders as a generic "reviewed but not converged" state, visibly distinct from a converged marker, without asserting that the iteration cap was specifically hit and without asserting that findings necessarily remain open (since `/ptp:review-fix` also writes `cap-reached` both when it leaves findings unfixed AND when every finding was applied but the post-fix verification stayed unclean)

#### Scenario: Absent marker falls back to the inferred value

- **WHEN** no `stages/<kind>.json` marker exists for the change
- **THEN** the corresponding review row renders the inferred / not-tracked value exactly as under `0014_01`, and the command does not error

#### Scenario: Malformed marker falls back without erroring

- **WHEN** a `stages/<kind>.json` file exists but is unreadable, is not valid JSON, lacks `terminalState`, or carries a `terminalState` value other than `"converged"` / `"cap-reached"`
- **THEN** the corresponding review row falls back to the inferred / not-tracked value (treated exactly like an absent marker) and the command does not error

#### Scenario: Marker with a valid terminalState but missing or mistyped optional fields still renders

- **WHEN** a `stages/<kind>.json` file is valid JSON with a `kind` matching the row and `terminalState: "converged"` (or `"cap-reached"`) but omits `reviewers` and/or `iterations`, or carries them with an unexpected type
- **THEN** the row still renders the `terminalState` authoritatively (converged vs cap-reached) and simply omits the unusable part of the reviewer/iteration note, without erroring and without falling back

#### Scenario: Marker with a semantically odd but correctly typed optional field still renders

- **WHEN** a `stages/<kind>.json` file is valid JSON with a matching `kind` and a valid `terminalState` but carries an optional field with a correctly typed yet semantically odd value (e.g. `iterations: 0`, an empty `reviewers: []`, or a `reviewers` entry outside `{"ptp","codex"}`)
- **THEN** the row still renders the `terminalState` authoritatively and renders the odd optional value best-effort or omits it from the note, without erroring and without falling back (only an invalid `terminalState` or a missing/mismatched `kind` triggers fallback)

#### Scenario: Marker whose kind is missing or does not match the row falls back

- **WHEN** `stages/plan.json` is valid JSON with a valid `terminalState` but its `kind` field is absent, or is present but not `"plan"` (a kind-less, mis-stamped, or wrong-row file)
- **THEN** the plan review row treats the marker as malformed and falls back to the inferred / not-tracked value, rather than rendering an authoritative-but-wrong cell, and the command does not error

#### Scenario: Status writes nothing

- **WHEN** `/ptp:status` reads a review marker for any change
- **THEN** it only reads the file — it creates, repairs, overwrites, or deletes no marker, edits no file, and runs no branch guard


#### Scenario: A legacy reviewer value is not treated as semantically odd

- **WHEN** `stages/plan.json` is well-formed and carries `reviewers: ["superpowers","codex"]`
- **THEN** `/ptp:status` renders the reviewer note exactly as it would for `["ptp","codex"]`, neither omitting it as an out-of-domain value nor falling back
