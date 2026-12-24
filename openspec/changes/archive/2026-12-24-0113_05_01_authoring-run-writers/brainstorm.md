## Decision

Add two lifecycle stage records, `brainstorm-run` and `plan-run`.  Each one says that a run wrote the brainstorm or the plan, and its `dispatch` field says which model and effort did it.

They need their own files.  `stages/brainstorm.json` and `stages/plan.json` belong to the reviews, and a review overwrites them (`skills/ptp-review-loop/SKILL.md:385-400`).

The run that writes `brainstorm.md` saves its record right away.  A plan run saves its record last, and only after the plan is valid.

The write rules live in one new reference file under `skills/ptp-run-at-model/references/`.  Every writer points to it.

This slice covers the brainstorm commands, `/ptp:plan` and the container rule.  `0113_05_02_plan-multiple-run-records` covers what `/ptp:plan-multiple` writes and moves itself, and `0113_05_03_status-authoring-run-notes` covers the display.

## Alternatives

- Put the write into the `ptp-brainstorming` skill — rejected: `/ptp:brainstorm-only` and the thinking step of both decompose runs use it too, and they may write no change-folder brainstorm.
- Let the outer session write the record after the run returns — rejected: a plan run that fails later would lose the brainstorm's record.
- Record failed runs too — rejected: there is no artifact to describe, and the run's report already carries the failure.

## Assumptions

- `NEEDS SPLIT` counts as "no plan", so it writes no `plan-run` record, although `commands/plan.md` step 6 calls it a success.
- A new run that fails leaves an older `plan-run` record in place.  Nothing reads it to decide, and deleting it would be a second kind of write.
- A review that edits `brainstorm.md` is not its author, so it writes no `brainstorm-run` record.
- The `dispatch` rules come from slice `0113_04_stage-record-run-model`, which lands first.
