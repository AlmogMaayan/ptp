## ADDED Requirements

### Requirement: Terminal report always shows the opus re-cut outcome

Every `/ptp:full` and `/ptp:full-plan` terminal report rendered once Phase A has started SHALL carry an *Opus re-cut* section: each Phase A step-1 STOP, each opus-pass STOP, each plan-convergence STOP, and the ran-to-completion or apply-phase halt report.  The Phase 0 STOP and the Codex-missing report SHALL NOT carry it.  The section SHALL render beside *Auto re-cut slices* and SHALL NOT change that section's render rule.

The section SHALL hold one line per slice, in ascending change id order.  A slice the opus pass walked whose `effort.md` line 1 is `opus`, missing or unparseable SHALL read `split into <child ids>` or `not split, because <reason>`.  The reasons SHALL be the ones `skills/ptp-full/references/opus-recut.md` names: `opus.xhigh`; an id already re-cut, the over-cap lock, the depth cap or the growth cap; no container `brainstorm.md`; a declared `RED` or a closing change; no size signal; a fallback; no pre-call snapshot; a failed attempt; a kept opus child of a split parent; and a missing or unparseable line 1.  A walked slice rated `sonnet` or `haiku` SHALL have its own named reason but SHALL get no line.

A slice that a step-1 STOP or a pass STOP left unwalked SHALL read `did not run`.  A slice spliced into the set after the pass ended SHALL read `not checked`.  A walked slice SHALL keep its line after a later re-cut replaces it.

The section SHALL end with one summary line that counts the lines above it as split, not split, not run and not checked.  With no slice ids the section SHALL be the summary line `Opus re-cut: did not run` alone.  Every line SHALL come from in-session state, never from a file.

#### Scenario: A declined opus slice gets a reason line

- **WHEN** slice `0099_02` is rated `opus.high`, has 10 tasks, 2 delta files and no broad blast radius, and the run completes
- **THEN** the *Opus re-cut* section reads `0099_02: not split, because no size signal`
- **AND** its summary line counts `0099_02` as not split

#### Scenario: An opus split and its kept child each get a line

- **WHEN** the opus trigger split `0099_03` into `0099_03_01`, rated `sonnet.medium`, and `0099_03_02`, rated `opus.high`
- **THEN** the section reads `0099_03: split into 0099_03_01, 0099_03_02` and `0099_03_02: not split, because kept opus child of split parent 0099_03`
- **AND** it prints no line for `0099_03_01`

#### Scenario: An unreadable effort line is reported

- **WHEN** slice `0099_04` has no `effort.md`
- **THEN** the section reads `0099_04: not split, because effort.md line 1 is missing or unparseable`

#### Scenario: A pass STOP leaves the later slices not run

- **WHEN** the opus attempt on `0099_02` failed after changing files, which STOPs the run, and `0099_03` is later in the set
- **THEN** the section reads `0099_02: not split, because failed attempt: <reason>` and `0099_03: did not run`

#### Scenario: A step-1 STOP leaves every slice not run

- **WHEN** Phase A step 1 stops on a lineage cap with `0099_01` and `0099_02` in the set
- **THEN** both slices read `did not run`, and the summary line counts 2 not run

#### Scenario: A slice added after the pass is not checked

- **WHEN** the pass walked `0099_05`, rated `opus.high`, and the budget trigger later re-cut it into `0099_05_01` and `0099_05_02`
- **THEN** both children read `not checked`, and `0099_05` keeps the line the pass gave it

#### Scenario: A run with no slice ids prints the summary alone

- **WHEN** `plan-multiple` refuses in Phase A step 1 and reports no slice ids
- **THEN** the section is the line `Opus re-cut: did not run` alone

#### Scenario: A brainstorm STOP shows no opus section

- **WHEN** Phase 0 ends in `ITERATION CAP REACHED`
- **THEN** the terminal report renders no *Opus re-cut* section

## MODIFIED Requirements

### Requirement: Terminal report names every auto re-cut slice

The system SHALL, whenever any auto re-cut ran during a `/ptp:full` or `/ptp:full-plan` invocation, an `opus` fallback or failed attempt included, render an *Auto re-cut slices* section in the terminal report — on every STOP report and the ran-to-completion report — naming the trigger that fired, the parent id, each child id and its scope, and where each moved artifact (`brainstorm.md`, `analysis.md`) landed, relayed verbatim from the triggering `plan-multiple` re-cut's own step-6 report.  The trigger SHALL be named as `NEEDS SPLIT` for the planner trigger, as the budget halt's terminal state for the budget trigger, or as `opus` for the opus trigger.

For an `opus` split the section SHALL also name each child's own apply rating, relayed from that step-6 report.  It SHALL mark as kept each successfully planned child rated `opus` or whose `proposal.md` build state is `RED`.

The section SHALL name each `opus` fallback and each failed `opus` attempt.  A failed attempt is one that reached `/ptp:plan-multiple`, neither split nor fell back, and did not stop the run.

No `opus` decline, fallback or failed attempt SHALL be named as a stopped lineage or recommend `/ptp:plan-multiple <id>`.  A decline that never reached `/ptp:plan-multiple` SHALL NOT be named outside the *Opus re-cut* section.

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
- **AND** its *Opus re-cut* section names that slice with the reason it was declined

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
- **THEN** the pass invokes nothing, and the run behaves exactly as without the opus trigger, except that the terminal report's *Opus re-cut* section names each slice whose `effort.md` is missing and ends with its summary line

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
