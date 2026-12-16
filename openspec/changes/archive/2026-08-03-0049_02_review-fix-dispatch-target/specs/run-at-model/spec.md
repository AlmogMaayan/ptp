# run-at-model — delta for `0049_02_review-fix-dispatch-target`

One MODIFIED requirement and one ADDED requirement.

The MODIFIED requirement is the reason this capability is touched at all: *The review family runs at
opus.high via run-at-model* currently pins the twelve review-family commands to the **literal `opus.high`**,
"supplied by the caller as the literal `opus.high` (not read from `effort.md`)" — a sentence that, read as
written, forbids `/ptp:review-fix` from dispatching its confirm-and-fix run at an evaluated fix target. This
delta carves the **fix work** out of that literal while leaving the **review pass** on it, and narrows the
no-`ptp-review-loop`-modification clause to what it was actually asserting: that *that* change did not touch
the loop.

The body is reproduced **verbatim** except for the carve-out paragraph and the narrowed clause, both marked
in place. **No scenario is removed and no obligation is narrowed** — the two existing scenarios are preserved
verbatim and one is added. The twelve-command partition, the branch-guard handling, the read-only exclusion,
and the preserved-behavior list are unchanged.

The ADDED requirement records the Nesting-caveat resolution in the skill that owns the caveat, pointing at
`ptp-review-loop` for the contract rather than restating it.

## MODIFIED Requirements

### Requirement: The review family runs at opus.high via run-at-model

The twelve review-family commands SHALL run their work in a sub-context at the `opus.high` target via
the `ptp-run-at-model` skill, replacing in-session execution at whatever model/effort the session
happens to be set to. The target SHALL be supplied by the caller as the literal `opus.high` (not read
from `effort.md`). Only the **execution model** changes: each command's existing behavior, outputs,
classification vocabulary, and (for the loop and orchestrator commands) loop/convergence semantics —
iteration cap of 5, rejection carry-over, and the manual-check/test-only finding filter — SHALL be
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
that change, and SHALL NOT be read as forbidding a later change from modifying `ptp-review-loop`. The
iteration cap itself remains unmodified.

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

## ADDED Requirements

### Requirement: The Nesting caveat names review fix dispatch as its worked instance

The `ptp-run-at-model` skill's **Nesting caveat** section SHALL name the review family's re-targeted fix pass
as a worked instance of the caveat, alongside the deploy trio it already names, and SHALL state the rule that
resolves it: **evaluation happens where the frozen finding set lives; dispatch happens only where an
Agent-nesting level is unspent**, and those need not be the same party. The section SHALL record that the
resolution takes both escapes the caveat already offers — performing the inner work inline when the budget is
spent, and keeping the dispatch in the outer session when it is not — and that the choice between them is
made by an explicit caller-supplied input whose default is the inline (non-spawning) direction, so a caller
that omits it can never cause a throwing second spawn.

The section SHALL **reference** the `review-loop` capability for the input's name, domain, evaluation rule,
fallback, and reporting obligation, and SHALL NOT restate them. It SHALL NOT introduce a second nesting level
and SHALL NOT relax the one-level Agent-nesting rule; the resolution places the dispatch, it does not exceed
the budget.

#### Scenario: The caveat section states who evaluates and who dispatches

- **WHEN** a reader consults `ptp-run-at-model`'s Nesting caveat section
- **THEN** it names the review family's re-targeted fix pass as a worked instance and states that evaluation
  happens where the frozen finding set lives while dispatch happens only where an Agent-nesting level is
  unspent, with the two parties allowed to differ

#### Scenario: The caveat section records the fail-safe default without restating the contract

- **WHEN** that section describes how the choice between inline and dispatched fixing is made
- **THEN** it records that the choice is an explicit caller-supplied input defaulting to the inline,
  non-spawning direction, and it references the `review-loop` capability for that input's name, domain,
  evaluation rule, fallback, and reporting obligation instead of restating them

#### Scenario: The one-level nesting rule is not relaxed

- **WHEN** this resolution is applied
- **THEN** the one-level Agent-nesting rule remains in force unchanged, no command reaches a second nesting
  level, and the resolution is achieved by placing the dispatch rather than by exceeding the budget
