# codex-mode — spec delta (0029_01)

Renames `/ptp:full-run` → `/ptp:full-apply`, the `ptp-full-run` workflow/skill → `ptp-full-apply`,
and the phase-naming "run phase" prose → "apply phase" in this capability's references. No behavior
change; the codex.mode decision and gate semantics are unchanged.

## MODIFIED Requirements

### Requirement: Dual-reviewer Codex-phase decision honors codex.mode

The dual-reviewer orchestrators SHALL decide whether to run their Codex phase based on the resolved `codex.mode`. This applies to `/ptp:review-full`, `/ptp:review-plan-full`, `/ptp:full`, and
`/ptp:full-apply`.
In `required` mode the Codex phase MUST run, and if `codex --version` fails the command SHALL STOP
with an install-or-change-mode message. In `auto` mode the Codex phase SHALL run when `codex` is on
PATH and SHALL otherwise be skipped in favor of a Superpowers-only run. In `off` mode the Codex
phase SHALL be skipped without probing PATH. The Superpowers (non-Codex) review phase SHALL always
run regardless of mode.

#### Scenario: auto with Codex available runs the Codex phase

- **WHEN** the resolved mode is `auto` and `codex` is on PATH
- **THEN** the orchestrator runs both the Superpowers phase and the Codex phase, exactly as before
  this change

#### Scenario: auto with Codex missing degrades to Superpowers-only

- **WHEN** the resolved mode is `auto` and `codex` is not on PATH
- **THEN** the orchestrator runs the Superpowers phase only, does not stop, and the run is treated
  as a successful single-reviewer run

#### Scenario: off skips the Codex phase without probing PATH

- **WHEN** the resolved mode is `off`
- **THEN** the orchestrator runs the Superpowers phase only and does not invoke or probe for `codex`

#### Scenario: required with Codex missing stops the command

- **WHEN** the resolved mode is `required` and `codex` is not on PATH
- **THEN** the orchestrator STOPs with a message to install Codex or change the mode, and performs
  no review work that depends on the mode decision being relaxed

### Requirement: Convergence gates accept a mode-skipped Codex phase as success

`/ptp:review-full` and `/ptp:review-plan-full` SHALL expose, in their human-facing summary, a
terminal label representing "Superpowers phase converged; Codex phase skipped by mode" that is
distinct from the both-phases label. `/ptp:full`'s plan-convergence gate and `ptp-full-apply`'s
review-convergence gate SHALL treat a review whose Codex phase was skipped by mode as success —
equivalent to both phases converging — and SHALL NOT treat a legitimately mode-skipped Codex phase
as a non-convergence halt. How the gate-success outcome is represented to the `ptp-full-apply`
workflow (e.g. the `ptp-review` agent returning `BOTH_PHASES_DONE`, or widening the accepted set) is
an implementation choice; the required observable behavior is that a mode-skip never halts the run.

#### Scenario: full-apply does not halt on a mode-skipped review

- **WHEN** a story's `review-full` converges on the Superpowers phase and skips the Codex phase
  because `codex.mode` resolved to `off` (or `auto` with `codex` absent)
- **THEN** `ptp-full-apply` treats that story's review as converged and continues to the next story
  rather than setting `halted`

#### Scenario: full's plan-convergence gate accepts a mode-skipped plan review

- **WHEN** a slice's `review-plan-full` converges on the Superpowers phase and skips the Codex phase
  by mode
- **THEN** `/ptp:full` treats the slice as plan-converged and proceeds, rather than stopping before
  the apply phase
