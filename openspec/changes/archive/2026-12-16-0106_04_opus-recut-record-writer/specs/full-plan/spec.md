## MODIFIED Requirements

### Requirement: Phase A offers an explicitly opus-rated slice an optional re-cut

`/ptp:full`, `/ptp:full-plan` and `ptp-backlog-run` SHALL run one opus trigger pass in Phase A, after step 1's `NEEDS SPLIT` re-cuts settle and before step 2's plan review.  The pass SHALL read no configuration key.  It SHALL walk the slice set one slice at a time, in ascending change id order.

A slice SHALL be considered only when line 1 of its `effort.md` is an explicit `opus`.  A missing or unparseable `effort.md` SHALL never be considered.  A descendant of an opus split from the same invocation SHALL NOT be offered.

A cheap check SHALL only decline, never cut.  It SHALL decline `opus.xhigh`, an id already re-cut in this invocation, any slice while the over-cap lock is set, a slice at depth 2, and any slice once the real slice count has reached the growth cap.  It SHALL also decline a slice whose epic has no container `brainstorm.md`, a slice that declares `RED`, and a slice that an active `RED` change names as its closing change.  Otherwise it SHALL go on only when it can name a size signal: more than 30 tasks, more than 3 spec delta files, or broad blast radius.

A slice that passes SHALL be handed to `/ptp:plan-multiple <id>` with the opus re-cut input and the resolved parallel posture.

A decline, a fallback, the implementation-already-started STOP, and a refused, failed or `needs-human-action` run that changed nothing under `openspec/changes/` or `openspec/brainstorms/` SHALL be no-ops.  A no-op SHALL leave the slice's plan untouched, SHALL NOT add the id to the re-cut id set, and SHALL let the run carry on with no STOP and no manual-command recommendation.  Any other failure SHALL STOP the run before plan review.

A split SHALL be spliced in as an ordinary re-cut.  Its children SHALL keep the parent's depth.  Its net growth SHALL never be counted in the planner and budget triggers' growth-cap checks, so it SHALL never set the over-cap lock.

#### Scenario: A large opus slice is offered before plan review

- **WHEN** step 1 settled and slice `0099_02`'s `effort.md` line 1 is `opus.medium` and its `tasks.md` holds 35 checkboxes
- **THEN** `/ptp:plan-multiple 0099_02` runs with the opus re-cut input before any plan review

#### Scenario: A run with no explicit opus slice is unchanged

- **WHEN** every slice's `effort.md` line 1 is `sonnet` or `haiku`, or a slice's `effort.md` is missing
- **THEN** the pass invokes no `/ptp:plan-multiple` and changes no slice's plan, and the terminal report's *Opus re-cut* section names each slice whose `effort.md` is missing and ends with its summary line
- **AND** each slice rated `sonnet` or `haiku` is recorded `not-needed`, and the slice with no `effort.md` is recorded `declined`

#### Scenario: A declined slice is left untouched

- **WHEN** an `opus.high` slice has 10 tasks, 2 delta files and no broad blast radius
- **THEN** it is declined, its plan is untouched, its `stages/opus-recut.json` records `declined`, its id is not in the re-cut id set, and the run continues with no manual-command recommendation

#### Scenario: A fallback keeps the slice eligible for a later budget re-cut

- **WHEN** the opus re-cut of `0099_02` returns the fallback, and its plan review later halts on `ARTIFACT BUDGET EXCEEDED` with `review.autoRecutOnBudgetExceeded` resolving `true`
- **THEN** `0099_02`'s plan is still untouched after the pass, and the budget trigger may re-cut it

#### Scenario: A failure that changed nothing is a no-op

- **WHEN** the opus re-cut of `0099_02` returns `refused` and nothing under `openspec/changes/` or `openspec/brainstorms/` changed
- **THEN** the pass moves to the next slice without stopping the run

#### Scenario: A failure after the cut stops the run

- **WHEN** the opus re-cut of `0099_02` split it and one child's `/ptp:plan` failed
- **THEN** the run STOPs before plan review

#### Scenario: An opus split skips the shared cap checks

- **WHEN** a depth-0 slice in an epic of 2 original slices is split by the opus trigger into 3 children
- **THEN** the children are depth 0, none of them is offered to the opus trigger again, `currentTotal` is unchanged, and the over-cap lock is not set

## ADDED Requirements

### Requirement: The opus pass records each walked slice's outcome

The ptp-full outer session SHALL write `stages/opus-recut.json` for every slice the opus trigger pass walked, under `/ptp:full`, `/ptp:full-plan`, `ptp-backlog-run` and `/ptp:prompt-write-and-full`.  It SHALL write all of them in one batch when the pass ends or STOPs, after the failure check's last listing comparison.  No record and no temporary file SHALL be written between a listing and its comparison.  A slice the pass never reached SHALL get no record.

Each record SHALL carry one `terminalState`.  A slice whose `effort.md` line 1 is `sonnet` or `haiku` SHALL be `not-needed`.  Any other decline, a missing or unparseable line 1 included, SHALL be `declined`.  A fallback SHALL be `fallback`.  The implementation-already-started STOP and an unchanged refused, failed or `needs-human-action` run SHALL be `failed`.

A split SHALL be recorded `split` in every surviving descendant once its lineage settles, whatever that descendant's own rating, naming the original opus parent.  Every record SHALL carry the reason the pass kept for its slice, when it kept one, so a kept opus child's record carries the kept reason.

After a STOP caused by a changed listing, the failing slice SHALL be recorded `failed` if its folder still exists.  Otherwise the report SHALL say that no record was written for it.

A record SHALL be written only into a slice folder that already exists.  The writer SHALL NOT create a slice folder.  Each write SHALL be a temporary file in the same `stages/` folder renamed over the live file.  A re-run SHALL overwrite the record.  A failed write SHALL be reported and SHALL change no terminal state.  No step SHALL read the record to decide anything.

#### Scenario: Records are written once, after the last listing

- **WHEN** the pass walks `0099_01` (rated `sonnet.medium`), declines `0099_02`, and hands `0099_03` to `/ptp:plan-multiple`, which falls back
- **THEN** no record is written while the pass runs
- **AND** after the pass, `0099_01` records `not-needed`, `0099_02` `declined` and `0099_03` `fallback`, each with its reason

#### Scenario: A split's record reaches every surviving descendant

- **WHEN** `0099_02` is split into `0099_02_01`, rated `sonnet.medium`, and `0099_02_02`, and `0099_02_02` returns `NEEDS SPLIT` and is re-cut into `0099_02_02_01` and `0099_02_02_02`
- **THEN** `0099_02_01`, `0099_02_02_01` and `0099_02_02_02` each record `split` naming `0099_02`
- **AND** no record is written for `0099_02` or `0099_02_02`

#### Scenario: A kept opus child is recorded as kept

- **WHEN** an opus split of `0099_02` yields child `0099_02_02` rated `opus.high`
- **THEN** `0099_02_02` records `split` naming `0099_02`, with the kept reason

#### Scenario: A changed listing STOP records what it can

- **WHEN** `0099_01` was declined and the failed attempt on `0099_02` changed the listing
- **THEN** `0099_01` records `declined`, `0099_02` records `failed` if its folder still exists, and no later slice gets a record
- **AND** when `0099_02`'s folder is gone, the report says no record was written for it

#### Scenario: No folder is created for a record

- **WHEN** a walked slice has no `openspec/changes/<id>/` folder when the batch runs
- **THEN** no folder and no record are created for it

#### Scenario: A failed write blocks nothing

- **WHEN** the write of one slice's record fails
- **THEN** its temporary file is removed, the failure is reported, the batch writes the other records, and the run's terminal state is unchanged
