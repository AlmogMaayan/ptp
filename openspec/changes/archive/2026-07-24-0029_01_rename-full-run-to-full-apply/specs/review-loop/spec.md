# review-loop — spec delta (0029_01)

Renames `/ptp:full-run` → `/ptp:full-apply`, the `ptp-full-run` workflow → `ptp-full-apply`, and
`workflows/ptp-full-run.js` → `workflows/ptp-full-apply.js` in this capability's references. No
behavior change; the phase-ordering and machine `terminalState` contract are unchanged.

## MODIFIED Requirements

### Requirement: Dual-reviewer orchestrators order phases as main-then-reviewer

The dual-reviewer orchestrators SHALL order their two review phases as **Phase 1 = the main
agent's review loop** (always runs) followed by **Phase 2 = the reviewer agent's review loop**
(gated per the `ptp-codex-mode` symmetric gate), where the main and reviewer agents are those
resolved from `roles.main`. This applies to the four `*-full` review orchestrators
(`/ptp:review-full`, `/ptp:review-plan-full`, `/ptp:review-brainstorm-full`,
`/ptp:review-prd-full`), their skills, the shared loop protocol (`ptp-review-loop`), the `-full`
family orchestrators (`/ptp:full`, `/ptp:full-apply`, `/ptp:brainstorm-full`, `/ptp:prd-full`), and
the `ptp-full-apply` workflow. Phase 2 SHALL start only if Phase 1 converges.

#### Scenario: Default roles run Superpowers-then-Codex, byte-identical

- **WHEN** `roles.main` resolves to `claude`
- **THEN** Phase 1 is the Superpowers (Claude) review loop and Phase 2 is the gated Codex review
  loop, and every terminal state, skip line, and convergence decision is byte-identical to before
  this change

#### Scenario: Reversed roles run Codex-then-Claude

- **WHEN** `roles.main` resolves to `codex`
- **THEN** Phase 1 is the Codex main review loop and Phase 2 is the Claude reviewer loop, which
  always runs (a Claude reviewer is never gated)

### Requirement: Convergence gates preserve mode-skip-as-success symmetrically

The machine `terminalState` contract consumed by `workflows/ptp-full-apply.js` SHALL be unchanged:
the enum values (`BOTH_PHASES_DONE`, `PHASE1_CAP`, `PHASE2_CAP`) and the gate check keying on
`BOTH_PHASES_DONE` SHALL remain as today. A reviewer phase skipped by its gate (only possible for a
Codex reviewer) SHALL still yield the `BOTH_PHASES_DONE` gate-success value, so the `/ptp:full`
plan-convergence gate and `ptp-full-apply`'s review-convergence gate treat a mode-skipped review as
converged, regardless of which agent is the reviewer.

#### Scenario: Machine gate value is stable

- **WHEN** any `*-full` review terminates successfully — whether both phases ran or the Codex
  reviewer phase was mode-skipped
- **THEN** the workflow receives `terminalState = BOTH_PHASES_DONE` and the convergence gate
  passes, with no change to the enum values from before this change
