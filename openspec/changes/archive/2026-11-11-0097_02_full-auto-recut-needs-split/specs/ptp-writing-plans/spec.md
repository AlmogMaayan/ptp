## MODIFIED Requirements

### Requirement: The plan-authoring skill owns the `NEEDS SPLIT` terminal state

Where a change cannot be stated inside the `compact-artifact-contract` capability's keyed budgets, the
plan-authoring skill SHALL stop and return **`NEEDS SPLIT`**, carrying a proposed division into two or
more changes with a one-line scope for each, in dependency order. It SHALL write no further artifact
text — neither a longer `tasks.md` nor a budget-exception marker.

The proposed changes SHALL be named as **children of the change being split**, per the
`change-selector` capability's sub-story allocation, so that no sibling change is renumbered.

`NEEDS SPLIT` SHALL be a **successful** terminal state reporting that decomposition, rather than
authoring, is the remaining work. Every orchestrating command consuming a planner result SHALL treat
it as a decomposition instruction, and SHALL NOT treat it as a refusal, as a failure, or as
licence to exceed a budget instead.

#### Scenario: A too-large change returns NEEDS SPLIT rather than a long tasks.md

- **WHEN** the plan-authoring skill cannot state a change's tasks within the resolved budget
- **THEN** it returns `NEEDS SPLIT` with the proposed child ids and their scopes, and writes no
  further artifact text

#### Scenario: An orchestrator re-cuts rather than failing

- **WHEN** an orchestrating command receives `NEEDS SPLIT` from a planner
- **THEN** it treats the state as a success and enters no apply phase for the unplanned change;
  `/ptp:full` and `/ptp:full-plan` perform the re-cut themselves and recommend it only when its re-cut
  lineage stops, while a direct `/ptp:plan` or `/ptp:plan-multiple` reports it and recommends the re-cut
