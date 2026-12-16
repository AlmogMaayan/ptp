# Roll the review-tally table up across every multi-slice ptp run

## Why

`0059_05` gives a single change its own tally table, but the commands that actually run an epic —
`/ptp:full-plan`, `/ptp:full-apply`, `/ptp:full` — report per slice and would show none of it, so the
epic-level question ("which slice burned the review cycles") stays unanswerable exactly where it is
asked.

## What Changes

- **`skills/ptp-full/SKILL.md`** renders the same per-slice tables in Phase A's plan-convergence STOP
  report and in the combined report's plan-phase summary, sourced from each `review-plan-full`
  member's terminal outcome. A slice that received a post-join cross-slice recheck renders the
  key-wise sum of its passes and names the pass count. The apply-phase half is deferred to
  `ptp-full-apply`, unrestated.
- **`workflows/ptp-full-apply.js`** carries an optional `reviewTally` object in `REVIEW_SCHEMA` and
  surfaces it on the story record beside the existing `fixCounts` (`'unknown'` when the return has
  none). No gate reads it; `args`, prompts, timings, and the halt rules are untouched.
- **`skills/ptp-full-apply/SKILL.md`** renders one table per story inside the existing three-bucket
  report, under that story's outcome row. When the returned tally is missing for a story whose review
  was spawned, the skill — which holds `Bash`, unlike the workflow sandbox — reads the slice's
  persisted `stages/code.json` `reviewTally` (`0059_03`) and labels the table marker-sourced;
  `unknown` when neither exists. A `never-started` story gets no table and no marker read. An
  escalated story renders the escalated run's tally with the first run's surfaced alongside.
- **Spec deltas** under `full-plan` and `full-apply-review-target`.
- **Out of scope:** `/ptp:status`, telemetry export/analysis, any new persisted file, any new bucket,
  and the table format itself (`0059_02`'s, cited by name).
- **`/ptp:plan-multiple` is deliberately excluded.** It wraps no review orchestrator — its members
  are `/ptp:plan` runs, which review nothing — so `0059_05_single-change-process-tally-reports`'s
  "a process that wraps no review prints no tally" rule governs it: its step-6 report carries no
  tally table and no `unknown` placeholder, and `commands/plan-multiple.md` is not edited here.

## Context

Part of splitting "display a review-cycle summary table after every relevant ptp process" into slices
0059_01_review-cycle-tally-capture, 0059_02_review-tally-table-format,
0059_03_review-tally-in-stage-markers, 0059_04_full-review-orchestrator-tally,
0059_05_single-change-process-tally-reports, 0059_06_multi-change-orchestrator-tally-rollup. This
slice depends on 0059_02_review-tally-table-format (the table format every delta here cites by
name), 0059_03_review-tally-in-stage-markers (the persisted `reviewTally` the apply-phase fallback
reads), 0059_04_full-review-orchestrator-tally (the additive `reviewTally` return field on
`agents/ptp-review.md` that populates the new `REVIEW_SCHEMA` property), and
0059_05_single-change-process-tally-reports (the no-review-no-tally rule that scopes this slice).
