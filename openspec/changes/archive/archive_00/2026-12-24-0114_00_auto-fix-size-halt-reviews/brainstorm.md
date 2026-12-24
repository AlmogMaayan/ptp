## Decision

The shared review loop repairs a size halt itself: where step (h) ends the run today (`skills/ptp-review-loop/SKILL.md:663-666`), it trims the document once, then reviews it once more.

A clean result is `DONE`, and anything else is still `ARTIFACT BUDGET EXCEEDED`.

For that leftover halt, `/ptp:full` and `/ptp:full-plan` split a plan by default, by changing the default of `review.autoRecutOnBudgetExceeded` to `true` in the registry and the reader (`skills/ptp-config/SKILL.md:81-85`, `skills/ptp-full/SKILL.md:45-56`), and `/ptp:full` sends a brainstorm on to Phase A, which splits it, or plans it as one change when it is one unit.

## Alternatives

- Only change that default — rejected: it splits documents under their limit, and never covers the brainstorm gate (`skills/ptp-full/SKILL.md:80`).
- Repair in `/ptp:full` after the halt — rejected: standalone review commands would not trim.
- Check the trim with only the final-pass fix check — rejected: it reads only the edits, and the halt cut off full reviews that never came back clean.
- Remove the three-growing-rounds check — rejected: a brainstorm has only a soft limit (`skills/ptp-artifact-contract/SKILL.md:33`), so nothing else limits its growth.
- Remove the key and always split — rejected: users who set `false` would lose their choice.

## Assumptions

- The extra review is allowed even when `review.maxIterations` is used up.  Each document is trimmed once per review run: if the main phase trimmed it, its reviewer-phase halt goes straight to the split.
- The extra review also covers the fixes made just before the halt, and gets the trim's before and after text, so a lost requirement counts as a finding.  Its own fixes get the usual size check and final fix check.
- Trimming follows the existing rule: remove repeats and rationale, never a required fact (`skills/ptp-review-loop/references/bounded-review.md:36-45`).
- If a plan document is still over its limit after the trim, the trim is undone and the plan is split without the extra review.
- A halted document's open findings are passed to the decompose run and to every planner, which must settle them.  The report lists them, and says when the second reviewer never ran.
- The plan split keeps its existing guards, limits and stop rules (`skills/ptp-full/SKILL.md:163-215`).
- `ITERATION CAP REACHED` still stops the run.
- Standalone commands trim, but only recommend a split.
- The stage marker format does not change.
- Slices `0113_03` and `0113_05` are already split and archived, so they need no repair.
