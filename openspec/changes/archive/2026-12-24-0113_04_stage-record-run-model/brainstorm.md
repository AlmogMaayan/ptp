## Decision

Every stage record a run already writes gains one optional field, `dispatch`, that says which model and effort the run used.

Lifecycle records (`stages/apply.json`, `stages/archive.json`) hold one `{"model", "effort"}` pair.  Review records (`stages/brainstorm.json`, `stages/plan.json`, `stages/code.json`) hold one such pair per reviewer that ran, keyed like `reviewers`.  `/ptp:review-fix` runs no reviewer (`commands/review-fix.md:96`), so it uses the single key `fix`.

A run cannot know its own model (`workflows/ptp-full-apply.js:121-122`).  So the prompt that starts it must name both values, and the run copies them.

Today `ptp-run-at-model` names only the effort (`skills/ptp-run-at-model/SKILL.md:192`), and so does the full-apply apply prompt (`workflows/ptp-full-apply.js:273-277`).  The full-apply review prompt already names both (`:128-129`).

The copy rules live in one new reference file under `skills/ptp-run-at-model/references/`.  Each writer points to it.

## Alternatives

- Write the rules into every writer — rejected: ten files would repeat them, and `agents/ptp-review.md` has 48 words left under its 1500-word limit.
- Let the outer session add the values after the run ends — rejected: that is a second write to a file that is written once, and the full-apply workflow cannot write files (`skills/ptp-full-apply/SKILL.md:25`).
- Store one pair on a review record — rejected: the two reviewers run on different models.
- Put the values inside `reviewTally` — rejected: its counters are a closed set of integers (`openspec/specs/stage-records/spec.md:281-289`).

## Assumptions

- The recorded Claude model is the name that was dispatched, such as `opus`, not a full model id — that name is all the caller passes (`skills/ptp-run-at-model/SKILL.md:293`).
- "Every spawn prompt" means the prompts of runs that can write a record.  The brainstorm scout is read-only and writes none, so its prompt stays — `agents/ptp-brainstorm-scout.md` holds only `Read`, `Glob` and `Grep`.
- `/ptp:archive`'s chained flows need no edit — they run its step 6 as written (`skills/ptp-archive-and-deploy/SKILL.md:78-81`).
- The model of an inline fix inside a review is not recorded — the field covers the review passes, and the report already names the fix target.
- `/ptp:review-fix` on a code review still writes no file (`commands/review-fix.md:95`), so its values are not recorded.
- The rule for Codex values and the `codex-default` label comes from slice `0113_01_prompt-task-target`, which lands first.
