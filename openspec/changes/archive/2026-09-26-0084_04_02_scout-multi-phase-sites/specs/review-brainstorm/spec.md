## ADDED Requirements

### Requirement: brainstorm-full holds one scout map across its phases

`/ptp:brainstorm-full` SHALL parse and strip the `scout:on|off` token before any other use of its
argument text, per `ptp-run-at-model`'s scout
gate, refusing an invalid token before the branch guard, and pass the effective decision to
`ptp-brainstorm-full` as its `scout` input. With the gate
`on`, the skill SHALL run the brainstorm scout pre-step once, in the outer session, on the Phase A
`ptp-run-at-model` call, and SHALL hand that same checked map as part (i) to Phase A and to the
Phase B call, never re-running the scout for Phase B. Before Phase B it SHALL omit part (i), with
the pre-step's one-line omission note, when a map line cites a path inside the change's folder or
its epic container. A failed pre-step SHALL NOT STOP the flow. With the gate `off`, no pre-step SHALL
run and both phase prompts SHALL be byte-identical to today's. Phase A, the brainstorm-gate, Phase B,
the terminal states, the pre-resolved `codex.mode` and the `tdd-plugin` dispatch line SHALL be
unchanged, and a behavior-test fixture beside the skill SHALL pin both the pre-step and that
unchanged orchestration.

#### Scenario: One scout, three consumers

- **WHEN** the gate is `on` and the map cites only source files
- **THEN** the scout runs once, Phase A and Phase B both carry that map as part (i), and the Phase 2 reviewer receives it through the Phase B run

#### Scenario: A map citing the rewritten brainstorm is dropped for Phase B

- **WHEN** the map cites `openspec/changes/<change-id>/brainstorm.md`, which Phase A then rewrites
- **THEN** Phase B carries no part (i), and the omission line is reported

#### Scenario: Gate off changes nothing

- **WHEN** no `scout:` token is given and `brainstorm.scout` is unset
- **THEN** no scout runs and the Phase A and Phase B prompts are byte-identical to today's

#### Scenario: Reordering the phases fails the harness

- **WHEN** the scout pre-step section is moved after `## Phase A` in `skills/ptp-brainstorm-full/SKILL.md`
- **THEN** `node scripts/ptp-skill-behavior-tests.js` prints a `FAIL ptp-brainstorm-full` line and exits non-zero
