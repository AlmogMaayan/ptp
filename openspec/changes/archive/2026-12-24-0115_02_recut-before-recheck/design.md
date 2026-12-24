All of this is about the parallel path.  The *recheck pass* is the one `0115_01_narrow-recheck-pass` defines, with its own pass or fail rule and report.

## Decisions

**Re-cuts run in rounds, between the join and the walk.**  A round takes every size-halted slice, in ascending change id order, through *Auto re-cut*, one decision at a time as today.

One fan-out then reviews all the round's planned children.  A child that returned `NEEDS SPLIT` is re-cut before its review, as today.

A child that halts on size goes into the next round.  The rounds end when no size-halted slice can be re-cut.

Rejected: reviewing children after each single re-cut, because the groups of reviews would then run one after another for no gain.

**Children's reviews feed the walk like the first ones.**  Their terminal states and fixes-applied signals join the same set.

**A repointed dependency puts a slice in the walk by itself.**  A slice enters when a re-cut repointed one of its dependencies after the slice's own first review.  No signal or comparison can take it out.

This covers every budget split, and a planner-trigger re-cut of one of the split's children.  It leaves out re-cuts made before plan review, because the slice was then reviewed against the new dependency.

**The two sides of the comparison.**

- After: every final replacement of the old parent, not only the last child that the dependency names.
- Before: the copy of the slice that the dependent named at its first review.  It is never read as a current plan.

A missing copy follows the missing-comparison rule of `0115_01_narrow-recheck-pass`.

**A replacement can be unplanned.**  A child whose lineage stopped at `NEEDS SPLIT` has no plan, so it is never rechecked.  Its dependents are checked against the other replacements.

If no replacement has a plan, the needed recheck cannot run and counts as a failed recheck.  The gate fails in both cases.

## What stops, and when

| Event | Other re-cuts | Walk | End |
|---|---|---|---|
| a guard or cap stops a lineage | go on, if the caps allow | runs | gate fails |
| a budget re-cut falls back to one plan | go on | runs | gate fails |
| another slice hits an iteration cap | go on | runs | gate fails |
| `review.autoRecutOnBudgetExceeded` is `false` | none | runs | gate fails |
| a re-cut that ran reports a refusal, a failed or unverified member, or implementation already started | stop | skipped | run STOPs at once |

## Invariants

- One walk is enough.  Children sort at the parent's position, and a repointed edge names a child of a lower id, so every dependency still points to a slice earlier in the walk.  The recheck file's rule for a repeated walk is therefore removed, with its part on dropping a failed result when a slice is re-cut later.
- The walk starts no re-cut, because the recheck pass has no size check.
