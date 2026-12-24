## MODIFIED Requirements

### Requirement: A brainstorm-convergence gate blocks the plan phase

After Phase 0, `ptp-full` SHALL enter Phase A only when Phase 0 ended in `BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, or a size halt: `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET EXCEEDED`.  This gate SHALL read no configuration key.

Any other outcome SHALL STOP the run before Phase A, and Phase B SHALL NOT be entered.  That includes `ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`, the brainstorm-gate STOP, and a refused or failed run.

#### Scenario: A capped brainstorm review stops the run

- **WHEN** Phase 0 ends in `PHASE 2 ITERATION CAP REACHED`
- **THEN** `ptp:plan-multiple` is not invoked and no code is applied

#### Scenario: A mode-skipped reviewer is converged

- **WHEN** Phase 0 ends in `PHASE 1 DONE — CODEX SKIPPED (mode=off)`
- **THEN** the gate passes and Phase A starts

#### Scenario: A size halt continues whatever the re-cut key says

- **WHEN** Phase 0 ends in `ARTIFACT BUDGET EXCEEDED` and `review.autoRecutOnBudgetExceeded` is `false`
- **THEN** Phase A starts

#### Scenario: Continuing does not open the apply phase

- **WHEN** Phase 0 ended in a size halt and a slice's plan review ends in `ITERATION CAP REACHED`
- **THEN** the plan-convergence gate STOPs the run and no code is applied

### Requirement: The terminal report carries a Phase 0 section

Every terminal report after the Phase 0 decision SHALL render a Phase 0 section before the plan-phase summary.  It SHALL name the brainstorm path, the gate status (`passed`, `continued`, `STOP` or `skipped`), and Phase 0's terminal state verbatim.  It SHALL render Phase 0's review tally in the shared tally format.

On the brainstorm-gate STOP the tally SHALL be the line `Review tally: unknown`.  A skipped Phase 0 SHALL render no tally.

A brainstorm-convergence STOP report SHALL state that Phases A and B were not entered.  It SHALL relay brainstorm-full's next-step recommendation.  When `brainstorm.md` exists, it SHALL say to converge with `/ptp:review-brainstorm-full <id>` first, because a re-run skips Phase 0.

#### Scenario: A stopped run explains how to resume

- **WHEN** Phase 0 ends in `ITERATION CAP REACHED` for `0091_00_add-export`
- **THEN** the report shows the Phase 0 section with its tally
- **AND** it recommends `/ptp:review-brainstorm-full 0091_00_add-export` before re-running `/ptp:full`

## ADDED Requirements

### Requirement: A size-halted brainstorm hands its open findings to Phase A

When Phase 0 ended in a size halt, Phase A SHALL invoke `ptp:plan-multiple` with the change id it passes after a green Phase 0, and SHALL pass Phase 0's open findings through that command's open-findings input.

Every slice of the first decomposition SHALL start with those findings as its kept findings.

An empty or missing findings list SHALL pass no such input and SHALL NOT stop the run.

#### Scenario: The brainstorm is split with its findings

- **WHEN** Phase 0 ends in `PHASE 2 ARTIFACT BUDGET EXCEEDED` for `0091_00_add-export` with two open findings
- **THEN** `ptp:plan-multiple` receives `0091_00_add-export` and both findings

#### Scenario: One unit of work is planned as one change

- **WHEN** Phase 0 ends in a size halt and `ptp:plan-multiple` falls back to one change
- **THEN** that one change is plan-reviewed like any other slice

#### Scenario: A later re-cut still gets the findings

- **WHEN** Phase 0 ended in a size halt with open findings, and a slice is re-cut in the same run
- **THEN** the re-cut receives the brainstorm's open findings, and its report entry names Phase 0's change id as their source

### Requirement: The Phase 0 section explains a size halt

When a size halt let the run continue, the Phase 0 section SHALL show the gate status `continued` and list Phase 0's open findings.  An empty list SHALL render `Open findings: none`, and a missing one `Open findings: unknown`.

On `ARTIFACT BUDGET EXCEEDED` the section SHALL print `Second reviewer never ran: Phase 1 halted on the artifact budget.`

On `continued` the report SHALL NOT relay brainstorm-full's next-step recommendation.

#### Scenario: The main reviewer halted on size

- **WHEN** Phase 0 ends in `ARTIFACT BUDGET EXCEEDED` with one open finding and the run then completes
- **THEN** the report shows `continued`, that finding, and the second-reviewer line

#### Scenario: No findings list came back

- **WHEN** Phase 0 ends in a size halt and its outcome carries no findings list
- **THEN** Phase A starts and the section shows `Open findings: unknown`
