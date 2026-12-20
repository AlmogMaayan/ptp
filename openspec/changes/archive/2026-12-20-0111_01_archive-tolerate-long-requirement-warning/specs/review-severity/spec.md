## MODIFIED Requirements

### Requirement: The archive flow prints the resolved threshold and gates on no review finding

`/ptp:archive` SHALL NOT gate on review findings and SHALL ask no review-clean question.  Its
step 4 SHALL print one non-blocking line in the outer session naming the resolved
`review.minSeverity` and the layer it resolved from.  An unresolvable value falls back to `low`.

A file that restates the archive gates SHALL name only tasks-complete and strict validation.

The **tasks-complete** gate and the strict validation gate, with its one tolerated warning, SHALL be
unaffected by `review.minSeverity` and SHALL remain absolute; the archive prose SHALL state this so
the change cannot be read as loosening the remaining gates. The `sonnet.medium` archive subagent SHALL
re-enforce exactly the tasks-complete and validation refusals, and SHALL gain no new refusal.

#### Scenario: An unresolved High no longer blocks archiving at the critical threshold

- **GIVEN** `review.minSeverity` is `critical`
- **AND** a change with completed tasks, passing validation, and one unresolved **High** finding
- **WHEN** `/ptp:archive` runs its step 4
- **THEN** it prints one line naming `critical` and the layer it resolved from
- **AND** it asks no question and continues to step 5

#### Scenario: No summary mirror contradicts the gate

- **GIVEN** this change has been applied
- **WHEN** the ptp instruction files are searched for an archive gate stated in terms of review
  findings
- **THEN** none is found
- **AND** `commands/archive.md`'s hard rules name exactly tasks-complete and strict validation as gates

#### Scenario: Unchecked tasks and failing validation still refuse at every threshold

- **GIVEN** any resolved `review.minSeverity` value
- **WHEN** `tasks.md` still contains an unchecked task, or the change fails the archive validation gate
- **THEN** `/ptp:archive` stops and refuses exactly as it does today
