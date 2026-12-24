## Decisions

**One new file owns the detail.**  `skills/ptp-full/references/narrow-recheck.md` holds the copy, the changed rule, the walk, the pass, the result, the marker write, the tally counts and the report lines.  `SKILL.md` states each rule in one sentence and points there.

**The copy is per slice and per run.**  Phase A makes one new folder with a unique name under the OS temp folder, never inside the workspace, with one subfolder per slice id.  It copies `proposal.md`, `design.md`, `tasks.md` and `specs/**/spec.md`, once per slice, before that slice's first review.

A copy that fails means "no copy" and never stops the run.  The run leaves the folder behind.

**The outer session only decides whether something changed.**  It compares each copied file with the current one, and a file on one side only counts as an edit.  For each changed dependency the pass gets the path of the current plan and of the copy, if there is one, and reads the difference itself.

**Only slices of this run count as dependencies.**  A declared dependency outside the slice set was not reviewed here, so it is never checked.

**A mismatch has one definition.**  The slice's plan relies on something that the dependency's current plan states differently or no longer states.  Any other defect is not a finding.  A mismatch that needs more than a small edit stays open.

**The outer session writes the marker, not the pass.**

**A repeated walk covers only new changes.**  Today's cycle can run the walk again after a re-cut.  The new walk covers the whole set, but counts only slices reviewed since the last walk as changed at its start.  A failed recheck stays failed for the rest of the run, unless the slice is re-cut for size.  Its result is then dropped with the old slice, and the children start with none.

## The pass

It is one `ptp-run-at-model` main run at the `plan-review` family default target.  Under `main=codex` it uses the `plan-review` Codex lookup chain of `ptp-codex-mode`.  It starts no further run.

It returns five things: the result, the number of mismatches found, the number fixed, the open mismatches, and the files it edited.

| Return | Recheck result | Slice marked changed |
|---|---|---|
| no mismatch left, validation clean | `passed` | only if it edited a file |
| a mismatch left, or validation not clean | `failed: <reason>` | only if it edited a file |
| no usable edit list | as its result says | yes |
| refused, `needs-human-action`, crashed, or no usable result | `failed: <reason>` | yes |

## Marker after a failed recheck

The outer session reads the slice's `stages/plan.json` and writes it back with two fields changed:

- `terminalState` is `cap-reached`;
- `timestamp` is the time of this write.

`reviewers`, `iterations`, `minSeverity`, `dispatch` and `reviewTally` keep describing the full review, because `stage-records` lets no writer sum a counter.

With no usable marker on disk it writes `kind: plan`, `reviewers: ["ptp"]`, `iterations: 1` and `minSeverity: low` beside those two.  It adds the recheck's own `dispatch` and `reviewTally` when they are known.

The write follows the atomic protocol of `skills/ptp-review-loop/SKILL.md`.  A failed write is reported and changes no result.

## Tally

The counts of each recheck go under the `ptp` key: `cycles` is 1, `found` and `accepted` are the mismatches found, `fixed` is the number fixed, `capped` is the number left open, and the other counters are 0.

A recheck that returned no counts makes the slice's tally `unknown`.

## Report

A rechecked slice's entry gets one line per recheck, in order, after its full review state:

```
Recheck: passed
Recheck: failed: <reason>
```

Open mismatches follow a failed line, one per line.  A `needs-human-action` reason keeps the follow-up command it names.  When the full review is green, the next step for a failed recheck is to fix what its lines name, if anything, run `/ptp:review-plan-full <id>`, and then use `/ptp:full-apply`.  Otherwise the advice for the full review's state stands.

## Invariants

- The recheck never changes a full review's terminal state.
- Only the full review state decides whether a slice may be re-cut for size.
- A slice is rechecked even when another slice already fails the gate.
- The serial path makes no copy and runs no recheck.
- `SKILL.md` ends with at most the 9,331 words it holds today, which leaves room for `0115_02_recut-before-recheck`.
