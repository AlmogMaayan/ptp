## Decisions

**One owner for the copy rules.**  `skills/ptp-run-at-model/references/dispatch-record.md` holds the shapes, the source of each value and the omit rule.  Writers link to it and add no rule of their own.  The label rule for Codex values stays in the "Scored target" section of `references/family-default-target.md`, and the new file links there.

**Fixed prompt sentences.**  A run can only copy what it can find, so the wording is fixed.

- Claude run: ``You are running at model `<model>`.`` beside the existing effort line.  This is the sentence the full-apply review prompt already uses.
- Codex run: ``You are running at Codex model `<model>`, reasoning effort `<effort>`.``  The values are the ones resolved for `-m` and `-c`.

**The value belongs to the pass, not to the session around it.**

| What ran | Values to copy |
|---|---|
| A Claude run or Claude review pass | the Claude values its own prompt names |
| A Codex main run, or a review pass it does itself | the Codex values its prompt names |
| A `codex exec` call the run started | the values sent with `-m` and `-c`; `codex-default` for a flag not sent |
| A main run the writer itself dispatched, as in `/ptp:review-fix` step 7 | the values it put in that run's prompt |

So `/ptp:codex-review-loop` records the Codex values under `codex`, not the Claude model that drove the loop.  Under `roles.main=codex`, the `ptp-apply` agent records the values of its `codex exec` call, not its own.

A Claude pass never copies Codex values.  If its prompt names no Claude values, it has none.

**An entry is whole or absent.**  An entry needs both `model` and `effort` as non-empty strings.  Without both, leave the entry out.  With no entry left, leave `dispatch` out.  The rest of the record is written as usual, and the run's report says in one line that the values were left out.

This differs from `reviewTally`, whose keys must equal `reviewers`.  Here a missing key only means the values were not known.

**The orchestrator fills the map itself.**  A `-full` run holds both phases in one context, so it already has both sets of values.  The loop's `deferMarker` return does not change.

**Return contracts do not change.**  `ptp-apply` and `ptp-review` put `dispatch` in the record file only, as `tests` does today.

**An escalated review records its own values.**  The first review run writes no marker when it escalates.  The second run writes the only one, with the model its own prompt names.

## Display

`/ptp:status` adds `ran at <model>/<effort>` for a lifecycle record, and one `ran at` followed by `<key>=<model>/<effort>` entries joined with `, `, `ptp` first, for a review record.  A slash is used because Codex model names contain dots and dashes.
