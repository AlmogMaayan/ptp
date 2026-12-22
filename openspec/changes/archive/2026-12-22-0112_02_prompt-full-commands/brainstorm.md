## Decision

Add two thin commands, `/ptp:prompt-full` and `/ptp:prompt-fix-full`, owned by one new skill `skills/ptp-prompt-full/SKILL.md`.

The outer session makes two `ptp-run-at-model` calls in sequence, as `skills/ptp-brainstorm-full/SKILL.md:205-206` does.  The first is the unchanged restatement work of `skills/ptp-prompt-draft/SKILL.md:146-151`.  The second drives `ptp-review-loop` with `kind=prompt` on the returned text, main agent first and reviewer agent second.

The relay, the lesson append and the confirm-or-correct ask wait until the review ends.  They then run once, on the fixed text, and that text is what the conversation holds.

## Alternatives

- Two owning skills, one per command — rejected: a skill may declare several commands (`skills/ptp-prompt-draft/SKILL.md:6-7`, `scripts/check-prompt-budgets.js:417`), and the two flows differ only in the first run and the review context.

- Add both commands to `ptp-prompt-draft` — rejected: that skill promises one main run and no chaining (`:167-174`), so the review flow would need exceptions to its rules.

- One main run that restates and then reviews — rejected: the main agent would review a draft it just wrote in the same context, and a failed review would lose the restatement.

## Assumptions

- "Commands and skills" means one owning skill for both commands — the ownership checker needs a declaration per command, not a skill per command (`scripts/check-prompt-budgets.js:417`).

- The loop takes `promptText`, `requestContext` and `reviewRubric`, and returns the latest `promptText`, the terminal state and `reviewTally` — this is the contract of `0112_01_review-loop-prompt-kind`, which also owns the tally caption for a run with no change id.

- Empty text STOPs before any run — `/ptp:prompt` has no rule for it, and here it would start two main runs for nothing.

- The review run gets no learned insights — `ptp-brainstorm-full` Phase B gets none either (`skills/ptp-learn/SKILL.md:88`).

- A failed review still records the lesson of a correcting turn — the correction is the user's own text and does not depend on the review.
