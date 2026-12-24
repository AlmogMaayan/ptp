## MODIFIED Requirements

### Requirement: ptp-brainstorm-full skill

The system SHALL provide a shared `ptp-brainstorm-full` skill that owns the two-phase brainstorm →
review orchestration contract as the single source of truth the `/ptp:brainstorm-full` command
delegates to. The skill receives the allocated change id, the resolved `codex.mode` and targets,
and the already-run branch guard from the command's outer session — it SHALL NOT re-allocate the id
or re-run the branch guard. The skill SHALL: (1) in Phase A, call `ptp-run-at-model` at `target`
to run the brainstorm-production subagent (steps 2–7 of `/ptp:brainstorm`; step 8's STOP and
`/ptp:plan` recommendation are suppressed — the orchestrator continues);
(2) apply the brainstorm-gate (missing `brainstorm.md` → STOP); (3) in Phase B, call
`ptp-run-at-model` at `review-target` to run the `ptp-review-brainstorm-full` skill with the
pre-resolved `codex.mode`. The skill SHALL relay the combined terminal state exactly as
`ptp-review-brainstorm-full` emits it, with correct next-step recommendations. The skill SHALL also
relay the per-change review tally `ptp-review-brainstorm-full` returned, rendering it in its terminal
report in the shared review-tally table format between the Phase B summary and the
next-step recommendation, at **every** terminal state including a non-converged one. The skill SHALL
render the tally as `unknown` when the wrapped step returned none — notably on the brainstorm-gate
STOP, where Phase B never ran — and SHALL NOT substitute zero counts, recompute the tally from
`stages/` records, or re-derive it from the phase summaries. The skill SHALL NOT
archive the change, SHALL NOT auto-commit, and SHALL NOT allow Phase B to start if the
brainstorm-gate fails.

#### Scenario: Phase A runs brainstorm production steps and writes brainstorm.md

- **WHEN** the skill runs Phase A for a given request
- **THEN** it calls `ptp-run-at-model` with its `target` input and the brainstorm subagent performs
  the brainstorm-production work (steps 2–7 of `/ptp:brainstorm`) and writes
  `openspec/changes/<id>/brainstorm.md`; step 8's STOP and `/ptp:plan` recommendation are suppressed
  so the outer session can continue to the brainstorm-gate and Phase B

#### Scenario: Brainstorm-gate blocks Phase B on a missing brainstorm

- **WHEN** Phase A completes but `openspec/changes/<id>/brainstorm.md` does not exist
- **THEN** the skill STOPs at the brainstorm-gate and does NOT invoke `ptp-run-at-model` for Phase B

#### Scenario: Phase B runs review-brainstorm-full at opus.high with pre-resolved codex.mode

- **WHEN** Phase A succeeds, the brainstorm-gate passes, and `review-target` is the built-in `opus.high`
- **THEN** the skill calls `ptp-run-at-model` at `opus.high` to run the `ptp-review-brainstorm-full`
  skill, passing the pre-resolved `codex.mode` so the review subagent does not re-resolve it

#### Scenario: Terminal states are relayed accurately

- **WHEN** Phase B terminates in any of its four states
- **THEN** the skill relays the exact terminal state (`BOTH PHASES DONE`, `PHASE 1 DONE — CODEX
  SKIPPED (mode=…)`, `ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`) without collapsing
  or misreporting it

#### Scenario: Tally is printed at a non-converged terminal state

- **WHEN** Phase B terminates `ITERATION CAP REACHED` or `PHASE 2 ITERATION CAP REACHED` and
  returned a tally
- **THEN** the skill still prints the relayed tally table, positioned before the next-step
  recommendation, rather than omitting it because the run did not converge

#### Scenario: Gate STOP renders the tally as unknown

- **WHEN** the brainstorm-gate STOPs so Phase B never ran and no tally was returned
- **THEN** the skill's terminal report renders the tally as `unknown` and does not print zero counts
