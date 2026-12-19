## ADDED Requirements

### Requirement: plan.recutOpusSlices gates the opus trigger pass

The system SHALL resolve `plan.recutOpusSlices` once, up front, in `skills/ptp-full/SKILL.md`'s *Precondition* section, right after `review.autoRecutOnBudgetExceeded`, over the layered configuration contract owned by `ptp-workspace`.  A layer whose file is missing, whose key is absent, whose JSON is unparseable, or whose value is not a JSON boolean SHALL leave the previously resolved value unchanged.  The default `false` SHALL apply when no layer supplies a valid boolean.  Resolution SHALL NOT stop the command.  This one site SHALL cover `/ptp:full`, `/ptp:full-plan` and every caller that runs `ptp-full` inline.

When the key resolves `false`, the opus trigger pass SHALL NOT run.  No slice SHALL be offered or walked, no pre-call listing SHALL be taken, no `/ptp:plan-multiple` call SHALL carry the opus re-cut input, and no `stages/opus-recut.json` SHALL be written or changed.  Each slice SHALL keep its `effort.md` rating for plan review and Phase B.

When the key resolves `true`, the pass SHALL run as *Phase A offers an explicitly opus-rated slice an optional re-cut* specifies.  The key SHALL NOT govern the planner trigger or the budget trigger.

#### Scenario: The pass is off by default

- **WHEN** no configuration layer sets `plan.recutOpusSlices`, and slice `0099_02` is rated `opus.medium` with 35 checkboxes
- **THEN** no `/ptp:plan-multiple` call carries the opus re-cut input, no `stages/opus-recut.json` is written, and Phase B applies `0099_02` at `opus.medium`

#### Scenario: A non-boolean value resolves to false

- **WHEN** a configuration layer sets `plan.recutOpusSlices` to the string `"true"`
- **THEN** that layer is ignored, the value resolves `false`, and the command does not stop

#### Scenario: True runs the pass

- **WHEN** a configuration layer sets `plan.recutOpusSlices` to `true`, and slice `0099_02` is rated `opus.medium` with 35 checkboxes
- **THEN** `/ptp:plan-multiple 0099_02` runs with the opus re-cut input before any plan review

#### Scenario: The other triggers ignore the key

- **WHEN** `plan.recutOpusSlices` resolves `false` and slice `0099_02`'s own `/ptp:plan` returns `NEEDS SPLIT`
- **THEN** the planner trigger re-cuts `0099_02` before plan review, as it does when the key is `true`

## MODIFIED Requirements

### Requirement: Phase A offers an explicitly opus-rated slice an optional re-cut

When `plan.recutOpusSlices` resolves `true`, `/ptp:full`, `/ptp:full-plan` and `ptp-backlog-run` SHALL run one opus trigger pass in Phase A, after step 1's `NEEDS SPLIT` re-cuts settle and before step 2's plan review.  The pass SHALL read no other configuration key.  It SHALL walk the slice set one slice at a time, in ascending change id order.  Every rule and scenario below assumes the key resolves `true`.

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

### Requirement: Terminal report always shows the opus re-cut outcome

Every `/ptp:full` and `/ptp:full-plan` terminal report rendered once Phase A has started SHALL carry an *Opus re-cut* section: each Phase A step-1 STOP, each opus-pass STOP, each plan-convergence STOP, and the ran-to-completion or apply-phase halt report.  The Phase 0 STOP and the Codex-missing report SHALL NOT carry it.  The section SHALL render beside *Auto re-cut slices* and SHALL NOT change that section's render rule.

The section SHALL hold one line per slice, in ascending change id order.  A slice the opus pass walked whose `effort.md` line 1 is `opus`, missing or unparseable SHALL read `split into <child ids>` or `not split, because <reason>`.  The reasons SHALL be the ones `skills/ptp-full/references/opus-recut.md` names: `opus.xhigh`; an id already re-cut, the over-cap lock, the depth cap or the growth cap; no container `brainstorm.md`; a declared `RED` or a closing change; no size signal; a fallback; no pre-call snapshot; a failed attempt; a kept opus child of a split parent; and a missing or unparseable line 1.  A walked slice rated `sonnet` or `haiku` SHALL have its own named reason but SHALL get no line.

A slice that a step-1 STOP or a pass STOP left unwalked SHALL read `did not run`.  A slice spliced into the set after the pass ended SHALL read `not checked`.  A walked slice SHALL keep its line after a later re-cut replaces it.

The section SHALL end with one summary line that counts the lines above it as split, not split, not run and not checked.  With no slice ids the section SHALL be the summary line `Opus re-cut: did not run` alone.  Every line SHALL come from in-session state, never from a file.

When `plan.recutOpusSlices` resolves `false`, the section SHALL be the one line `Opus re-cut: disabled by config (plan.recutOpusSlices is false)` alone, on every report that carries the section.  The per-slice lines and the summary line SHALL NOT render.  The rest of this requirement applies when the key resolves `true`.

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

#### Scenario: A disabled pass prints one line

- **WHEN** `plan.recutOpusSlices` resolves `false` and the run completes with slices `0099_01` and `0099_02`
- **THEN** the *Opus re-cut* section is the line `Opus re-cut: disabled by config (plan.recutOpusSlices is false)` alone
