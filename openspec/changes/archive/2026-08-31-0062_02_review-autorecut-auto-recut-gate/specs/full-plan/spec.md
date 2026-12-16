## ADDED Requirements

### Requirement: Auto re-cut on plan-review budget exceeded

The system SHALL, when `review.autoRecutOnBudgetExceeded` resolves `true` and a slice's
`review-plan-full` terminal state is exactly `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET
EXCEEDED`, invoke `/ptp:plan-multiple <that-slice-id>` in re-cut mode instead of stopping the run,
splice the returned children into the slice set at the parent's position in ascending story order,
plan-review each child, and re-apply the plan-convergence gate over the updated set. This trigger
SHALL NOT fire for `ITERATION CAP REACHED` or `PHASE 2 ITERATION CAP REACHED`, which SHALL continue to
STOP the run unconditionally regardless of this setting's value.

This setting SHALL govern only a plan-review budget halt. A slice's own `/ptp:plan` returning
`NEEDS SPLIT` SHALL be unaffected by this setting and SHALL continue to be reported as a success
requiring a manual `/ptp:plan-multiple <id>`. An auto-triggered re-cut child whose own `/ptp:plan`
returns `NEEDS SPLIT` SHALL count as reaching that lineage's recursion cap and SHALL NOT be further
auto-chained.

The system SHALL enforce a per-lineage depth cap of 2 before performing an auto re-cut (an original
slice is depth 0; its auto-recut children are depth 1; a depth-1 child's own auto-recut children are
depth 2; a depth-2 slice halting again SHALL fall back to stopping for that lineage).

The system SHALL enforce a total growth cap of `max(originalCount * 3, originalCount + 2)` slices in
the epic, where `originalCount` is the slice count the epic's decomposition originally produced, in
two passes because the actual child count is unknown until `/ptp:plan-multiple` returns. **Pre-check**
(before invoking `/ptp:plan-multiple`): using `/ptp:plan-multiple`'s guaranteed minimum growth of `+1`
net slice (at least 2 children replacing 1 parent), if `currentTotal + 1` would exceed the cap, the
re-cut SHALL be refused before invoking `/ptp:plan-multiple`, and that lineage SHALL fall back to
stopping — no parent SHALL be deleted in this case. **Post-check** (after a split returns): if the
actual child count makes the real total exceed the cap despite passing the pre-check, the children
SHALL still be spliced in and reviewed, the terminal report SHALL name the cap as exceeded for that
lineage, and no further slice in the same invocation SHALL be auto-re-cut.

If `/ptp:plan-multiple`'s re-cut invocation returns its single-change fallback (deciding the
budget-halted content is one coherent unit) rather than splitting, this SHALL be treated as a
recursion-cap outcome for that lineage: the run SHALL fall back to stopping, reporting that re-cut
analysis found no viable split.

A child produced by a split whose own `/ptp:plan` returns `NEEDS SPLIT` SHALL be excluded from
plan-review; that lineage SHALL fall back to stopping, reporting that child's proposed grandchild
ids and scopes exactly as Phase A step 1 reports a plain `NEEDS SPLIT`. Only children that were
themselves successfully planned SHALL be plan-reviewed and folded into the re-applied gate.

This auto-recut step SHALL run identically — same trigger, same splice rule, same caps, same fallback
and `NEEDS SPLIT` handling, same report content — on both the serial and the parallel
plan-convergence gate paths. When more than one non-green slice in a joined parallel set is eligible
for auto re-cut, the auto-recut *decision* for each SHALL be evaluated serially, in ascending change
id order, updating the running total after each one's pre-check/post-check outcome before the next is
evaluated — fan-out SHALL govern only how the resulting children's plan reviews run, never how many
re-cut decisions are made concurrently, so two concurrent pre-checks can never both pass against a
stale total and jointly exceed the growth cap.

Phase B's "captured slice ids" SHALL be Phase A's final slice set: when any auto re-cut ran, every
re-cut parent id SHALL already be replaced by its children ids in that set before Phase B is entered,
so Phase B SHALL NOT receive a deleted parent id and SHALL NOT omit a converged child.

#### Scenario: A budget-exceeded slice is auto re-cut when the setting is on

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and slice `0099_02`'s plan review
  terminates in `ARTIFACT BUDGET EXCEEDED`
- **THEN** `/ptp:plan-multiple 0099_02` runs in re-cut mode, its children are spliced into the slice
  set at `0099_02`'s position, each child is plan-reviewed, and the gate is re-applied over the
  updated set — the run does not stop on `0099_02`'s original halt

#### Scenario: The setting off preserves today's STOP

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `false` and a slice's plan review terminates in
  `PHASE 2 ARTIFACT BUDGET EXCEEDED`
- **THEN** the run STOPs after that slice exactly as before this change, recommending a manual
  `/ptp:plan-multiple <that-slice-id>`

#### Scenario: An iteration cap never triggers auto re-cut

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and a slice's plan review terminates in
  `ITERATION CAP REACHED`
- **THEN** the run STOPs exactly as before this change; no `/ptp:plan-multiple` re-cut is invoked

#### Scenario: The per-lineage depth cap falls back to stopping

- **WHEN** a depth-1 auto-recut child's own plan review again terminates in `ARTIFACT BUDGET EXCEEDED`
  and re-cutting it would produce a depth-2 child that itself halts on budget a third time
- **THEN** the third occurrence in that lineage falls back to stopping for that lineage, reporting the
  depth cap and recommending the manual command

#### Scenario: The total growth cap pre-check refuses before invoking plan-multiple

- **WHEN** an epic's original decomposition produced 2 slices, the current total is 6, and the cap is
  `max(2*3, 2+2) = 6`, so even the guaranteed minimum growth of `+1` would exceed it
- **THEN** the re-cut is refused before `/ptp:plan-multiple` is invoked, no parent is deleted, and
  that lineage falls back to stopping, reporting the growth cap that fired

#### Scenario: The total growth cap post-check accepts an over-cap split but blocks further auto re-cuts

- **WHEN** the pre-check passes but `/ptp:plan-multiple` splits the parent into 4 children instead of
  the minimum 2, pushing the actual total past the cap
- **THEN** the 4 children are still spliced in and plan-reviewed, the terminal report names the cap as
  exceeded for that lineage, and no further slice in the same invocation is offered auto re-cut

#### Scenario: A single-change fallback from re-cut mode is a cap outcome

- **WHEN** `/ptp:plan-multiple <that-slice-id>` in re-cut mode decides the budget-halted content is one
  coherent unit and returns its single-change fallback instead of splitting
- **THEN** the run falls back to stopping for that lineage, reporting that re-cut analysis found no
  viable split

#### Scenario: A split child returning NEEDS SPLIT is excluded from plan-review

- **WHEN** a re-cut splits a parent into two children and one child's own `/ptp:plan` returns
  `NEEDS SPLIT`
- **THEN** that child is excluded from plan-review, its lineage falls back to stopping, and the run
  reports that child's proposed grandchild ids and scopes; the other, successfully planned child is
  still plan-reviewed and folded into the re-applied gate

#### Scenario: Concurrent auto-recut candidates are decided serially, not concurrently

- **WHEN** a parallel-path joined set has two non-green slices both eligible for auto re-cut and the
  growth cap has room for only one of them to grow by its minimum
- **THEN** the two are evaluated one at a time in ascending change id order, the first's outcome
  updates the running total before the second is evaluated, and the second's pre-check correctly
  refuses if the updated total leaves no room

#### Scenario: Phase B receives the post-recut set, never a deleted parent

- **WHEN** slice `0099_02` was auto re-cut into `0099_02_01` and `0099_02_02`, both reaching a green
  plan-convergence state
- **THEN** Phase B's captured slice ids include `0099_02_01` and `0099_02_02` and do not include
  `0099_02`, which no longer exists as a change folder

#### Scenario: A slice's own NEEDS SPLIT is unaffected by this setting

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and a slice's `/ptp:plan` (not its plan
  review) returns `NEEDS SPLIT`
- **THEN** the run reports it exactly as before this change — a success requiring a manual
  `/ptp:plan-multiple <that-slice-id>` — and does not auto-invoke the re-cut

### Requirement: Terminal report names every auto re-cut slice

The system SHALL, whenever any auto re-cut ran during a `/ptp:full` or `/ptp:full-plan` invocation,
render an *Auto re-cut slices* section in the terminal report — on both the STOP-report and the
ran-to-completion report — naming the parent id, each child id and its scope, and where each moved
artifact (`prd.md`, `brainstorm.md`, `analysis.md`) landed, relayed verbatim from the triggering
`plan-multiple` re-cut's own step-6 report.

#### Scenario: An auto re-cut is named in the terminal report

- **WHEN** slice `0099_02` was auto re-cut into `0099_02_01` and `0099_02_02` during a run that later
  reached its terminal state
- **THEN** the terminal report's *Auto re-cut slices* section names `0099_02` as the parent,
  `0099_02_01` and `0099_02_02` as its children with their scopes, and any moved `prd.md` location
