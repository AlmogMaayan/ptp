# Single-change process tally reports

## Why

A user who runs `/ptp:brainstorm-full` or `/ptp:prd-full` sees the wrapped review's terminal state
but not how many findings each reviewer raised, fixed, or rejected — the tally the wrapped
orchestrator now produces dies at the seam. Surfacing it at the outermost report is the whole point
of the epic, and the same pass must record which single-change processes deliberately print **no**
tally so the rule is not later misapplied.

## What Changes

- `/ptp:brainstorm-full` and the `ptp-brainstorm-full` skill relay the per-change tally returned by
  the wrapped `ptp-review-brainstorm-full` step into their terminal report, in the shared
  review-tally table format, at every terminal state — including `ITERATION CAP REACHED`,
  `PHASE 2 ITERATION CAP REACHED`, and the brainstorm-gate STOP.
- `/ptp:prd-full` and the `ptp-prd-full` skill do the same for the wrapped `ptp-review-prd-full`
  step, one table per epic on a multi-epic selector.
- Both render `unknown` when the wrapped step returned no tally (notably a gate STOP, where Phase B
  never ran) rather than inventing zero counts. That case is the non-table line
  `Review tally: unknown`, not an empty or all-`unknown` table — see design.md.
- `/ptp:plan` and `/ptp:apply` gain an explicit negative rule: they wrap no review orchestrator, so
  their terminal reports carry no tally table and no `unknown` placeholder.

## Capabilities

`review-brainstorm` (brainstorm-full command + skill), `review-prd` (prd-full command + skill),
`review-loop` (the no-review-no-tally rule).

## Impact

Report text only — four markdown surfaces (`commands/brainstorm-full.md`,
`commands/prd-full.md`, `commands/plan.md`, `commands/apply.md`) and two skills
(`skills/ptp-brainstorm-full/SKILL.md`, `skills/ptp-prd-full/SKILL.md`). No terminal state, gate,
marker write, or next-step recommendation changes. Depends on `0059_02` for the table format and on
`0059_04` for the orchestrators returning the aggregate. Both are planned changes whose source edits
have not landed yet, so the implementing agent resolves the format's landed owner document —
`skills/ptp-review-loop/references/review-tally-table.md` per `0059_02` — and cites it **by path**,
never by capability name and never by restating its rules (task 0.1).

## Scope boundary

The slice brief mapped `/ptp:plan` → `ptp-review-plan-full` and `/ptp:apply` → `ptp-review-full`.
Source inspection contradicts it: `commands/plan.md` and `commands/apply.md` invoke no review
orchestrator. The single-change surfaces that drive those two orchestrators are
`commands/review-plan-full.md` and `commands/review-full.md`, which **are** two of the four
orchestrators slice `0059_04` owns — so they are out of scope here to avoid duplicating a sibling.
`/ptp:plan` and `/ptp:apply` stay in scope carrying the negative rule instead.

## Context

Part of splitting 'display a review-cycle summary table after every relevant ptp process' into
slices 0059_01_review-cycle-tally-capture, 0059_02_review-tally-table-format,
0059_03_review-tally-in-stage-markers, 0059_04_full-review-orchestrator-tally,
0059_05_single-change-process-tally-reports, 0059_06_multi-change-orchestrator-tally-rollup. This
slice depends on 0059_02_review-tally-table-format, 0059_04_full-review-orchestrator-tally.
