## ADDED Requirements

### Requirement: Dual-reviewer runs trim each document at most once

`/ptp:review-plan-full` and `ptp-review-brainstorm-full` SHALL pass the document names that Phase 1's loop returned as trimmed into the Phase 2 loop, as its already-trimmed input.  A missing list SHALL be passed as an empty one.  All other Phase 2 loop state SHALL start fresh.

#### Scenario: A document trimmed in Phase 1 breaches again in Phase 2

- **WHEN** Phase 1 trims `design.md` and ends `DONE`, and `design.md` then breaks the size check in Phase 2
- **THEN** Phase 2 does not trim it and runs no extra review for it
- **AND** the run ends in `PHASE 2 ARTIFACT BUDGET EXCEEDED`

#### Scenario: Another document can still be trimmed in Phase 2

- **WHEN** Phase 1 trimmed only `design.md`, and `tasks.md` breaks the size check in Phase 2
- **THEN** the Phase 2 loop may trim `tasks.md` under its own rules

#### Scenario: Rejected findings do not cross the gate

- **WHEN** Phase 1 rejected a finding and trimmed a document
- **THEN** Phase 2 receives the document name and not the rejected finding

#### Scenario: The names last for one run of one change

- **WHEN** one invocation reviews two changes, or a change is reviewed again later
- **THEN** each review run starts with no already-trimmed documents

### Requirement: A dual-reviewer budget halt carries its open findings

On `ARTIFACT BUDGET EXCEEDED` and `PHASE 2 ARTIFACT BUDGET EXCEEDED`, both orchestrators SHALL put the halted phase's halt reason, any documents it names, and its open findings in the report and the returned outcome.  An empty list SHALL show `None`, and a list the loop did not return SHALL show `unknown`.  When Phase 1 halted, both SHALL also carry `Second reviewer never ran: Phase 1 halted on the artifact budget.`

#### Scenario: Phase 1 halts with open findings

- **WHEN** Phase 1 ends in `ARTIFACT BUDGET EXCEEDED` with two open findings
- **THEN** the report and the returned outcome list both findings and carry the second-reviewer line

#### Scenario: Phase 2 halts with open findings

- **WHEN** Phase 2 ends in `ARTIFACT BUDGET EXCEEDED` with one open finding
- **THEN** the report and the returned outcome list that finding under `PHASE 2 ARTIFACT BUDGET EXCEEDED`, without the second-reviewer line

#### Scenario: The halt recommends a split and starts none

- **WHEN** either budget halt ends a run
- **THEN** the report recommends `/ptp:plan-multiple <change-id>`, and the run does not invoke it

#### Scenario: The stage marker keeps its format

- **WHEN** either budget halt ends a run
- **THEN** the one combined marker records `cap-reached`, with no field for trimmed names or open findings

## MODIFIED Requirements

### Requirement: The aggregate review tally is printed at every dual-reviewer terminal state

Each of the three dual-reviewer orchestrators SHALL print the rendered aggregate in its terminal
report at **every** terminal state it can reach: `BOTH PHASES DONE`,
`PHASE 1 DONE — CODEX SKIPPED (mode=…)`, and an iteration cap or artifact budget halt in either phase. The table SHALL be placed after the two phase summaries and before the
overall verdict.

For `/ptp:review-full` and `/ptp:review-plan-full`, whose Phase-1 halt **STOPs at the gate** and so
never reaches the combined summary, that STOP path SHALL print the table as well — the same carve-out
those commands already make for the combined marker write.

#### Scenario: The Phase-1-cap STOP still prints the table

- **WHEN** `/ptp:review-full` terminates because Phase 1 reached `ITERATION CAP REACHED` and STOPs at
  the gate without reaching the combined summary
- **THEN** the report still carries the rendered aggregate, with the main phase's capped counts and a
  skip row for the reviewer phase that never started

#### Scenario: A green run prints the table before its verdict

- **WHEN** a `-full` run terminates `BOTH PHASES DONE`
- **THEN** the report renders the phase summaries, then the aggregate table, then the overall verdict
  and next-command recommendation
