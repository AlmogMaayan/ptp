# Brainstorm — 0057_04_compact-readers-and-review-rubrics

## Problem

The artifact-review rubric rewards prose completeness. `commands/review-plan.md` requires nine
`proposal.md` sections, ≥2 alternatives, `TLDR.md` sanity, `effort.md` justification lines, and
"happy-path edges plus unhappy paths" risk coverage. `commands/codex-review-plan.md` inlines the
same demands into the closed-book Codex prompt. `skills/ptp-review-brainstorm` demands ≥2 options
with four tradeoff axes. `skills/ptp-review-loop` step (b) summarises all of it. Compact artifacts
produced by 0057_03 would therefore fail review as "thin", and the review loop would add prose back
until they pass.

## Options considered

**Option A — soften wording only.** Add "be concise" and stop calling thin artifacts defects, but
keep the section/alternative checklists. Rejected: reviewers still enumerate required sections, so
the pressure survives; the analysis explicitly predicts word limits alone regenerate the prose.

**Option B — replace the rubric with an exhaustive block-only list (recommended).** State the eight
conditions that may block, and an explicit "must not require" list that names the six retired
pressures. Run the deterministic compactness lint before the model pass and fold its output into one
structured findings pass. Keep every loop semantic — iteration cap, severity floor, phase gate,
terminal states, stage records, fingerprints, rejection carry-over, confirmation-before-fix —
untouched. Chosen: it removes the pressure at its source while leaving the machinery that the
`review-loop`/`review-severity` capabilities specify byte-for-byte intact.

**Option C — move the whole rubric into a script.** Deterministic and cheapest at runtime, but
semantic sufficiency (a missing invariant, two artifacts disagreeing) is not mechanically decidable.
Rejected for this slice; the analysis places script extraction in the later C epics.

## Decision

Option B. The rubric becomes a closed block-list plus a closed must-not-require list, applied
identically by `commands/review-plan*.md`, `commands/codex-review-plan*.md`,
`skills/ptp-review-brainstorm`, and the inline rubric in `skills/ptp-review-loop`. Severity labels,
verdict thresholds, and every loop semantic are preserved so `review-severity`, `manual-task-rubric`,
and the rest of `review-loop` stay satisfied.

## Assumptions (autonomous)

- 0057_02 owns the compact artifact contract/schema and the compactness linter; this slice references
  the linter and defines only *when* it runs relative to the model pass.
- 0057_03 makes the writers emit no `TLDR.md`, a one-line `effort.md`, and a conditional `design.md`;
  readers here must accept that shape *and* the legacy shape.
- The four-label severity vocabulary and the PASS/WARN/FAIL thresholds are load-bearing for
  `review-severity` and are not touched.
- `manual-task-rubric` anchors its banned-manual-task check to "rubric item 5" of the numbered
  rubric being replaced, so that capability needs a retargeting delta.
