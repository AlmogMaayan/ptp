## ADDED Requirements

### Requirement: A re-cut carries the lineage's open review findings

Phase A SHALL keep a session-only list of open review findings per slice.  A first-decomposition slice SHALL start with any findings passed to that decomposition, and a split's child with a copy of its parent's list.  A budget halt SHALL add the open findings of the slice's outcome.

Every auto re-cut, whatever its trigger, SHALL pass a non-empty list through `/ptp:plan-multiple`'s open-findings input, and omit it for an empty one.  No gate, guard or cap SHALL read the list.

#### Scenario: A budget re-cut passes the open findings

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and slice `0099_02`'s plan review ends in `ARTIFACT BUDGET EXCEEDED` with two open findings
- **THEN** `/ptp:plan-multiple 0099_02` receives both findings through its open-findings input

#### Scenario: A later re-cut of a child passes them again

- **WHEN** child `0099_02_01` of that re-cut returns `NEEDS SPLIT` from its own `/ptp:plan`
- **THEN** the planner trigger's `/ptp:plan-multiple 0099_02_01` call receives the same two findings

#### Scenario: A child's findings do not reach its sibling

- **WHEN** child `0099_02_01` halts on budget with one new open finding, and sibling `0099_02_02` is re-cut later
- **THEN** the re-cut of `0099_02_01` receives three findings and the re-cut of `0099_02_02` receives the two inherited ones

#### Scenario: A re-cut without findings is unchanged

- **WHEN** slice `0099_03`, whose findings list is empty, returns `NEEDS SPLIT` during the first decomposition
- **THEN** its re-cut call carries no open-findings input

#### Scenario: A missing findings list does not block the re-cut

- **WHEN** a budget-halted slice's outcome carries no findings list
- **THEN** the re-cut still runs under the same guards and caps, and no finding is made up

### Requirement: The terminal report lists a budget-halted slice's open findings

The *Auto re-cut slices* entry of each budget-trigger re-cut, even a failed one, and the plan-convergence STOP entry of each budget-halted slice SHALL list its open findings (`none` if empty, `unknown` if missing) and relay the outcome's second-reviewer line, if any.

An *Auto re-cut slices* entry SHALL name the ancestor ids of inherited findings its re-cut passed.  An iteration-capped slice's STOP entry SHALL stay unchanged.

#### Scenario: A re-cut entry lists the findings

- **WHEN** slice `0099_02` was re-cut after `ARTIFACT BUDGET EXCEEDED` in its main review phase, with two open findings
- **THEN** its *Auto re-cut slices* entry lists both findings and carries `Second reviewer never ran: Phase 1 halted on the artifact budget.`

#### Scenario: The STOP lists the findings

- **WHEN** slice `0099_02` ends in `PHASE 2 ARTIFACT BUDGET EXCEEDED` with one open finding, and the key resolves `false` or a guard or cap stops its lineage
- **THEN** its STOP entry lists that finding without the second-reviewer line

#### Scenario: Inherited findings are named by their source

- **WHEN** child `0099_02_01` is re-cut on its own `NEEDS SPLIT` with findings inherited from `0099_02`
- **THEN** its entry names `0099_02` as the source of the findings it passed

#### Scenario: An unreported list is not shown as empty

- **WHEN** a budget-halted slice's outcome carries no findings list
- **THEN** the report shows `Open findings: unknown`, never `none`
