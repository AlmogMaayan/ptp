## Decisions

**One entry point.**  `size-repair.md` § *Entry* states it: the extra review starts when growth is the only breach and every artifact is within its keyed budget.  `SKILL.md` and `bounded-review.md` link to it.

**The extra review is a normal iteration with four differences.**

| Step | On the extra review |
|---|---|
| (a) | adds 1 to `iteration` and skips the cap check; `MAX_ITERATIONS` keeps its value |
| (g2) | records the fix diff, as the last allowed pass does |
| (h) | any breach halts at once, with no fix check |
| (i) | runs the final-pass fix check and never returns to (a) |

Steps (b) to (g1) are unchanged.  Fixes from earlier passes stay in `fixed_candidates`, so one that did not hold is removed the usual way.

**The extra review decides its own end state, whatever its number.**  A breach on pass 4 of 5 makes the extra review pass 5 of 5.  It still ends as an extra review, so it never reaches `ITERATION CAP REACHED` and never prints a final-round line.

**A failed review call is not a pass.**  The call failed when it errors or returns no usable review.  The loop then takes back the 1 that step (a) added, and records no summary row, size entry or cycle.  Steps (c) to (i) do not run.  The last completed pass is still the breaching one, so its open findings are reported under the existing size-halt rule.

**Two open items are not findings.**  `review failed: <result>` and `verify failed: <result>` are `openFindings` items with only a `description`.  They have no stable key, and `capped` does not count them.

**The state is one flag.**  Whether the current pass is the extra review is held in the conversation only.  It is never written to the marker, whose `iterations` may be one above the cap.

## End states

| Extra review | Terminal state |
|---|---|
| no confirmed in-scope finding | `DONE` |
| fixes, no breach, fix check leaves nothing open | `DONE` |
| fix check leaves anything open, a failed verify included | `ARTIFACT BUDGET EXCEEDED` |
| fixes that breach either size condition | `ARTIFACT BUDGET EXCEEDED` |
| failed review call | `ARTIFACT BUDGET EXCEEDED` |

## Fixed phrases

The assertions match these, so write each on one physical line.

| Id | File | Phrase |
|---|---|---|
| `size-repair-pointer` | `SKILL.md`, step (h) | `references/size-repair.md` within 700 characters after `Size measurement` |
| `size-repair-growth-route` | `bounded-review.md` | `growing rounds) → the extra review` |
| `size-repair-entry` | `size-repair.md` | `every artifact is within its keyed budget` |
| `size-repair-past-cap` | `size-repair.md` | `skips the cap check` |
| `size-repair-last-pass` | `size-repair.md` | `always the last pass` |
| `size-repair-one-only` | `size-repair.md` | `never a second extra review` |
| `size-repair-no-cap-state` | `size-repair.md` | ``never `ITERATION CAP REACHED` `` |
| `size-repair-done-line` | `size-repair.md` | `Converged on the extra review` |
| `size-repair-failed-call` | `size-repair.md` | `review failed: <result>` |
| `size-repair-fix-check` | `final-pass-fix-check.md` | `and on the extra review` |
| `size-repair-cycle` | `review-cycle-tally.md` | `A completed extra review is one cycle` |
