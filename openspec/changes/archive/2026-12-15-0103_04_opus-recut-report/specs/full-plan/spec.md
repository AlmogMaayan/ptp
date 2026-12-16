## MODIFIED Requirements

### Requirement: Terminal report names every auto re-cut slice

The system SHALL, whenever any auto re-cut ran during a `/ptp:full` or `/ptp:full-plan` invocation, an `opus` fallback or failed attempt included, render an *Auto re-cut slices* section in the terminal report — on every STOP report and the ran-to-completion report — naming the trigger that fired, the parent id, each child id and its scope, and where each moved artifact (`brainstorm.md`, `analysis.md`) landed, relayed verbatim from the triggering `plan-multiple` re-cut's own step-6 report.  The trigger SHALL be named as `NEEDS SPLIT` for the planner trigger, as the budget halt's terminal state for the budget trigger, or as `opus` for the opus trigger.

For an `opus` split the section SHALL also name each child's own apply rating, relayed from that step-6 report.  It SHALL mark as kept each successfully planned child rated `opus` or whose `proposal.md` build state is `RED`.

The section SHALL name each `opus` fallback and each failed `opus` attempt.  A failed attempt is one that reached `/ptp:plan-multiple`, neither split nor fell back, and did not stop the run.

No `opus` decline, fallback or failed attempt SHALL be named as a stopped lineage or recommend `/ptp:plan-multiple <id>`.  A decline that never reached `/ptp:plan-multiple` SHALL NOT be named.

#### Scenario: An auto re-cut is named in the terminal report

- **WHEN** slice `0099_02` was auto re-cut into `0099_02_01` and `0099_02_02` during a run that later
  reached its terminal state
- **THEN** the terminal report's *Auto re-cut slices* section names `0099_02` as the parent,
  `0099_02_01` and `0099_02_02` as its children with their scopes, and any moved `brainstorm.md` location

#### Scenario: The report names which trigger fired

- **WHEN** slice `0099_02` was re-cut on its own `NEEDS SPLIT` and slice `0099_04` on
  `ARTIFACT BUDGET EXCEEDED` in the same run
- **THEN** the *Auto re-cut slices* section names `NEEDS SPLIT` as `0099_02`'s trigger and
  `ARTIFACT BUDGET EXCEEDED` as `0099_04`'s

#### Scenario: An opus split names its trigger and each child's rating

- **WHEN** slice `0099_03` was re-cut by the opus trigger into `0099_03_01`, rated `sonnet.medium`,
  and `0099_03_02`, rated `opus.high`
- **THEN** the *Auto re-cut slices* section names `opus` as `0099_03`'s trigger and names each
  child's rating
- **AND** it marks `0099_03_02` as kept

#### Scenario: A RED child of an opus split is reported as kept

- **WHEN** an opus split's child is successfully planned, rated `sonnet.low`, and its `proposal.md`
  build state is `RED`
- **THEN** the *Auto re-cut slices* section marks that child as kept

#### Scenario: An opus fallback and a failed opus attempt recommend no manual re-cut

- **WHEN** the opus trigger's attempt on slice `0099_05` fell back, and its attempt on slice
  `0099_06` was refused without changing anything and without stopping the run
- **THEN** the *Auto re-cut slices* section names `0099_05` as a fallback and `0099_06` as a failed
  attempt with the reason the re-cut reported
- **AND** it names neither as a stopped lineage and recommends no `/ptp:plan-multiple <id>` for
  either

#### Scenario: A declined opus slice is not named

- **WHEN** the only slice rated `opus` was declined before `/ptp:plan-multiple` ran, by the cheap
  check or by a guard or cap, and no other auto re-cut ran
- **THEN** the terminal report renders no *Auto re-cut slices* section
