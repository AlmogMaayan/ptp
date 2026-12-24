## ADDED Requirements

### Requirement: Size re-cuts settle before one recheck walk

On the parallel path, Phase A SHALL finish every budget-trigger re-cut and review the children before one recheck walk over the final slice set, then apply the gate.  No slice SHALL be rechecked twice.

A budget split SHALL count as a change: the walk SHALL recheck every slice whose dependency it repointed, against the final replacement slices.  A slice with no plan SHALL NOT be rechecked.

A gate that must fail SHALL NOT skip the walk.  A re-cut that stops the run SHALL skip it.

#### Scenario: Re-cuts come before the walk

- **WHEN** a parallel run joins its first reviews, `0099_01` halted on size and may be re-cut, `0099_02`'s review applied fixes, and `0099_03` depends on `0099_02`
- **THEN** `0099_01` is re-cut and its children are planned and reviewed before `0099_03` is rechecked
- **AND** `0099_03` is rechecked once, and the gate follows

#### Scenario: A child that halts on size is re-cut before the walk

- **WHEN** child `0099_01_02` of a budget re-cut also halts on size, and may be re-cut
- **THEN** `0099_01_02` is re-cut and its children are reviewed before the walk starts

#### Scenario: A split whose reviews fixed nothing still triggers the recheck

- **WHEN** `0099_01` is split into `0099_01_01` and `0099_01_02`, neither child's review applied a fix, and `0099_02` depended on `0099_01`
- **THEN** `0099_02` is rechecked against the current plans of both children

#### Scenario: A replacement without a plan is left out

- **WHEN** `0099_02` depended on the split `0099_01`, and a child of `0099_01` stopped at `NEEDS SPLIT` with no plan
- **THEN** `0099_02` is rechecked against the replacements that have a plan, and the gate fails
- **AND** when no replacement has a plan, the recheck of `0099_02` counts as failed

#### Scenario: Two splits in one lineage give one recheck

- **WHEN** `0099_01` is split, its last child `0099_01_02` is split again, and `0099_02` was reviewed when it depended on `0099_01`
- **THEN** `0099_02` is rechecked once, against `0099_01_01` and the children of `0099_01_02`

#### Scenario: A gate that must fail does not skip the walk

- **WHEN** `0099_04` depends on a changed slice, and another slice's lineage was stopped by a guard or cap, or hit an iteration cap, or halted on size while `review.autoRecutOnBudgetExceeded` is `false`
- **THEN** `0099_04` is still rechecked, and the gate then fails

#### Scenario: One capped slice does not stop another slice's re-cut

- **WHEN** `0099_01` ends in `ITERATION CAP REACHED`, `0099_02` halts on size, and its re-cut is allowed
- **THEN** `0099_02` is still re-cut

#### Scenario: A re-cut that stops the run skips the walk

- **WHEN** a budget-trigger re-cut reports a refusal, a failed or cross-reference-unverified member, or its implementation-already-started STOP
- **THEN** the run STOPs there with no recheck walk

#### Scenario: The serial path keeps its order

- **WHEN** a slice halts on size on the serial path and is re-cut
- **THEN** its children are reviewed before any later original slice, and no walk runs

## MODIFIED Requirements

### Requirement: A post-join cross-slice recheck preserves the coherence the serial path gave for free

On the parallel path, per-slice greenness alone SHALL NOT be treated as evidence that the slice set is
mutually coherent, and the commands SHALL NOT rely on the write-disjointness condition to establish
that coherence — that condition governs **writes** only.

After the join and before the gate, the main agent SHALL walk the slice set in ascending change id order, one slice at a time, and give one narrow recheck to each slice that declares a changed dependency.  The walk SHALL run once, after the last size re-cut.

A dependency in the slice set SHALL count as changed when its review reported fixes, when the before/after comparison shows an edit, or when either signal is missing.  The signals SHALL be read from every member, non-green ones included.

A recheck that edits its slice, or that fails to run, SHALL mark that slice changed for the rest of the walk.  Every dependency points to a lower change id, so one walk reaches every dependent.

The serial path SHALL run no recheck.

#### Scenario: A concurrently fixed dependency triggers a recheck of its dependents

- **WHEN** slices `XXXX_01`, `XXXX_02`, and `XXXX_03` are plan-reviewed concurrently, `XXXX_03`
  declares `XXXX_01` as a dependency, and `XXXX_01`'s member applied inline fixes during the fan-out
- **THEN** after the join and before the gate, `XXXX_03` gets one narrow recheck, and the gate reads its result

#### Scenario: Drift propagates transitively through the walk

- **WHEN** `XXXX_02` depends on `XXXX_01`, `XXXX_03` depends on `XXXX_02`, all three are reviewed
  concurrently, `XXXX_01`'s member applies inline fixes, and `XXXX_02`'s recheck then edits its own slice
- **THEN** `XXXX_02` counts as changed and `XXXX_03`, later in the walk, is rechecked as well

#### Scenario: Drift found by the recheck fails the gate

- **WHEN** the recheck of a dependent slice leaves a mismatch open
- **THEN** the convergence gate fails, the slice's state is reported, and `/ptp:full` does not enter
  Phase B

#### Scenario: An undeterminable fixes-applied signal fails safe

- **WHEN** a member returns without a usable fixes-applied signal, or a recheck returns without a usable list of edits
- **THEN** in both cases that slice counts as changed and its dependents later in the walk are rechecked

#### Scenario: A capped member's fixes still seed the dirty set

- **WHEN** a member terminates with `ITERATION CAP REACHED` having applied fixes before capping
- **THEN** its slice counts as changed and its dependents are rechecked, even though the gate will
  fail on that slice's own terminal state

#### Scenario: No fixes means no recheck, and the serial path never rechecks

- **WHEN** both signals show no change to any slice that another slice depends on; **AND WHEN** a run takes the serial path
- **THEN** no recheck runs in either case

#### Scenario: Default configuration keeps plan review serial

- **WHEN** `/ptp:full-plan` runs with no `parallel` key in any config file and no `parallel:` token
- **THEN** the per-slice `review-plan-full` runs execute serially in ascending story order and the
  command's behavior is identical to its behavior before this change

#### Scenario: Parallel mode fans out the per-slice reviews under the cap

- **WHEN** the effective parallel decision is `on`, all four conditions hold, four slices were
  captured, and `parallel.maxConcurrency` resolves to `3`
- **THEN** the `review-plan-full` runs execute concurrently in batches of three and then one, each
  batch joined before the next begins

#### Scenario: The reviews marker does not break write-disjointness

- **WHEN** several `review-plan-full` members run concurrently and each writes its convergence marker
- **THEN** each marker is written under its own slice's `openspec/changes/<id>/stages/` directory, so
  no two members write to the same path

### Requirement: A failed recheck marks its slice as not converged

A recheck SHALL pass only when no mismatch is left and `openspec validate <id> --strict` is clean.  A recheck that fails to run SHALL count as failed.

After a failed recheck the outer session SHALL set the slice's `stages/plan.json` to `cap-reached`.  The report's `/ptp:full-apply` advice SHALL leave out that slice and every slice that depends on it, directly or not.

Whether a slice may be re-cut for size SHALL be read from its full review state only.

#### Scenario: A failed recheck changes the marker

- **WHEN** a slice's full review wrote `converged` and its recheck then leaves a mismatch open
- **THEN** `stages/plan.json` holds `cap-reached`, written with the atomic marker protocol, and keeps the full review's `reviewers` and `iterations`

#### Scenario: A failed recheck never triggers a re-cut

- **WHEN** a slice's full review is green and its recheck fails
- **THEN** the slice is not re-cut, Phase B is not entered, and the `/ptp:full-apply` advice names neither the slice nor its dependents

#### Scenario: A passed recheck leaves a size halt eligible

- **WHEN** a slice's full review ends in `ARTIFACT BUDGET EXCEEDED` and `review.autoRecutOnBudgetExceeded` resolves `true`
- **THEN** its re-cut is offered before the walk
- **AND** when a guard or cap stops that re-cut, a passed recheck clears nothing and starts no re-cut

### Requirement: Auto re-cut on plan-review budget exceeded

The system SHALL, when `review.autoRecutOnBudgetExceeded` resolves `true` and a slice's
`review-plan-full` terminal state is exactly `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET
EXCEEDED`, invoke `/ptp:plan-multiple <that-slice-id>` in re-cut mode instead of stopping the run,
splice the returned children into the slice set at the parent's position in ascending story order,
plan-review each child, and apply the plan-convergence gate to the updated set. This trigger
SHALL NOT fire for `ITERATION CAP REACHED` or `PHASE 2 ITERATION CAP REACHED`, which SHALL still
STOP the run at the gate regardless of this setting's value.

This setting SHALL govern only a plan-review budget halt. A slice whose own `/ptp:plan` returns
`NEEDS SPLIT` SHALL be re-cut by the planner trigger whatever this setting's value. An
auto-triggered re-cut child whose own `/ptp:plan` returns `NEEDS SPLIT` SHALL likewise be re-cut by
the planner trigger, one lineage depth deeper, and SHALL NOT count as an immediate cap.

The system SHALL enforce a per-lineage depth cap of 2 before performing an auto re-cut by either
trigger (an original
slice is depth 0; its auto-recut children are depth 1; a depth-1 child's own auto-recut children are
depth 2; a depth-2 slice needing another re-cut SHALL fall back to stopping for that lineage).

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
plan-review and re-cut by the planner trigger under the same caps before any review. Only when that
lineage stops SHALL the run fall back to stopping, reporting that child's proposed grandchild ids and
scopes as Phase A step 1 reports a standing `NEEDS SPLIT`. Only children that were
themselves successfully planned SHALL be plan-reviewed and folded into the gate.

This auto-recut step SHALL run identically — same trigger, same splice rule, same caps, same fallback
and `NEEDS SPLIT` handling, same report content — on both the serial and the parallel
plan-convergence gate paths. Only its place in the order SHALL differ by path.
When more than one non-green slice in a joined parallel set is eligible
for auto re-cut, the auto-recut *decision* for each SHALL be evaluated serially, in ascending change
id order, updating the running total after each one's pre-check/post-check outcome before the next.
Fan-out SHALL govern only how the resulting children's plan reviews run, so two concurrent
pre-checks can never both pass against a stale total and jointly exceed the growth cap.

Phase B's "captured slice ids" SHALL be Phase A's final slice set: when any auto re-cut split, every
split parent id SHALL already be replaced by its children ids in that set before Phase B is entered,
so Phase B SHALL NOT receive a deleted parent id and SHALL NOT omit a converged child.

#### Scenario: A budget-exceeded slice is auto re-cut when the setting is on

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and slice `0099_02`'s plan review
  terminates in `ARTIFACT BUDGET EXCEEDED`
- **THEN** `/ptp:plan-multiple 0099_02` runs in re-cut mode, its children are spliced into the slice
  set at `0099_02`'s position, each child is plan-reviewed, and the gate is applied over the
  updated set — the run does not stop on `0099_02`'s original halt

#### Scenario: The setting off preserves today's STOP

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `false` and a slice's plan review terminates in
  `PHASE 2 ARTIFACT BUDGET EXCEEDED`
- **THEN** the run STOPs at the plan-convergence gate without a re-cut, recommending a manual
  `/ptp:plan-multiple <that-slice-id>`

#### Scenario: An iteration cap never triggers auto re-cut

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and a slice's plan review terminates in
  `ITERATION CAP REACHED`
- **THEN** the run STOPs at the plan-convergence gate; no `/ptp:plan-multiple` re-cut is invoked for
  that slice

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
- **THEN** that child is excluded from plan-review and re-cut by the planner trigger while both caps
  have room, and only a stopped lineage leaves it standing, reported with its proposed grandchild ids
  and scopes; the other, successfully planned child is
  still plan-reviewed and folded into the gate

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

- **WHEN** a slice's `/ptp:plan` (not its plan review) returns `NEEDS SPLIT`, once with
  `review.autoRecutOnBudgetExceeded` resolving `true` and once with it resolving `false`
- **THEN** both runs re-cut that slice by the planner trigger in the same way, and the setting
  changes nothing about it
