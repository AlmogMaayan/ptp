# review-loop — spec delta

## ADDED Requirements

### Requirement: A process that wraps no review prints no tally

A ptp process whose run wraps **no** review orchestrator SHALL print no review-tally table in its
terminal report and SHALL NOT print an `unknown` placeholder table in its place. The `unknown`
rendering is reserved for a process that **did** wrap a review step which returned no tally; it is
not a stand-in for "no review ran". `/ptp:plan` and `/ptp:apply` are governed by this rule: neither
invokes a review orchestrator, so neither report carries a tally. Each of the two command files
SHALL state this explicitly in its terminal-report section, naming the command where the tally for
that stage does appear (`/ptp:review-plan-full` for `/ptp:plan`, `/ptp:review-full` for
`/ptp:apply`), so the rule is not later misread as an omission.

#### Scenario: /ptp:plan's step-6 report carries no tally

- **WHEN** `/ptp:plan` reaches its terminal STOP report
- **THEN** the report contains the change id, effort, validation result, linter findings, and the
  next command, and contains no review-tally table and no `unknown` tally placeholder

#### Scenario: /ptp:apply's closing report carries no tally

- **WHEN** `/ptp:apply` reaches its closing report for a change at any outcome
- **THEN** the report contains no review-tally table and no `unknown` tally placeholder

#### Scenario: unknown is not repurposed for no-review-ran

- **WHEN** a report surface must decide between omitting the tally and rendering `unknown`
- **THEN** it renders `unknown` only where a wrapped review step ran or was expected to run and
  returned no tally, and omits the table entirely where no review orchestrator was wrapped
