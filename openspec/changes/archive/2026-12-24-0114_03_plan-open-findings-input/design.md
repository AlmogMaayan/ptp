## Decisions

**The list is work text, not a new lettered part.**  It sits in each prompt beside the scope, so it works the same for a Claude run and a Codex run.  `ptp-run-at-model` does not change.

**The decompose run places findings but settles none.**  Its return has no room to report a result.  It decides the split first, without the findings.  It then puts every finding, even one it doubts, in the scope of each slice it affects, or of the first slice when it affects none.  Step 4 may delete the parent folder, so each of those scopes carries the parent text needed to check it.

**The list does not affect scoring.**  It is not request text.  Only what the decompose run writes into a slice's scope counts, as scope text.

**A container is still read-only.**  A confirmed finding about a container's `brainstorm.md` is resolved in the story's own artifacts.  A fix in a story's existing `brainstorm.md` counts as a review fix, so its `brainstorm-run` record stays as it was.

**Results live only in the report.**  Artifacts state the corrected plan and never mention the list, as the current-state-only rule requires.

## Interface

`<n>` is the finding's position in the list.  A planner's report has one line per finding:

```
finding <n>: resolved in <artifact>
finding <n>: rejected: <the check it ran and what it showed>
finding <n>: out of scope
finding <n>: open
```

`open` is for a run that ends in `NEEDS SPLIT`, for each finding in its scope.

## Failure behavior

The `plan-multiple` spec says when a finding counts as open.  A failed member has no lines, so it leaves them all open.

An open finding does not turn a successful member into a failed one.

On the fallback path, the single `/ptp:plan` run counts as the only slice.
