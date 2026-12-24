# The stage-record `dispatch` field

This file is the single source of truth for the optional `dispatch` field of a stage record: its shapes, where each value comes from, and when it is left out.  Writers link here and add no rule of their own.

`dispatch` records the model and effort a run used.  It is written in the record's existing single atomic write.  It decides nothing: no gate, skip rule or fingerprint reads it.  `stages/opus-recut.json` does not carry it.

## Shapes

On a lifecycle record (`stages/apply.json`, `stages/archive.json`), one object for the run that did the work:

```json
"dispatch": { "model": "sonnet", "effort": "high" }
```

On a review record (`stages/brainstorm.json`, `stages/plan.json`, `stages/code.json`), one entry per reviewer that ran, keyed as in `reviewers`:

```json
"dispatch": {
  "ptp":   { "model": "opus", "effort": "high" },
  "codex": { "model": "gpt-6-astra", "effort": "high" }
}
```

A phase that did not run has no entry.  A `-full` run holds both phases in one context, so it fills both entries itself.  A `deferMarker` phase returns nothing new for this.

`/ptp:review-fix` runs no reviewer, so it writes its own run under the single key `fix`:

```json
"dispatch": { "fix": { "model": "sonnet", "effort": "high" } }
```

## Where each value comes from

A run copies these values and takes them never from its own knowledge.  The value belongs to the pass, not to the session around it.

| What ran | Values to copy |
|---|---|
| A Claude run or Claude review pass | the Claude values its own prompt names |
| A Codex main run, or a review pass it does itself | the Codex values its prompt names |
| A `codex exec` call the run started | the values sent with `-m` and `-c`; `codex-default` for a flag not sent |
| A main run the writer itself dispatched, as in `/ptp:review-fix` step 7 | the values it put in that run's prompt |

So `/ptp:codex-review-loop` records the Codex values under `codex`, not the Claude model that drove the loop.  Under `roles.main=codex`, the `ptp-apply` agent records the values of its `codex exec` call, not its own.

A Claude pass never copies Codex values.  If its prompt names no Claude values, it has none.

An escalated review records its own values: the first run writes no marker, and the second writes the only one, with the model its own prompt names.

The `codex-default` label for an unset Codex value follows *Printing the target* in the "Scored target" section of [`family-default-target.md`](family-default-target.md), and is not restated here.

## When to leave it out

An entry is whole or absent: it needs both `model` and `effort` as non-empty strings.  Without both, leave the entry out.  With no entry left, leave `dispatch` out.  The rest of the record is written as usual, and the run's report says in one line that the values were left out.  An omission never changes the terminal state and never stops the write.

This differs from `reviewTally`, whose keys must equal `reviewers`.  Here a missing key only means the values were not known.

## Return contracts

`ptp-apply` and `ptp-review` put `dispatch` in the record file only.  Their returned JSON does not change.
