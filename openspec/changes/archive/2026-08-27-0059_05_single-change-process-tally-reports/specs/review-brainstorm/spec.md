# review-brainstorm — spec delta

## MODIFIED Requirements

### Requirement: brainstorm-full command

The system SHALL provide a `/ptp:brainstorm-full` command that combines `/ptp:brainstorm` and
`/ptp:review-brainstorm-full` into one uninterrupted flow: it runs the brainstorm phase first
(allocates a change id, produces `brainstorm.md`), then — without a manual re-invocation — continues
into the dual-reviewer brainstorm-review loop. The command SHALL be a thin entry point that
delegates its two-phase orchestration to a shared `ptp-brainstorm-full` skill. The command SHALL
resolve `codex.mode` once up front per the `ptp-codex-mode` skill: under `required` with `codex`
not on PATH it SHALL STOP with the install-or-change-mode message before any work; under `auto` or
`off` it SHALL proceed. The command SHALL allocate the change id in the outer session per the
`ptp-change-selector` skill (§4 epic allocation), then run the `ptp-branch-guard` preamble before
any file write: on `master` it SHALL derive `ptp/<change-id>` and launch the minimal
`ptp-branch-prep` workflow; on a feature branch it SHALL be a no-op. The command's report SHALL
include the review tally the `ptp-brainstorm-full` skill relayed at every terminal state: rendered in
the shared review-tally table format where the wrapped review step returned a tally, and — on the
brainstorm-gate STOP, where Phase B never ran — as the non-table line `Review tally: unknown`
instead of a table. The command SHALL NOT archive
the change, SHALL NOT auto-commit, and SHALL NOT re-confirm scope between phases.

#### Scenario: Happy path — brainstorm then review without stopping

- **WHEN** the user runs `/ptp:brainstorm-full <request>` on a feature branch with `codex.mode`
  permitting Codex
- **THEN** the command allocates a change id, runs the brainstorm phase (producing `brainstorm.md`),
  checks the brainstorm-gate, runs the dual-reviewer review loop, and reports the combined terminal
  state and the relayed review tally — all without requiring a manual re-invocation in between

#### Scenario: Required codex.mode with missing codex stops before any work

- **WHEN** `/ptp:brainstorm-full` runs with `codex.mode = required` and `codex` is not on PATH
- **THEN** the command STOPs in its outer preconditions with the install-Codex-or-change-mode message
  and writes no files

#### Scenario: Brainstorm-gate stops before review if brainstorm.md is missing

- **WHEN** the brainstorm phase completes but `openspec/changes/<id>/brainstorm.md` is not present
- **THEN** the command STOPs at the brainstorm-gate and does NOT enter the review phase, recommending
  `/ptp:brainstorm <change-id>` to debug

#### Scenario: Green terminal state recommends /ptp:plan

- **WHEN** the review phase terminates `BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`
- **THEN** the command recommends `/ptp:plan <change-id>` as the next step

#### Scenario: Iteration cap recommends re-running review-brainstorm-full

- **WHEN** the review phase terminates `ITERATION CAP REACHED` or `PHASE 2 ITERATION CAP REACHED`
- **THEN** the command recommends fixing open findings then re-running `/ptp:review-brainstorm-full
  <change-id>` (not `/ptp:brainstorm-full` — the brainstorm is already written), and prints the
  relayed review tally alongside that recommendation

#### Scenario: Command is the producer-orchestrator — allocates the change id

- **WHEN** the user passes a free-text request to `/ptp:brainstorm-full`
- **THEN** the command allocates a new `XXXX_01_<desc>` change id per `ptp-change-selector` §4 epic
  allocation, and uses that same id for both the brainstorm phase and the review phase

### Requirement: ptp-brainstorm-full skill

The system SHALL provide a shared `ptp-brainstorm-full` skill that owns the two-phase brainstorm →
review orchestration contract as the single source of truth the `/ptp:brainstorm-full` command
delegates to. The skill receives the already-allocated change id, the already-resolved `codex.mode`,
and the already-run branch guard from the command's outer session — it SHALL NOT re-allocate the id
or re-run the branch guard. The skill SHALL: (1) in Phase A, call `ptp-run-at-model` at `opus.high`
to run the brainstorm-production subagent (steps 2–7 of `/ptp:brainstorm`; step 8's STOP and
`/ptp:plan` recommendation are suppressed — the orchestrator continues);
(2) apply the brainstorm-gate (missing `brainstorm.md` → STOP); (3) in Phase B, call
`ptp-run-at-model` at `opus.high` to run the `ptp-review-brainstorm-full` skill with the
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
- **THEN** it calls `ptp-run-at-model` with target `opus.high` and the brainstorm subagent performs
  the brainstorm-production work (steps 2–7 of `/ptp:brainstorm`) and writes
  `openspec/changes/<id>/brainstorm.md`; step 8's STOP and `/ptp:plan` recommendation are suppressed
  so the outer session can continue to the brainstorm-gate and Phase B

#### Scenario: Brainstorm-gate blocks Phase B on a missing brainstorm

- **WHEN** Phase A completes but `openspec/changes/<id>/brainstorm.md` does not exist
- **THEN** the skill STOPs at the brainstorm-gate and does NOT invoke `ptp-run-at-model` for Phase B

#### Scenario: Phase B runs review-brainstorm-full at opus.high with pre-resolved codex.mode

- **WHEN** Phase A succeeds and the brainstorm-gate passes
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
