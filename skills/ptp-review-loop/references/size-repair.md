# The size repair and the extra review

Loaded by `skills/ptp-review-loop/SKILL.md` when step (h) finds a size breach, and at every step of the extra review.  The breach conditions are in `bounded-review.md` § *The size measurement and the halt*.

The size repair is one trim of every breaching document, followed by one extra review.  It runs at most once per loop run, for `kind` ∈ {`artifact`, `brainstorm`} only.

## Entry

A document is breaching when it meets either breach condition.  The first matching row wins:

| Breach | Result |
|---|---|
| on the extra review | halt, no trim |
| a breaching document is named in the input `trimmedDocuments` | halt, no trim, even when others are not named |
| any other | one size repair covering every breaching document |

The document names are `brainstorm.md`, `proposal.md`, `design.md`, `tasks.md` and `specs`, which is all spec deltas as one document.  An absent input is an empty list, and an unknown name in it is ignored.

A size repair replaces both the halt and, on the last allowed pass, the final-pass fix check.  "Halt" is always the terminal state `ARTIFACT BUDGET EXCEEDED`.

## The trim

1. The loop copies the full text of every document the kind owns, with specs kept file by file.  This is the undo copy.  It is held in the conversation only and never enters a prompt to the reviewer.
2. The party that fixes at step (g2) trims each breaching document once, in one separate call, under the same `fixDispatch` and `fixTarget`.  Step (g1) does not run again.  Under `roles.main = codex` the Claude reviewer still edits nothing.  The rules in `bounded-review.md` § *Fixing (step (g2))* apply: cut repeats and rationale, never a required fact, and keep each `MODIFIED` spec block complete.
3. The loop checks the trim record against the undo copy and the current text.
4. The loop measures again with the `--sizes-only` form of the call in `bounded-review.md`, for either kind, and reads the result table.  It does not validate or lint here.  A missing row is counted as that file says.

The trim, and an undo that needs a call, are each one more fixing call.  They are the exception to "once per fix pass" in the `dispatched` row of `SKILL.md` § *Fix dispatch*.

**The trim record** has the form of `final-pass-fix-check.md` § *The fix diff*: file, before text and after text, one entry per changed passage and never a whole document.  The party that trims returns the record with every trim, on any pass, an empty one included, and the prompt of a trim call requires it.  It is held in the conversation only.  It is complete when its edits turn the undo copy into the current text, so an empty record over unchanged text is complete.  A trim that errors, is refused, needs human action, or returns no record is a failed trim, and so is an edit to a document that did not breach.

## After the trim

The first matching row wins:

| After the trim | Result |
|---|---|
| a trimmed document is over its keyed budget, the trim failed, or the record is incomplete | undo, then `ARTIFACT BUDGET EXCEEDED` with no extra review |
| otherwise | the extra review runs, also when nothing was cut |

So the extra review runs only when the trim passes the budget and record checks.  The growth condition is not applied to the trimmed sizes.  There is never a second trim.

**Undo.**  The party that fixes writes the undo copy back into every document, including one that met its budget.  The loop then compares each document with the copy and names any that still differ, or that it cannot read, as not restored.  The halt is the same when the undo fails.

**Sizes.**  The trimmed sizes are reported but never become an `artifact_sizes` entry.  Growth on the extra review is therefore compared with pre-trim sizes.

## The extra review

The extra review is one more full iteration and always the last pass of its loop run.  Whether the current pass is the extra review is one flag, held in the conversation only and never written to the marker.  `fixed_candidates` is kept, so an earlier fix that did not hold is removed the usual way.  Steps not listed here are unchanged:

| Step | On the extra review |
|---|---|
| (a) | adds 1 to `iteration` and skips the cap check; `MAX_ITERATIONS` keeps its value |
| (b) | the reviewer also gets the trim record, with the instruction that a required fact the trim removed is a finding |
| (d) | a finding that the trim removed a required fact is never a carry-over and goes to step (e) |
| (g2) | records the fix diff, as the last allowed pass does |
| (h) | any size breach, by either condition, halts at once and keeps the trimmed text: no trim, no fix check and never a second extra review |
| (i) | runs the final-pass fix check (`final-pass-fix-check.md`) and never returns to step (a) |

**A failed review call is not a pass.**  The call failed when it errors or returns no usable review.  Take back the 1 that step (a) added, and record no summary row, no `artifact_sizes` entry and no cycle.  Steps (c) to (i) do not run.  The last completed pass is then still the breaching one, so its open findings are reported as at any size halt, plus the item `review failed: <result>`.  The trimmed text is kept.

## End states

| Extra review | Terminal state |
|---|---|
| no confirmed in-scope finding | `DONE` |
| fixes, no breach, and the fix check leaves nothing open | `DONE` |
| the fix check leaves anything open, a failed verify included | `ARTIFACT BUDGET EXCEEDED` |
| fixes that breach either size condition | `ARTIFACT BUDGET EXCEEDED` |
| failed review call | `ARTIFACT BUDGET EXCEEDED` |

These hold whatever the pass number: an extra review that is pass 5 of 5 still ends as an extra review, never `ITERATION CAP REACHED`.

## Outcome and report

**`trimmedDocuments`** in the outcome lists each document of this run's repair that was not restored, even when nothing was cut in it.  With no repair, or a full undo, it is an empty list.  Names that came only from the input are not in it.  It is returned at every terminal state of kinds `artifact` and `brainstorm`, in both `deferMarker` modes, and never written to the marker.

- After a repair, the report has one trim line per document of the repair: its word counts before and after, or `restored`, or `not restored`.  A document outside the repair that the undo could not restore is also named `not restored`.
- `DONE` carries `Converged on the extra review after a size trim` in place of any final-round line.
- `ARTIFACT BUDGET EXCEEDED` after an extra review names that review and its open items as the reason.  It recommends a split and starts none.
- `iterations` counts a completed extra review, so it may be one above the cap.
- `review failed: <result>` and `verify failed: <result>` are `openFindings` items with only a `description`.  They have no stable key, and `capped` does not count them.
