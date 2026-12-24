## Decision

When a plan or brainstorm review breaks the size check only because a document kept growing, the shared loop runs one extra full review in place of the halt at `skills/ptp-review-loop/SKILL.md:663-666`.

The halt today skips the final fix check (`skills/ptp-review-loop/references/final-pass-fix-check.md:7`), so the last fixes are never looked at.  The extra review looks at them.

It is always the last pass.  A clean result is `DONE`, and anything else is `ARTIFACT BUDGET EXCEEDED`.

A document over its keyed budget still halts directly.

The rules live in a new file, `skills/ptp-review-loop/references/size-repair.md`, because `SKILL.md` has 9755 words and its limit is 10000 (`scripts/check-prompt-budgets.js:31`).

## Alternatives

- Run only the final-pass fix check after the breach — rejected: it reads only the edits, while the halt cut off a review that never came back clean.
- Drop the growth rule — rejected: a brainstorm has only a soft limit (`skills/ptp-artifact-contract/SKILL.md:33`), so nothing else limits its growth.
- Let normal passes continue after the breach — rejected: the document could keep growing up to the cap.

## Assumptions

- The growth rule needs three measured passes, so the extra review is reachable only when `review.maxIterations` is 3 or more.  The default is 1 (`skills/ptp-review-loop/SKILL.md:75`).
- Each phase of a `-full` review runs its own loop, so each phase can have its own extra review.
- `0114_01_01_open-findings-outcome` decides which open findings a size halt returns and how `capped` counts them.  This slice adds only the two new reasons for a halt.
- The stage marker keeps its format.
- Trimming the document belongs to a later slice, which changes only the entry condition.
