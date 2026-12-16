## ADDED Requirements

### Requirement: Phase A offers an explicitly opus-rated slice an optional re-cut

`/ptp:full`, `/ptp:full-plan` and `ptp-backlog-run` SHALL run one opus trigger pass in Phase A, after step 1's `NEEDS SPLIT` re-cuts settle and before step 2's plan review.  The pass SHALL read no configuration key.  It SHALL walk the slice set one slice at a time, in ascending change id order.

A slice SHALL be considered only when line 1 of its `effort.md` is an explicit `opus`.  A missing or unparseable `effort.md` SHALL never be considered.  A descendant of an opus split from the same invocation SHALL NOT be offered.

A cheap check SHALL only decline, never cut.  It SHALL decline `opus.xhigh`, an id already re-cut in this invocation, any slice while the over-cap lock is set, a slice at depth 2, and any slice once the real slice count has reached the growth cap.  It SHALL also decline a slice whose epic has no container `brainstorm.md`, a slice that declares `RED`, and a slice that an active `RED` change names as its closing change.  Otherwise it SHALL go on only when it can name a size signal: more than 30 tasks, more than 3 spec delta files, or broad blast radius.

A slice that passes SHALL be handed to `/ptp:plan-multiple <id>` with the opus re-cut input and the resolved parallel posture.

A decline, a fallback, the implementation-already-started STOP, and a refused, failed or `needs-human-action` run that changed nothing under `openspec/changes/` or `openspec/brainstorms/` SHALL be no-ops.  A no-op SHALL leave the slice folder untouched, SHALL NOT add the id to the re-cut id set, and SHALL let the run carry on with no STOP and no manual-command recommendation.  Any other failure SHALL STOP the run before plan review.

A split SHALL be spliced in as an ordinary re-cut.  Its children SHALL keep the parent's depth.  Its net growth SHALL never be counted in the planner and budget triggers' growth-cap checks, so it SHALL never set the over-cap lock.

#### Scenario: A large opus slice is offered before plan review

- **WHEN** step 1 settled and slice `0099_02`'s `effort.md` line 1 is `opus.medium` and its `tasks.md` holds 35 checkboxes
- **THEN** `/ptp:plan-multiple 0099_02` runs with the opus re-cut input before any plan review

#### Scenario: A run with no explicit opus slice is unchanged

- **WHEN** every slice's `effort.md` line 1 is `sonnet` or `haiku`, or a slice's `effort.md` is missing
- **THEN** the pass invokes nothing, and the run behaves exactly as without the opus trigger

#### Scenario: A declined slice is left untouched

- **WHEN** an `opus.high` slice has 10 tasks, 2 delta files and no broad blast radius
- **THEN** it is declined, its folder is untouched, its id is not in the re-cut id set, and the run continues with no manual-command recommendation

#### Scenario: A fallback keeps the slice eligible for a later budget re-cut

- **WHEN** the opus re-cut of `0099_02` returns the fallback, and its plan review later halts on `ARTIFACT BUDGET EXCEEDED` with `review.autoRecutOnBudgetExceeded` resolving `true`
- **THEN** `0099_02` is still untouched after the pass, and the budget trigger may re-cut it

#### Scenario: A failure that changed nothing is a no-op

- **WHEN** the opus re-cut of `0099_02` returns `refused` and nothing under `openspec/changes/` or `openspec/brainstorms/` changed
- **THEN** the pass moves to the next slice without stopping the run

#### Scenario: A failure after the cut stops the run

- **WHEN** the opus re-cut of `0099_02` split it and one child's `/ptp:plan` failed
- **THEN** the run STOPs before plan review

#### Scenario: An opus split skips the shared cap checks

- **WHEN** a depth-0 slice in an epic of 2 original slices is split by the opus trigger into 3 children
- **THEN** the children are depth 0, none of them is offered to the opus trigger again, `currentTotal` is unchanged, and the over-cap lock is not set
