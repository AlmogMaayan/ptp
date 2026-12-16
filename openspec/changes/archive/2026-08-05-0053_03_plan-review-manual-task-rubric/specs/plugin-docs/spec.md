# plugin-docs Specification

## ADDED Requirements

### Requirement: README documents the plan-review banned-manual-task check

The README entry for **`/ptp:review-plan`** in the step-by-step workflow SHALL state that the
artifact-quality gate enforces the no-manual-task rule for `tasks.md` — that it flags any task a human
rather than the implementing agent must perform, and that such a finding is a High. The entry SHALL
keep its existing format (the bold backticked command, its optional/single-reviewer marker, an
em-dash, then prose) and its existing statements that the gate reports PASS / WARN / FAIL and is
advisory.

Because this change adds no command, no new Quick-reference card row and no new selector-grammar row
SHALL be added; the Quick-reference card SHALL be left unchanged.

#### Scenario: README states the check under /ptp:review-plan

- **WHEN** a reader opens `README.md` at the `/ptp:review-plan` entry in the Step 2 — Plan subsection
- **THEN** the entry states that the gate flags `tasks.md` tasks requiring manual QA, manual testing,
  or any human executor, and that such a finding is classified High

#### Scenario: The command catalog gains no new command row

- **WHEN** a reader scans the README Quick-reference card
- **THEN** it is unchanged by this change, no new command having been added
