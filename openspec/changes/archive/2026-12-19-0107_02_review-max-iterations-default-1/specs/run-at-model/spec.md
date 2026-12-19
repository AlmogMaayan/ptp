## MODIFIED Requirements

### Requirement: The review family runs at opus.high via run-at-model

The twelve review-family commands SHALL run their work in a sub-context at the `opus.high` target via
the `ptp-run-at-model` skill, replacing in-session execution at whatever model/effort the session
happens to be set to. The target SHALL be supplied by the caller as the literal `opus.high` (not read
from `effort.md`). Only the **execution model** changes: each command's existing behavior, outputs,
classification vocabulary, and (for the loop and orchestrator commands) loop/convergence semantics —
the iteration cap resolved from `review.maxIterations` (owned by the `review-loop` capability), rejection carry-over, and the manual-check/test-only finding filter — SHALL be
preserved unchanged.

**Fix-work carve-out.** The `opus.high` literal above governs each command's **review** work. It SHALL NOT
govern the **fix** work, which runs at the separately evaluated fix target defined by the `review-loop`
capability's fix-target requirements: a `{model}.{effort}` evaluated per fix pass from the frozen CONFIRMED
in-scope finding set, falling back to `opus.high` with the defaulting noted. Concretely, `/ptp:review-fix`'s
single standalone confirm-and-fix `ptp-run-at-model` run SHALL take that evaluated fix target in place of the
literal `opus.high`; every other command in the twelve SHALL keep `opus.high` for the run it wraps, and each
write-capable one's inline fix pass SHALL be re-targeted **within** that run rather than by a second one. The
five read-only commands — `/ptp:review`, `/ptp:review-plan`, `/ptp:codex-review`, `/ptp:codex-review-plan`,
and `/ptp:codex-review-uncommitted` — are unaffected by the carve-out because they never fix. The evaluation
rule, the
dispatch-mode contract, the fallback, and the reporting obligation live in the `review-loop` capability and
are NOT restated here.

The clause "This change SHALL NOT modify the `ptp-review-loop` skill or the iteration cap" is a statement
about the change that introduced this requirement, not a standing prohibition: it SHALL be read as scoped to
that change, and SHALL NOT be read as forbidding a later change from modifying `ptp-review-loop` or the iteration cap.

The twelve commands are partitioned for branch-guard handling exactly as `ptp-branch-guard` defines:

- **Write-capable** (apply inline fixes): `/ptp:review-loop`, `/ptp:review-plan-loop`,
  `/ptp:codex-review-loop`, `/ptp:codex-review-plan-loop`, `/ptp:review-full`,
  `/ptp:review-plan-full`, `/ptp:review-fix` — these SHALL run the outer `ptp-branch-guard` preamble
  in the outer session **before** `ptp-run-at-model` spawns the subagent.
- **Read-only** (never write): `/ptp:review`, `/ptp:review-plan`, `/ptp:codex-review`,
  `/ptp:codex-review-plan`, `/ptp:codex-review-uncommitted` — these SHALL NOT run the branch guard
  (per `ptp-branch-guard`'s read-only exclusion) but SHALL still wrap their review work at
  `opus.high`. Their read-only "review never fixes" rule SHALL be preserved.

#### Scenario: Write-capable command runs the outer branch guard then spawns at opus.high

- **WHEN** `/ptp:review-loop` runs on a feature branch
- **THEN** the outer session runs the `ptp-branch-guard` preamble (a no-op on a feature branch) and
  its cheap abort-preconditions first, and only then `ptp-run-at-model` spawns one foreground
  `opus.high` subagent that drives the `ptp-review-loop` work, and the subagent's terminal state
  (DONE or ITERATION CAP REACHED) is relayed to the user

#### Scenario: Read-only command wraps at opus.high with no branch guard

- **WHEN** `/ptp:review` runs
- **THEN** the outer session does NOT run the branch guard, runs only its cheap abort-preconditions
  (change-folder existence; empty-argument review-all-active default preserved), and then
  `ptp-run-at-model` spawns one foreground `opus.high` subagent that performs the read-only code
  review and classification, fixing nothing

#### Scenario: review-fix's confirm-and-fix run takes the evaluated fix target

- **WHEN** `/ptp:review-fix` has run its outer branch guard and frozen the latest review's findings
- **THEN** the single confirm-and-fix `ptp-run-at-model` run it dispatches uses the fix target evaluated over
  that frozen finding set rather than the literal `opus.high`, falling back to `opus.high` with the
  defaulting noted when the evaluation fails — while every other command in the twelve still wraps its review
  work at `opus.high`
