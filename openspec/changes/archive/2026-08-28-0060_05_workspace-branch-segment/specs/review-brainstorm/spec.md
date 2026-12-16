# review-brainstorm — spec delta

## MODIFIED Requirements

### Requirement: Read-only dual-reviewer brainstorm-review command

The system SHALL provide a write-capable `/ptp:review-brainstorm-full` command — the dual-reviewer
(Superpowers + Codex) variant of `/ptp:review-brainstorm` — that audits a change's `brainstorm.md`
with two independent reviewers as **inline-fix convergence loops**, editing `brainstorm.md` to
resolve confirmed findings until each phase converges to zero confirmed findings or the configured
iteration cap is reached. The command SHALL be a thin entry point that delegates its dual-reviewer
loop methodology to a shared `ptp-review-brainstorm-full` skill, and SHALL run that work at
`opus.high` via the `ptp-run-at-model` skill. Because both phases apply inline edits, the command
SHALL run the `ptp-branch-guard` preamble before any write: on `master` it SHALL derive a branch whose
leaf is `<change-id>`, per the branch-name shape the `workspace` capability owns, and launch the
minimal `ptp-branch-prep` workflow before writing anything; on a feature branch it SHALL be a no-op.
Before delegating, the command SHALL run its outer
abort-preconditions: selector disambiguation that STOPs and asks the user, resolution of `codex.mode`
per the `ptp-codex-mode` skill (and under `codex.mode = required` with `codex` not on PATH it SHALL
STOP with the install-or-change-mode message), and a check that `openspec/changes/<change-id>/`
exists (STOP and redirect to `/ptp:plan` if missing). The command SHALL NOT run `openspec validate`
(a brainstorm precedes any proposal or spec delta, so there is nothing to validate — the one
deliberate divergence from `/ptp:review-plan-full`), SHALL NOT archive the change, SHALL NOT
auto-commit, and SHALL NOT regenerate the brainstorm via `/ptp:brainstorm`. It SHALL run Codex only
under `codex exec -s read-only` with the prompt over stdin, and Codex SHALL run no commands.

#### Scenario: Command delegates the dual-reviewer loop at opus.high

- **WHEN** the user runs `/ptp:review-brainstorm-full` with a change selector, `openspec/changes/<change-id>/` exists, and `codex.mode` permits Codex
- **THEN** the command runs the `ptp-branch-guard` preamble and its outer abort-preconditions, then invokes `ptp-run-at-model` with target `opus.high` to run the `ptp-review-brainstorm-full` skill over the resolved scope, and relays the subagent's combined terminal result

#### Scenario: Command runs the branch guard before editing

- **WHEN** `/ptp:review-brainstorm-full` runs on `master`
- **THEN** the command derives a branch whose leaf is `<change-id>`, per the branch-name shape the `workspace` capability owns, and launches the minimal `ptp-branch-prep` workflow (stash → checkout master → pull → cut the branch) before any edit to `brainstorm.md`; on a feature branch the guard is a no-op and the command proceeds as-is

#### Scenario: Missing change folder stops and redirects to plan

- **WHEN** `/ptp:review-brainstorm-full` names a change whose `openspec/changes/<change-id>/` folder does not exist
- **THEN** the command STOPs in its outer preconditions and redirects the user to run `/ptp:plan` first, spawning no subagent

#### Scenario: Required mode with missing Codex stops in the outer preconditions

- **WHEN** `/ptp:review-brainstorm-full` runs with `codex.mode = required` and `codex` is not on PATH
- **THEN** the command STOPs in its outer preconditions with the install-Codex-or-change-mode message and spawns no subagent

#### Scenario: Auto-missing or off mode skips Phase 2 and reports the mode-skip terminal state

- **WHEN** `/ptp:review-brainstorm-full` runs with `codex.mode = off`, or with `codex.mode = auto` and `codex` not on PATH
- **THEN** Phase 2 (the Codex loop) is skipped, the run proceeds Superpowers-only, the summary contains the non-silent `Codex phase skipped (mode=…)` line, and the combined terminal state is `PHASE 1 DONE — CODEX SKIPPED (mode=…)` when Phase 1 converged to `DONE`

#### Scenario: Command runs no openspec validate

- **WHEN** `/ptp:review-brainstorm-full` runs either phase
- **THEN** it runs no `openspec validate` step at any point, because a brainstorm precedes any proposal or spec delta — the deliberate divergence from `/ptp:review-plan-full`, stated explicitly

#### Scenario: Command recommends the next step without archiving or committing

- **WHEN** `/ptp:review-brainstorm-full` completes
- **THEN** it recommends the next command in text (`/ptp:plan <change-id>` on `BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`; resolving remaining findings then re-running on a `ITERATION CAP REACHED` / `PHASE 2 ITERATION CAP REACHED`), does not archive the change, does not auto-commit, and does not regenerate the brainstorm via `/ptp:brainstorm`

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
any file write: on `master` it SHALL derive a branch whose leaf is `<change-id>`, per the branch-name
shape the `workspace` capability owns, and launch the minimal `ptp-branch-prep` workflow; on a feature
branch it SHALL be a no-op. The command's report SHALL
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
