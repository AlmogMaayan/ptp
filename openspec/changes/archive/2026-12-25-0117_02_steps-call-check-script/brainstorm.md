## Decision

The steps that write or review planning artifacts make one `scripts/ptp-check.js` call where they now make two calls and count words by hand (`commands/plan.md:143,157`, `commands/review-plan.md:90-93`, `commands/codex-review-plan.md:67-68`, `skills/ptp-review-loop/SKILL.md:492-493,660,672`).

Each rule keeps its present owner.  `commands/plan.md` owns the plan order.  `commands/review-plan.md` owns the review order and its fallbacks.  `references/bounded-review.md` owns how the loop reads sizes.  The other files point to them.

`skills/ptp-review-loop/SKILL.md` holds 9,870 words, and the limit is 10,000 (`scripts/check-prompt-budgets.js`).  So its edits replace text, and new detail goes into the reference files.

## Alternatives

- One new shared file for the call and its fallbacks — rejected: a plan run fixes a failed validation and a review reports it, so the shared part is one command line, and every run would load one more file.
- Reuse the output of step (h) as the check of the next review pass — rejected: it saves one call per round, but it changes how passes work, and that belongs to the review-loop slimming epic.
- Show Codex only the validation and lint parts of the output — rejected: the caller would have to cut the text, and one sentence can say that sizes are not findings.

## Assumptions

- `0117_01_check-script` ships first with the interface the epic brainstorm fixes.  It also owns any edit to the `workspace` spec, because the script starts the OpenSpec CLI.
- In a review, the word-count rows are information and raise no finding.  A legacy change shows no sizes to a reviewer today, and the loop's own size check already covers them.
- In the loop, both size rules still apply to legacy changes, as today (`references/bounded-review.md:51-60`).
- Any `validate:` line without a pass or a fail counts as no validation result.
- `prompt-compaction` needs an edit: its artifact payload names only the validation result (`openspec/specs/prompt-compaction/spec.md:248`), although the lint report is already sent.
- `stage-records` needs none: its `plan-run` rule asks only that validation passed on the final text (`openspec/specs/stage-records/spec.md:532`).
- `compact-writers` says that no overrun changes a plan, but `commands/plan.md:160` makes a keyed one binding.  The spec edit follows the command.
- New checks on command files go into `scripts/ptp-apply-role-tests.js`, because `scripts/ptp-test.js` runs it and does not run `scripts/ptp-single-pass-role-tests.js`.
