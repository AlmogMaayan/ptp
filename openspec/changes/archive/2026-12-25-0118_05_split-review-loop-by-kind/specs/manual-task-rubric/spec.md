## MODIFIED Requirements

### Requirement: The artifact-rubric summaries name the banned-manual-task check

Three human-facing summaries SHALL each name the banned-manual-task check alongside `tasks.md`
quality, so a reader of any artifact-loop surface can see the check exists without opening
`commands/review-plan.md`. Those three summaries are the rubric-item sentence in
`commands/review-plan-loop.md`, the same sentence in `commands/review-plan-full.md`, and the
`ptp` review pass in `skills/ptp-review-loop/references/artifact-kind.md`.

These summaries SHALL remain summaries: they SHALL NOT restate the executor test, the exception, the
severity, the finding shape, or the fix contract, all of which remain authored once in
`commands/review-plan.md`.

#### Scenario: A loop-command reader sees the check

- **WHEN** a reader opens `commands/review-plan-loop.md`, `commands/review-plan-full.md`, or
  `skills/ptp-review-loop/references/artifact-kind.md` at the sentence listing the artifact rubric's items
- **THEN** that sentence names the banned-manual-task check as part of `tasks.md` quality

#### Scenario: The summaries do not become a second definition

- **WHEN** the same three sentences are read
- **THEN** none of them restates the executor test, the exception, the severity, the finding shape, or
  the fix contract
