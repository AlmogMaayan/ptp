# review-loop Specification Delta

## ADDED Requirements

### Requirement: Dual-reviewer orchestrators aggregate the two phase tallies by one shared rule

The aggregation of the two phases' `reviewTally` returns into one per-change aggregate SHALL be
stated exactly once, in `skills/ptp-review-loop/SKILL.md`'s `## Review-convergence marker` section
beside the `deferMarker` contract. The four dual-reviewer orchestrators — `/ptp:review-full`,
`/ptp:review-plan-full`, `/ptp:review-brainstorm-full`, `/ptp:review-prd-full` — SHALL cite that rule
and the shared tally format by reference and SHALL NOT restate either.

The rule SHALL be: a phase that ran contributes its returned tally **verbatim**, keyed by its
reviewer (`ptp` or `codex`); the orchestrator SHALL NOT re-derive, clamp, or zero any counter, so the
`capped` value of a run comes from the phase that capped. A phase that did **not** run SHALL
contribute no entry and SHALL render as the shared format's skip row. A phase that ran but whose
tally is absent or unparseable SHALL render as that format's `unknown`, never as `0`; neither case
SHALL abort the run or change its terminal state.

#### Scenario: The capping phase supplies the capped column

- **WHEN** a `-full` run terminates `PHASE 2 ITERATION CAP REACHED`
- **THEN** the aggregate's reviewer-phase row carries that phase's own non-zero `capped`, the main
  phase's row carries the `capped` its converged return stated, and no counter is recomputed by the
  orchestrator

#### Scenario: A mode-skipped phase is a skip row, not unknown

- **WHEN** the reviewer is Codex and `codex.mode` skips the reviewer phase, or Phase 1 capped so
  Phase 2 never started
- **THEN** that phase contributes no entry and renders as the shared format's skip row, distinct from
  the `unknown` rendering used for a phase that ran without a readable tally

### Requirement: The aggregate review tally is printed at every dual-reviewer terminal state

Each of the four dual-reviewer orchestrators SHALL print the rendered aggregate in its terminal
report at **every** terminal state it can reach: `BOTH PHASES DONE`,
`PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `PHASE 2 ITERATION CAP REACHED`, and the Phase-1
`ITERATION CAP REACHED`. The table SHALL be placed after the two phase summaries and before the
overall verdict.

For `/ptp:review-full` and `/ptp:review-plan-full`, whose Phase-1 cap **STOPs at the gate** and so
never reaches the combined summary, that STOP path SHALL print the table as well — the same carve-out
those commands already make for the combined marker write.

#### Scenario: The Phase-1-cap STOP still prints the table

- **WHEN** `/ptp:review-full` terminates because Phase 1 reached `ITERATION CAP REACHED` and STOPs at
  the gate without reaching the combined summary
- **THEN** the report still carries the rendered aggregate, with the main phase's capped counts and a
  skip row for the reviewer phase that never started

#### Scenario: A green run prints the table before its verdict

- **WHEN** a `-full` run terminates `BOTH PHASES DONE`
- **THEN** the report renders the phase summaries, then the aggregate table, then the overall verdict
  and next-command recommendation

### Requirement: The combined marker write carries the aggregate review tally

Each dual-reviewer orchestrator SHALL carry the same aggregate into `reviewTally` on its **single**
combined `stages/<kind>.json` write. This SHALL add no second write, no additional file, and no
change to the atomic write-temp-then-rename protocol. A marker-write failure SHALL remain reported
and SHALL NOT change the terminal state, and the table SHALL be printed whether or not the write
succeeded.

The `unknown` rendering is a **print-side** fallback only. Where a phase that ran has no readable
tally, the written record SHALL follow the `stage-records` capability's own unproducible-tally rule
rather than persisting an `unknown`, while the table still prints `unknown` for that phase; this
requirement adds no second rule for the write side.

#### Scenario: An unreadable phase tally prints unknown but is not persisted as unknown

- **WHEN** a phase ran but its returned tally is absent or unparseable
- **THEN** the printed table carries `unknown` for that phase, the combined marker write applies the
  `stage-records` unproducible-tally rule instead of writing `unknown`, and the terminal state is
  unchanged

#### Scenario: One write carries both the outcome and the tally

- **WHEN** a `-full` run resolves and performs its one combined marker write
- **THEN** that single record carries the run's `terminalState`, `reviewers`, `iterations`,
  `minSeverity` and the aggregate `reviewTally`, written through the unchanged atomic protocol

#### Scenario: A failed marker write does not suppress the table

- **WHEN** the combined marker write fails
- **THEN** the failure is reported, the terminal state is unchanged, and the aggregate table is still
  printed

### Requirement: The inlining review agent carries the aggregate as structured data

The inlining review agent (`agents/ptp-review.md`) SHALL aggregate the two phases it inlines by the
same shared rule, SHALL carry the aggregate into its single `stages/code.json` write, and SHALL carry
it as an additive `reviewTally` field in its returned JSON. It reaches the combined state by
construction rather than by `deferMarker`. It SHALL NOT render a table, because its final message is
consumed as JSON with no prose. Its two no-marker cases — a `FIX_TARGET_ESCALATION` return and the aborting
`codex.mode = required` with no `codex` on PATH — SHALL remain marker-free and tally-free, since no
phase resolved.

#### Scenario: The agent returns the aggregate without prose

- **WHEN** the agent terminates at `BOTH_PHASES_DONE`, `PHASE1_CAP`, or `PHASE2_CAP`
- **THEN** its returned JSON carries the additive `reviewTally` aggregate and no prose, and the same
  aggregate is present in the `stages/code.json` it wrote

#### Scenario: An escalation return carries no tally

- **WHEN** the agent returns `FIX_TARGET_ESCALATION` before any edit
- **THEN** it writes no marker and reports no aggregate, because no phase resolved
