## MODIFIED Requirements

### Requirement: Workflow review agent reports its effective threshold and below-threshold findings

The workflow review agent's returned JSON object SHALL carry a `minSeverity` field alongside its existing
`terminalState`, `mainFixes`, `reviewerFixes`, `openFindings`, and `notes` fields. Its value SHALL be
the effective resolved threshold in lowercase canonical form (`"low"`, `"medium"`, `"high"`, or
`"critical"`), never the raw config text, and SHALL be emitted on every run including runs at the default
`low`. The fix-count fields are role-named: `mainFixes` and `reviewerFixes` count
confirmed in-scope fixes, and `openFindings` counts open **in-scope** findings — below-threshold findings
SHALL NOT be folded into it.

Below-threshold findings SHALL NEVER be silently dropped. The agent's `notes` field SHALL carry a
`Below threshold — not blocking convergence (minSeverity = <value>)` listing, sourced from the last
completed review pass of each phase that ran, naming each such finding with its severity label and an
explicit `unconfirmed` marker, and rendering the literal word `None` when the bucket is empty.

The below-threshold listing and the agent's existing `Codex phase skipped (mode=…)` note SHALL be
additive rather than mutually exclusive: when both apply, `notes` SHALL carry both, on separate lines,
with the mode-skip line first. Neither message SHALL replace, truncate, or suppress the other.

`workflows/ptp-full-apply.js` SHALL declare `minSeverity` as an optional string property of its review
result schema so the field survives the structured-output boundary. It SHALL NOT be added to that schema's
`required` list, and an absent value SHALL be read as `low`, so a review result produced without the field
neither fails a story nor renders blank. The property SHALL NOT be constrained to an enum: unlike
`terminalState`, whose enum the run gate keys on, this field is reporting-only and an out-of-domain value
SHALL NOT be able to fail an otherwise converged story. The `terminalState` enum, the
`BOTH_PHASES_DONE` convergence gate, the halt record, the three-bucket membership rules, and the apply
result schema SHALL be unchanged.

The `/ptp:full-apply` terminal report's per-story outcome table SHALL surface each story's returned
`minSeverity` beside its `terminalState`, rendering `low` when the field is absent, and the report's
existing never-silent `notes` rule SHALL extend to the below-threshold listing so that a story which
converged with unfixed below-threshold findings is never presented as one where the reviewer found
nothing.

The fix-count fields SHALL be role-named rather than agent-named, and the agent that filled each role
SHALL be carried explicitly: the result SHALL also carry optional `mainAgent` and `reviewerAgent`
string fields naming the agent that ran each phase (`"claude"` or `"codex"`), so no information the
previously agent-named fields carried is lost. `workflows/ptp-full-apply.js` SHALL declare
`mainFixes`, `reviewerFixes`, `mainAgent` and `reviewerAgent` as optional properties of its review
result schema and SHALL add none of them to `required`.

Precedence SHALL be resolved per role rather than per pair, the four fields being independently optional:
for each role the reader SHALL prefer the role-named field when present and fall back to that role's legacy
field otherwise, so a mixed result is read correctly instead of being undefined.

A result produced before the rename — carrying `superpowersFixes` and `codexFixes` and neither new
fix-count field — SHALL be read by mapping `superpowersFixes` onto `mainFixes` and `codexFixes` onto
`reviewerFixes`, with `mainAgent` read as `"claude"` and `reviewerAgent` as `"codex"` — the pairing
implied by `roles.main`'s default. Those two agent values SHALL be reported as **inferred**, not as
recorded: the agent-named fields do not predate `roles.main`, so a legacy result produced under
`roles.main = codex` carries the opposite pairing and the payload does not distinguish the two. The
mapped **counts** are exact regardless; only the agent labels are inferred, and a reader SHALL NOT present
them as evidence of which agent ran. Unknown SHALL likewise be decided per role, not per
pair: for a role whose role-named field **and** whose corresponding legacy field are both absent, that
role's count SHALL be reported as unknown — independently of whether the other role resolved — and `0`
SHALL NOT be substituted for an absent value. A result in which neither role resolves therefore reports
both counts unknown.
#### Scenario: Returned payload names the effective threshold

- **WHEN** the review agent finishes a story with the resolved threshold `high`
- **THEN** its returned JSON carries `"minSeverity": "high"` alongside `terminalState` and the fix counts

#### Scenario: Default run still names its threshold

- **WHEN** the review agent finishes a story with no `review.minSeverity` configured
- **THEN** its returned JSON carries `"minSeverity": "low"` and its `notes` renders the below-threshold
  section as `None`, so the reader can distinguish an empty bucket from an omission

#### Scenario: Below-threshold findings are listed in notes

- **WHEN** a phase's last review pass produced a Medium and a Low finding under the threshold `high`
- **THEN** the agent's `notes` carries a `Below threshold — not blocking convergence (minSeverity = high)`
  listing naming both findings with their severity labels and an `unconfirmed` marker

#### Scenario: Absent minSeverity does not fail a story

- **WHEN** a review result arrives without a `minSeverity` field (for example from a resumed run
  journalled before this change)
- **THEN** the schema accepts it because the field is optional, the story's outcome and bucket are
  determined by `terminalState` exactly as before, and the report renders the threshold as `low`

#### Scenario: Convergence gate is unaffected by the threshold

- **WHEN** a story's review returns `terminalState: "BOTH_PHASES_DONE"` with `minSeverity: "critical"` and
  a non-empty below-threshold bucket
- **THEN** the workflow treats the story as gate-success and proceeds to the next story exactly as today,
  and the terminal report surfaces both the `critical` threshold and the below-threshold listing for that
  story

#### Scenario: A mode-skipped run at a raised threshold reports both notes messages

- **WHEN** a story's review converges with a Codex reviewer skipped by `codex.mode` and a non-empty
  below-threshold bucket under the threshold `high`
- **THEN** the returned `notes` carries the `Codex phase skipped (mode=…)` line and, on a separate line
  after it, the `Below threshold — not blocking convergence (minSeverity = high)` listing, with neither
  message suppressing the other

#### Scenario: Outcome table surfaces the per-story threshold

- **WHEN** the `/ptp:full-apply` terminal report renders its per-story outcome table
- **THEN** each row shows that story's `minSeverity` beside its review `terminalState`, so a reader can
  tell which threshold each story converged at


#### Scenario: A legacy agent-named result still yields fix counts

- **WHEN** a review result carries `superpowersFixes: 3` and `codexFixes: 1` and neither `mainFixes` nor `reviewerFixes`
- **THEN** it is read as `mainFixes: 3`, `reviewerFixes: 1`, `mainAgent: "claude"`, `reviewerAgent: "codex"`, and no field is reported as `0` on account of the rename

#### Scenario: A mixed result resolves each role on its own field

- **WHEN** a review result carries `mainFixes: 2` and `codexFixes: 5`, with neither `reviewerFixes` nor `superpowersFixes`
- **THEN** the main role reads `2` from its role-named field and the reviewer role falls back to `5` from its legacy field, `reviewerAgent` reads as `"codex"`, and neither role is reported as unknown or `0` because the other role used the other naming

#### Scenario: An absent fix count is unknown, not zero

- **WHEN** a review result carries neither the role-named nor the legacy agent-named fix-count pair
- **THEN** the fix counts are reported as unknown with that reason, and no zero is rendered in their place
