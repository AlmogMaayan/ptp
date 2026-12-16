# Design — 0059_04_full-review-orchestrator-tally

## 1. One owner for the aggregation rule

The rule lives in `skills/ptp-review-loop/SKILL.md`'s `## Review-convergence marker` section, as a
subsection beside the `deferMarker` contract. That section already states what a deferring phase
returns and what the orchestrator does with the two returns (the last-phase rules for
`terminalState` / `iterations` / `minSeverity`), and all four orchestrators already cite it by
reference for the combined write. Aggregation is the same kind of fact about the same two returns,
so it gets the same treatment: stated once, cited four times.

It is deliberately **not** placed in the formatter capability (`0059_02`), whose owner document is
`skills/ptp-review-loop/references/review-tally-table.md` — the path each orchestrator cites for "the
shared tally format". That capability owns *rendering* — row order, the skip row, the `unknown`
rendering. Merging two phase returns, and
deciding which phase's numbers land in which row, are orchestration facts. The boundary is: this
slice decides **what the rows contain**; `0059_02` decides **how they look**.

## 2. How a capped phase maps to its printed row

Each phase that ran contributes its returned tally **verbatim**. The orchestrator performs no
arithmetic on a phase entry beyond the formatter's totals row, and in particular never re-derives,
clamps, or zeroes `capped`. This is what makes "the capped column is populated from the phase that
capped" fall out rather than needing a rule of its own:

| Terminal state | Phase 1 row | Phase 2 row |
|---|---|---|
| `BOTH PHASES DONE` | its tally, `capped = 0` | its tally, `capped = 0` |
| `PHASE 1 DONE — CODEX SKIPPED (mode=…)` | its tally, `capped = 0` | skip row (phase never ran) |
| `ITERATION CAP REACHED` (Phase-1 cap) | its tally, `capped > 0` | skip row (phase never started) |
| `PHASE 2 ITERATION CAP REACHED` | its tally, `capped = 0` | its tally, `capped > 0` |

`capped = 0` at a converged phase is a fact the phase itself asserts (`0059_01`: step (f) exits only
on zero confirmed in-scope findings), not something the orchestrator supplies.

**Skip row ≠ `unknown`.** A phase that did not run contributes **no entry**, and the formatter's skip
row says so. A phase that ran but whose tally is absent or unparseable renders `unknown`. Collapsing
the two would report a mode-skip as a data loss, or a data loss as a deliberate skip. Neither ever
aborts the run or changes the terminal state — the same tolerant posture the marker read takes.

## 3. Where the table is printed

The table is one numbered item in each report, placed **after** the two phase summaries and
**before** the overall verdict, so the verdict and the next-command recommendation stay adjacent and
last. The four terminal states are the `codex-mode` vocabulary the orchestrators already print
against; none is exempt.

The two commands (`review-full`, `review-plan-full`) reach their Phase-1 cap through a **STOP at the
gate**, which short-circuits the combined summary. That path prints the table too, stated where the
STOP is stated — the identical carve-out `commands/review-full.md:61` already makes for the marker
write. Placement is therefore expressed twice per command (summary item, gate STOP) and once per
skill, whose report shape covers all four states uniformly.

## 4. The inlining agent carries structure, not a table

`agents/ptp-review.md` inlines both phases instead of invoking the loop, so it reaches the combined
state by construction and aggregates by the same rule. Its final message is consumed as JSON with no
prose, so it renders no table; it carries the aggregate as an additive `reviewTally` return field
alongside the existing optional fields, and into the same single `stages/code.json` write. Its two
no-marker cases (`FIX_TARGET_ESCALATION`, the aborting `required` + missing-`codex` precondition) are
unchanged: no phase resolved, so there is nothing to aggregate.

## 5. Marker coupling

The aggregate rides the **existing** single combined write — no second write, no new file, no change
to the atomic write-temp-then-rename protocol, and no marker schema version bump (`reviewTally` is
additive per `0059_03`; no reader keys on it). A marker-write failure stays reported and never
changes the terminal state, and the table is printed regardless of whether the write succeeded,
because the table is a report of what happened, not a read-back of the marker.
