# Define the shared review-cycle tally table format

## Why

Sibling slice `0059_01_review-cycle-tally-capture` makes a `reviewTally` available at every review
loop's terminal outcome, but nothing says how it is rendered, so each of the six planned printers
would invent its own columns and its own answer for a reviewer that never ran. One format, owned in
one place, is the only way the six agree.

## What Changes

- **New reference `skills/ptp-review-loop/references/review-tally-table.md`** — the single normative
  owner of the format: a caption naming the change id and the run's own terminal-state literal
  verbatim; a fixed eight-column table `Reviewer | Cycles | Found | Accepted | Rejected |
  Below threshold | Fixed | Capped` with the reviewer column left-aligned and all seven count columns
  right-aligned (0059_01's eighth field `droppedManual` gets no column, and the reference says so, so the
  resulting `Found` gap is never read as a lost finding); one row per reviewer **in the run's configured
  reviewer set**; a mandatory totals row
  whose label degrades to `Total (partial)` when any row is a skip row or carries an `unknown` count
  cell; a **skip row** for a
  configured reviewer that never ran (`<reviewer> — skipped (<reason>)` with `—` in all seven count
  cells, never omitted); the literal `unknown` in any count cell whose value is absent (never `0`); and
  the empty case — no configured reviewer at all — rendered as the caption plus the literal `None`,
  reusing the loop's existing `None`-when-empty convention.
- **`skills/ptp-review-loop/SKILL.md`** registers the new file in its `## Section index` and prints the
  table as the first item of both terminal reports (`DONE`, `ITERATION CAP REACHED`), renumbering the
  existing items. The print is scoped to `deferMarker = false`; under `deferMarker = true` the loop
  returns the tally and the `-full` printer owns the render (slice `0059_04`).
- **The five standalone `-loop` commands** (`/ptp:review-loop`, `/ptp:review-plan-loop`,
  `/ptp:codex-review-loop`, `/ptp:codex-review-plan-loop`, `/ptp:codex-review-prd-loop`) become the
  first consumers **with no file edits**: all five are ordinary thin front doors delegating to the
  shared loop printer, and the `prompt-compaction` shape check pins their bodies to
  `## Arguments` / `## Owner` / `## Report`.
- **New capability `review-tally-format`** carries the format and its consumer rule; `review-loop` is
  not amended, so this slice cannot collide with `0059_01`'s own deltas.

## Context

Part of splitting "display a review-cycle summary table after every relevant ptp process" into slices
0059_01_review-cycle-tally-capture, 0059_02_review-tally-table-format,
0059_03_review-tally-in-stage-markers, 0059_04_full-review-orchestrator-tally,
0059_05_single-change-process-tally-reports, 0059_06_multi-change-orchestrator-tally-rollup. This
slice depends on 0059_01_review-cycle-tally-capture.
