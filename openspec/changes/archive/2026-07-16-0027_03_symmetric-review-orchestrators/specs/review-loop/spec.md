# review-loop — spec delta (0027_03)

## ADDED Requirements

### Requirement: Dual-reviewer orchestrators order phases as main-then-reviewer

The dual-reviewer orchestrators SHALL order their two review phases as **Phase 1 = the main
agent's review loop** (always runs) followed by **Phase 2 = the reviewer agent's review loop**
(gated per the `ptp-codex-mode` symmetric gate), where the main and reviewer agents are those
resolved from `roles.main`. This applies to the four `*-full` review orchestrators
(`/ptp:review-full`, `/ptp:review-plan-full`, `/ptp:review-brainstorm-full`,
`/ptp:review-prd-full`), their skills, the shared loop protocol (`ptp-review-loop`), the `-full`
family orchestrators (`/ptp:full`, `/ptp:full-run`, `/ptp:brainstorm-full`, `/ptp:prd-full`), and
the `ptp-full-run` workflow. Phase 2 SHALL start only if Phase 1 converges.

#### Scenario: Default roles run Superpowers-then-Codex, byte-identical

- **WHEN** `roles.main` resolves to `claude`
- **THEN** Phase 1 is the Superpowers (Claude) review loop and Phase 2 is the gated Codex review
  loop, and every terminal state, skip line, and convergence decision is byte-identical to before
  this change

#### Scenario: Reversed roles run Codex-then-Claude

- **WHEN** `roles.main` resolves to `codex`
- **THEN** Phase 1 is the Codex main review loop and Phase 2 is the Claude reviewer loop, which
  always runs (a Claude reviewer is never gated)

### Requirement: Terminal-state and skip labels name the actual reviewer

Terminal-state and skip labels that **identify the reviewing agent** SHALL name the actual reviewer
rather than hardcoding the word "Codex"; reviewer-neutral terminal labels (`BOTH PHASES DONE`,
`PHASE 2 ITERATION CAP REACHED`) name no agent and SHALL remain unchanged. When the reviewer is
Codex, the printed strings (`PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `Codex phase skipped (mode=…)`,
`BOTH PHASES DONE`, `PHASE 2 ITERATION CAP REACHED`) SHALL remain byte-identical to today. Because a
Claude reviewer always runs, no Claude-specific skip terminal state SHALL be introduced.

#### Scenario: Codex reviewer skip label is unchanged

- **WHEN** the reviewer is Codex and `codex.mode` skips the Codex phase
- **THEN** the orchestrator prints `PHASE 1 DONE — CODEX SKIPPED (mode=…)` and the
  `Codex phase skipped (mode=…)` summary line, exactly as before this change

#### Scenario: Reversed direction runs both phases with no skip state

- **WHEN** the reviewer is Claude
- **THEN** both phases run (the Claude reviewer is never skipped), and no Claude-skip terminal
  state is printed

### Requirement: Convergence gates preserve mode-skip-as-success symmetrically

The machine `terminalState` contract consumed by `workflows/ptp-full-run.js` SHALL be unchanged:
the enum values (`BOTH_PHASES_DONE`, `PHASE1_CAP`, `PHASE2_CAP`) and the gate check keying on
`BOTH_PHASES_DONE` SHALL remain as today. A reviewer phase skipped by its gate (only possible for a
Codex reviewer) SHALL still yield the `BOTH_PHASES_DONE` gate-success value, so the `/ptp:full`
plan-convergence gate and `ptp-full-run`'s review-convergence gate treat a mode-skipped review as
converged, regardless of which agent is the reviewer.

#### Scenario: Machine gate value is stable

- **WHEN** any `*-full` review terminates successfully — whether both phases ran or the Codex
  reviewer phase was mode-skipped
- **THEN** the workflow receives `terminalState = BOTH_PHASES_DONE` and the convergence gate
  passes, with no change to the enum values from before this change
