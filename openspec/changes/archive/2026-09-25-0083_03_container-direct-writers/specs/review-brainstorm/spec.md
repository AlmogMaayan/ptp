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
- **THEN** the command allocates a new epic container id `XXXX_00_<desc>` per `ptp-change-selector` §4
  epic allocation, and uses that same id for both the brainstorm phase and the review phase

#### Scenario: A full id is kept verbatim

- **WHEN** the user passes an existing story id `XXXX_NN_<desc>` to `/ptp:brainstorm-full`
- **THEN** the command allocates nothing and both phases run on that story's own `brainstorm.md`

## ADDED Requirements

### Requirement: Brainstorm review falls back to the epic container

`ptp-review-brainstorm` SHALL locate a resolved story's brainstorm by the `ptp-change-selector` epic-level file lookup: the story's own `brainstorm.md` first, then its epic container's, and only then the general `openspec/brainstorms/` fallback.  When several resolved changes locate the same container file in one run, the run SHALL review that file once and report it under the lowest story.  `ptp-review-brainstorm-full` SHALL apply its fixes to the located file.

#### Scenario: A planned story reviews its container brainstorm

- **WHEN** `/ptp:review-brainstorm 0091_01_add-export` runs, that folder has no `brainstorm.md`, and `0091_00_add-export/brainstorm.md` exists
- **THEN** the container's `brainstorm.md` is reviewed and no "no brainstorm to review" finding is raised

#### Scenario: A container is reviewed once per run

- **WHEN** `/ptp:review-brainstorm epic:0091` resolves to `0091_01_a` and `0091_02_b`, neither has its own `brainstorm.md`, and the container has one
- **THEN** the container's `brainstorm.md` is reviewed once and reported under `0091_01_a`
