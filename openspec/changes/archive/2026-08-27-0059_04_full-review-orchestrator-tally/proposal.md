# Aggregate and print the review tally in the four dual-reviewer orchestrators

## Why

Each `-full` review run drives two `ptp-review-loop` phases that will return a `reviewTally`
(`0059_01`/`0059_02`), but no orchestrator joins them: `commands/review-full.md:82-91`,
`commands/review-plan-full.md:82-90`, `skills/ptp-review-brainstorm-full/SKILL.md:140-160` and
`skills/ptp-review-prd-full/SKILL.md:161-180` report two independent phase blocks and a verdict, so a
reader never sees how many cycles the change actually cost. The tally is also absent from the one
combined marker write, so the fact dies with the session.

## What Changes

- **`skills/ptp-review-loop/SKILL.md`** — its `## Review-convergence marker` section, which already
  owns the `deferMarker` contract and the combined-write last-phase rules, gains the **single**
  statement of the aggregation rule: merge the phase returns into one reviewer-keyed aggregate; a
  phase that ran contributes its tally **verbatim** (so `capped` comes from the phase that capped and
  is never re-derived or zeroed); a phase that did not run contributes no entry and renders as the
  skip row; an absent or unparseable phase tally renders `unknown`, never `0` and never an abort.
- **The four orchestrators** — `commands/review-full.md`, `commands/review-plan-full.md`,
  `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md` — each gain one
  short paragraph that **cites** that rule and the shared formatter, and place the rendered table in
  the terminal report at **every** terminal state: `BOTH PHASES DONE`,
  `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `PHASE 2 ITERATION CAP REACHED`, and the Phase-1
  `ITERATION CAP REACHED` — including the two commands' Phase-1-cap **STOP**, which short-circuits
  the combined summary but not the table, exactly as it does not short-circuit the marker write.
- **The combined marker write** in all four carries the same aggregate into `reviewTally` on the one
  `stages/<kind>.json` write; a write failure stays reported and non-terminal-state-changing.
- **`agents/ptp-review.md`** — the inlining variant — aggregates identically and carries the
  aggregate into both its `stages/code.json` write and an additive structured return field. It
  renders no table: its final message is JSON with no prose.
- **Spec deltas** — `review-loop`, which already owns the cross-orchestrator dual-reviewer rules,
  gains four ADDED requirements; no per-orchestrator capability is forked.

## Context

Part of splitting 'display a review-cycle summary table after every relevant ptp process' into slices
0059_01_review-cycle-tally-capture, 0059_02_review-tally-table-format,
0059_03_review-tally-in-stage-markers, 0059_04_full-review-orchestrator-tally,
0059_05_single-change-process-tally-reports, 0059_06_multi-change-orchestrator-tally-rollup. This
slice depends on 0059_02_review-tally-table-format, 0059_03_review-tally-in-stage-markers.

The single-change command wrappers (`0059_05`) and the multi-change orchestrators (`0059_06`) are out
of scope; they relay what this slice prints.
