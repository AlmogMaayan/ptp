## Decisions

**One definition.**  `openFindings` is defined only in `bounded-review.md`, in its own section.  `SKILL.md` names the field in its three return lists and links there, because its body has a 10,000-word limit and two later slices also add to it.

**Item shape.**  Each item has `severity`, `location`, `description` and `suggestedFix`, copied from the review finding.  The mark `(fixed, not checked)` is added at the end of `description`.  A failed verify has only a `description`, `verify failed: <result>`.

**What the list holds.**

| End of the run | Items |
|---|---|
| `DONE` | none, an empty list |
| after a final-pass fix check | what the check left open |
| no fix check ran, not `DONE` | from the last completed pass: confirmed in-scope findings not fixed, a failed verify, and the marked fixes |

A below-threshold finding is never an item.  A missing field means "not reported", never "nothing open".

**The tally does not read this list.**  `capped` counts the confirmed findings still open, never the length of `openFindings` or `fixed_candidates`.  So a marked fix counts as `fixed`, and a failed verify counts nowhere.

**When both are set.**  The loop finalizes `fixed`, `capped` and `openFindings` before it prints the report, at a size halt as at the other end states.

## Fixed phrases

The assertions match these, so write each on one physical line.

| Id | File | Phrase |
|---|---|---|
| `open-findings-every-state` | `bounded-review.md` | `openFindings` then, within 200 characters, `every terminal state` |
| `open-findings-unchecked-fix` | `bounded-review.md` | `(fixed, not checked)` |
| `open-findings-failed-verify` | `bounded-review.md` | `verify failed: <result>` |
| `open-findings-not-in-marker` | `bounded-review.md` | `never enters the stage marker` |
| `open-findings-returned` | `SKILL.md` | `openFindings` within 700 characters after `deferMarker = true` |
| `tally-size-halt-return` | `review-cycle-tally.md` | `at every terminal state, ARTIFACT BUDGET EXCEEDED included` (state name in backticks) |
| `capped-not-from-candidates` | `review-cycle-tally.md` | `never from fixed_candidates` (name in backticks) |
| `tally-before-size-check` | `SKILL.md` | `accumulate this iteration's cycle`, then later `Size measurement` |
| `tally-no-two-state-return` | `SKILL.md` | forbids `at both DONE and ITERATION CAP REACHED` (names in backticks) |
