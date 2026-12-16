# run-at-model Specification (delta)

## ADDED Requirements

### Requirement: The review family runs at opus.high via run-at-model

The twelve review-family commands SHALL run their work in a sub-context at the `opus.high` target via
the `ptp-run-at-model` skill, replacing in-session execution at whatever model/effort the session
happens to be set to. The target SHALL be supplied by the caller as the literal `opus.high` (not read
from `effort.md`). Only the **execution model** changes: each command's existing behavior, outputs,
classification vocabulary, and (for the loop and orchestrator commands) loop/convergence semantics —
iteration cap of 5, rejection carry-over, and the manual-check/test-only finding filter — SHALL be
preserved unchanged. This change SHALL NOT modify the `ptp-review-loop` skill or the iteration cap.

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

### Requirement: The dual-reviewer orchestrators wrap whole in one opus.high subagent

`/ptp:review-full` and `/ptp:review-plan-full` SHALL resolve `codex.mode` per the `ptp-codex-mode`
contract — including the `required`+codex-missing STOP — in the **outer session before any spawn**
(see the outer-precondition requirement below), and SHALL then run their entire two-phase
orchestration — the Superpowers `ptp-review-loop` phase, the Phase-1-must-converge gate, the
mode-permitting Codex `ptp-review-loop` phase (driven by the already-resolved mode), and the combined
summary — inside a **single** `opus.high` subagent. The orchestration SHALL NOT be split across
multiple subagents and SHALL NOT add a nesting guard, because every inner step is inline skill work
or an external `codex exec` Bash subprocess (neither uses the Agent tool nor launches a Workflow).
The `codex.mode` decision contract, including its mode-skip success terminal state, SHALL be
referenced from `ptp-codex-mode` and SHALL NOT be restated or duplicated here.

#### Scenario: review-full runs both inline phases inside one subagent

- **WHEN** `/ptp:review-full` runs with `codex.mode` resolving to a value that permits the Codex phase
- **THEN** one foreground `opus.high` subagent runs the Superpowers loop to convergence, then the
  Codex loop, then emits the combined summary, all within that single subagent — without spawning a
  second subagent and without a nesting guard

### Requirement: Outer abort-preconditions never spawn a subagent for the review family

For the review family, the cheap, abort-guaranteeing preconditions SHALL be evaluated in the outer
session **before** `ptp-run-at-model` spawns anything, so a guaranteed abort never spawns a pointless
subagent. These outer preconditions SHALL include: the `codex --version` presence check for the Codex
variants; the `codex.mode` resolution (including the `required`+codex-missing STOP) for the `-full`
orchestrators; change-folder / active-change existence; selector disambiguation that must STOP and
ask the user; and `/ptp:codex-review-uncommitted`'s single-change resolution plus its non-empty
working-tree gate. The subagent's terminal result — `completed`, `refused`, or `needs-human-action` —
SHALL be relayed verbatim in meaning and SHALL NOT be downgraded to success.

#### Scenario: Codex variant aborts in the outer session when codex is missing

- **WHEN** `/ptp:codex-review` runs and `codex --version` is not on PATH
- **THEN** the command STOPs in the outer session with the install-codex message and does NOT spawn
  an `opus.high` subagent

#### Scenario: codex-review-uncommitted stays single-change and gates an empty tree

- **WHEN** `/ptp:codex-review-uncommitted` runs and the selector resolves to more than one change, or
  the working tree is clean
- **THEN** the command STOPs in the outer session (ask for a single change, or report nothing to
  review) without spawning a subagent, and when it does proceed it reviews the working tree exactly
  once without iterating
