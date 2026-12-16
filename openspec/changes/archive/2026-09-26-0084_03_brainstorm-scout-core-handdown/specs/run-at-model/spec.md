## ADDED Requirements

### Requirement: A main run may receive a scout map only as an index, never as evidence

`ptp-run-at-model` step 5 SHALL list an optional part (i) after part (h) as a pointer to
`skills/ptp-run-at-model/references/scout-prestep.md`, which SHALL own the part as a sibling of part
(f) under the same opt-in and supplier-side rules. The part SHALL carry the map verbatim under the
header `Scout map — INDEX, NOT EVIDENCE` and instruct the main run to use it only to choose where to
look first, to cite code it itself read for every capsule fact or finding, never to cite a map line,
to drop a map line its own read does not confirm, and to re-scan rather than read a gap as absence of
impact. A caller SHALL NOT supply a map that failed the map check or cites a file its own flow has
since modified. Under `main=codex` the same part SHALL be carried inline in `$WORK_PROMPT`. With the
part absent, the spawned prompt SHALL be byte-identical to today's. The `SKILL.md` body SHALL stay
within its 10000-word budget.

#### Scenario: An uncited map claim is rejected

- **WHEN** the map lists a consumer the main run never read
- **THEN** the capsule does not state that consumer from the map; it cites code the run read, or omits the claim

#### Scenario: No map, no change

- **WHEN** the caller supplies no map
- **THEN** the spawned prompt carries no part (i) and is byte-identical to today's

### Requirement: The scout is spawned only by an outer session at its configured Claude model

The reference SHALL own a *Brainstorm scout pre-step* run only by an outer session: it SHALL resolve
`models.brainstorm-scout` through the layered configuration (a layer counts only when it matches the
`model:` grammar, else `sonnet.medium`, never STOPping, under either `roles.main`), spawn
`ptp:ptp-brainstorm-scout` in the foreground at that model with the effort directive, and run the
map check. A failed check, spawn error, or empty result SHALL omit part (i) with one line and SHALL
NOT STOP or retry. A main run SHALL NOT spawn the scout, and a caller-side `model:` token SHALL NOT
retarget it. The reference SHALL record the scout's spawn-site audit verdict.

#### Scenario: A failed check omits the hand-down

- **WHEN** the check exits non-zero
- **THEN** the main run is spawned without part (i) and the command continues
