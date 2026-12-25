## MODIFIED Requirements

### Requirement: Dual-reviewer orchestrators aggregate the two phase tallies by one shared rule

The rule that combines the two phases' `reviewTally` returns into one per-change aggregate SHALL be
stated exactly once, in `skills/ptp-review-loop/SKILL.md`'s `## Review-convergence marker` section
beside the `deferMarker` contract. The three dual-reviewer orchestrators — `/ptp:review-full`,
`/ptp:review-plan-full`, `/ptp:review-brainstorm-full` — SHALL cite that rule
and the shared tally format by reference and SHALL NOT restate either.

The aggregate SHALL come from the `tally` job of `scripts/ptp-stage-record.js`.  A phase that ran SHALL be passed with its returned tally **verbatim**; the orchestrator SHALL NOT re-derive, clamp, or zero any counter.  A phase that did **not** run SHALL be passed as skipped and render as the shared format's skip row.  A phase that ran but whose
tally is absent or unparseable SHALL be passed as unknown and render as that format's `unknown`, never `0`; neither case
SHALL abort the run or change its terminal state.

#### Scenario: The capping phase supplies the capped column

- **WHEN** a `-full` run terminates `PHASE 2 ITERATION CAP REACHED`
- **THEN** the aggregate's reviewer-phase row carries that phase's own non-zero `capped`, the main
  phase's row carries the `capped` its converged return stated, and no counter is recomputed by the
  orchestrator

#### Scenario: A mode-skipped phase is a skip row, not unknown

- **WHEN** the reviewer is Codex and `codex.mode` skips the reviewer phase, or Phase 1 capped so
  Phase 2 never started
- **THEN** that phase adds no key to the aggregate and renders as the shared format's skip row, distinct from
  the `unknown` rendering used for a phase that ran without a readable tally
