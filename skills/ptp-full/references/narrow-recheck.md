> Loaded from skills/ptp-full/SKILL.md when: Phase A plan-reviews its slices on the parallel path, before the first review and again after the join.

The recheck asks one question: does a slice still agree with the slices it depends on, now that their reviews may have changed them?  The serial path makes no copy and runs no recheck.

A *full review* below is a slice's own `ptp:review-plan-full` run.  The outer session does everything here except *The pass*.

## The copy

1. Make one new folder for this run, with a unique name, under the OS temp folder and never inside the workspace.  Give it one subfolder per slice id.
2. Before a slice's first review, copy its `proposal.md`, `design.md`, `tasks.md` and `specs/**/spec.md`, keeping their relative paths.  Copy each slice once.  Children of a re-cut are copied before their own first review.
3. A copy that fails, in whole or in part, means "no copy" for that slice.  It never stops the run.  A file the slice does not have is not a failure.
4. Leave the folder behind when the run ends.

## What counts as changed

Only a dependency inside this run's slice set can count.  A declared dependency outside it was not reviewed here, so it is never checked.

A dependency has two signals, read from every member, non-green, failed and refused ones included:

- **Fixes applied:** whether its full review reported fixes.
- **Comparison:** whether any copied file differs from the current one.  A file on one side only is an edit.

The dependency is changed when its review reported fixes, when the comparison shows an edit, or when either signal is missing.  "No copy" is a missing comparison.  The outer session decides only whether something changed, not what the change means.

## The walk

1. The walk runs after the join and before the gate.  It runs even when a slice already fails the gate.
2. Go through the whole slice set in ascending change id order, one slice at a time.  Give one recheck to each slice that declares a changed dependency, whatever its own full review state, and at most one per walk.  Skip a slice that still stands as `NEEDS SPLIT`: it has no plan to check.
3. A recheck can mark its own slice as changed (*The pass*, return table).  The mark holds for the rest of the walk.  Every dependency points to a lower change id, so one walk reaches every dependent.

## Split dependencies

A split counts as a change. A slice whose dependency a re-cut repointed after the slice's own first review is in the walk for that reason alone: no signal or comparison takes it out. This covers every budget split, and a planner-trigger re-cut of one of that split's children. A re-cut made before its first review does not count, because the slice was then reviewed against the new dependency.

Such a dependency has two sides:

- **After:** every final replacement of the old parent, not only the last child that the dependency names. The pass gets the current plan of each.
- **Before:** the copy of the slice that the dependent named at its first review. It is never read as a current plan. A missing copy follows the missing-comparison rule above.

**An unplanned replacement.** A child whose lineage stopped at `NEEDS SPLIT` has no plan, so it is never rechecked, and its dependents are checked against the other replacements. If no replacement has a plan, the needed recheck cannot run and counts as a failed recheck. The gate fails in both cases.

## The pass

A recheck is one `ptp-run-at-model` main run at the `plan-review` family default target (`skills/ptp-run-at-model/references/family-default-target.md`).  Under `main=codex` it takes its model and effort from the `plan-review` Codex lookup chain of `ptp-codex-mode`.  It has no second reviewer and starts no further run.

**Input.**  The slice id, and for each changed dependency its id, the path of its current plan, and the path of its copy or the words "no copy".  Put the question, the mismatch definition, the limits, the pass condition and the five return items below in the prompt.

**Question.**  Does the slice's plan still agree with the current plan of each changed dependency?  The pass reads the difference between the copy and the current plan itself and uses it as a guide.  With no copy it reads the dependency's whole current plan.

**Mismatch.**  The slice's plan relies on something that the dependency's current plan states differently or no longer states.  Any other defect is not a finding.  Every mismatch counts, however small: `review.minSeverity` does not apply.

**Limits.**

- It may make small edits to its own slice's `proposal.md`, `design.md`, `tasks.md` and spec deltas, and to nothing else.  A dependency's files and every stage marker are off limits.
- A mismatch that needs more than a small edit stays open.
- It has no size check and never asks for a re-cut.  An oversized file is not a reason to fail.

**Pass condition.**  No mismatch is left, and `npx -y openspec validate <id> --strict`, run after the last edit, is clean.

**Return.**  Five things: the result, the number of mismatches found, the number fixed, the open mismatches, and the files it edited.

| Return | Recheck result | Slice marked changed |
|---|---|---|
| no mismatch left, validation clean | `passed` | only if it edited a file |
| a mismatch left, or validation not clean | `failed: <reason>` | only if it edited a file |
| no usable list of edited files | as its result says | yes |
| refused, `needs-human-action`, crashed, or no usable result | `failed: <reason>` | yes |

A recheck never changes the full review's terminal state.  A passed one clears no non-green review, and only the full review's state decides whether the slice may be re-cut for size.

## The marker after a failed recheck

The outer session writes it, because a pass that failed to run cannot.  A passed recheck writes none.

Run `node scripts/ptp-stage-record.js write --folder "<absolute slice folder>" --kind plan --update` with only this on stdin: `{ "terminalState": "cap-reached" }`.  The script is named relative to the ptp checkout.  It renews `timestamp` and keeps every other field.  Those fields keep describing the full review, so never add the recheck's counts to them.

Only when the script's reason is `no usable plan record to update`, run `write --kind plan` for the same folder without `--update`, with a whole record: `terminalState: "cap-reached"`, `reviewers: ["ptp"]`, `iterations: 1` and `minSeverity: "low"`.  Add the recheck's own `dispatch` (`skills/ptp-run-at-model/references/dispatch-record.md`) and `reviewTally`, both under the key `ptp`, each only when known.

Any other failure is only reported, with the script's reason, and changes no result.  Never write your own script for a record.

## Tally counts

Each recheck is one returned entry of the `tally` call (`skills/ptp-review-loop/references/review-tally-table.md`), beside the entries of the slice's full review: a `reviewTally` with the key `ptp`.  In it `cycles` is 1, `found` and `accepted` are the mismatches found, `fixed` is the number fixed, `capped` is the number left open, and the other counters are 0.  The call adds the passes.

A recheck that returned no counts makes the slice's whole tally unknown: send one unknown entry for each reviewer that ran and no counts at all.  A skipped entry stays skipped.

## Report lines

After its full review state, a rechecked slice's entry gets one line per recheck, in the order they ran:

```
Recheck: passed
Recheck: failed: <reason>
```

Open mismatches follow a failed line, one per line.  A `needs-human-action` reason keeps the follow-up command it names.

**Next step.**  When the full review is green and a recheck failed: fix what the lines name, if anything, run `/ptp:review-plan-full <id>`, then use `/ptp:full-apply`.  When the full review is not green, the advice for its state stands.

**`/ptp:full-apply` advice.**  The converged ids it offers leave out each slice with a non-green full review or a failed recheck, and every slice that depends on one of those, directly or not.
