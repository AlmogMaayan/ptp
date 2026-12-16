## MODIFIED Requirements

### Requirement: codex-review-prd-loop command

The system SHALL provide a `/ptp:codex-review-prd-loop` command — a Codex PRD-review inline-fix
convergence loop, analogous to `/ptp:codex-review-plan-loop` but for PRDs. It SHALL be
epic-selector-based, resolving the selector to epics in the outer session and driving the
`ptp-review-loop` skill with `kind = prd`, `reviewer = codex` **once per resolved epic** (passing the
resolved epic and PRD file path `openspec/changes/<id>/prd.md`). It SHALL require the `codex` CLI on
PATH (**STOP** if missing). Because it edits the PRD inline it SHALL run the `ptp-branch-guard` preamble
before any fix. Its loop work SHALL run at `opus.high` via `ptp-run-at-model`. Per iteration the loop
SHALL run **no** `openspec validate` (recording `verify = N/A (PRD precedes any spec)`), and a missing
PRD SHALL be an unfixable Critical the iteration cap backstops (not an abort precondition). On its
terminal state a standalone run SHALL write the review-convergence marker at
`openspec/changes/<id>/stages/prd.json` (a sibling of `stages/brainstorm.json`). The command
SHALL NOT invoke `/ptp:apply`, SHALL NOT archive, SHALL NOT auto-commit, SHALL NOT fix an unconfirmed
finding, SHALL NOT count manual-check/test-only suggestions against convergence, and SHALL NOT regenerate
the PRD via `/ptp:prd`. The iteration cap SHALL be `review.maxIterations` (default 5).

#### Scenario: Drives the shared loop with kind=prd

- **WHEN** the user runs `/ptp:codex-review-prd-loop epic:XXXX` with `codex` on PATH
- **THEN** the command runs the branch guard, then drives `ptp-review-loop` with `kind = prd`,
  `reviewer = codex`, and the resolved epic + PRD path, iterating Codex review → confirm → inline PRD
  fix until zero confirmed findings or the cap

#### Scenario: Per-epic iteration

- **WHEN** the selector resolves to multiple epics
- **THEN** the command drives the loop once per epic and reports per epic, writing one marker per epic

#### Scenario: No openspec validate in the loop

- **WHEN** a `/ptp:codex-review-prd-loop` iteration reaches its verify step
- **THEN** it runs NO `openspec validate` and records `verify = N/A (PRD precedes any spec)`

#### Scenario: Standalone run writes the change-folder marker

- **WHEN** `/ptp:codex-review-prd-loop` reaches a terminal state as a standalone run
- **THEN** it writes `openspec/changes/<id>/stages/prd.json` recording the terminal state, the
  reviewer (`["codex"]`), the iteration count, and a timestamp

#### Scenario: Codex missing — STOP

- **WHEN** `/ptp:codex-review-prd-loop` runs and `codex --version` is not on PATH
- **THEN** the command STOPs with an install-Codex message before any fix


### Requirement: review-prd-full command

The system SHALL provide a `/ptp:review-prd-full` command — a dual-reviewer (Superpowers then Codex)
inline-fix PRD-review convergence loop over an epic's PRD, the PRD-stage analog of
`/ptp:review-plan-full` and `/ptp:review-brainstorm-full`. The command SHALL be epic-selector-based
(reusing the `ptp-prd` selector→epic projection) and SHALL iterate per epic. It SHALL run the
`ptp-branch-guard` preamble in the outer session (it edits the PRD inline) and SHALL resolve `codex.mode`
per the `ptp-codex-mode` skill in the outer session, where only `required` with `codex` not on PATH SHALL
STOP; under `auto` with `codex` absent or `off` the run SHALL proceed and skip Phase 2 non-silently. The
command SHALL run its two-phase orchestration at `opus.high` via `ptp-run-at-model` (the whole
orchestration in a single subagent) and SHALL delegate the substance to a `ptp-review-prd-full` skill.
Phase 1 SHALL drive the `ptp-review-loop` skill with `kind = prd`, `reviewer = superpowers`,
`deferMarker = true`; Phase 2 SHALL start only if Phase 1 terminates `DONE` AND the `ptp-codex-mode`
decision permits Codex, driving `ptp-review-loop` with `kind = prd`, `reviewer = codex`,
`deferMarker = true`. The orchestrator SHALL perform exactly ONE combined review-convergence marker
write to `openspec/changes/<id>/stages/prd.json` (the change-folder `stages/` directory for the
epic's lowest-numbered story; `reviewers` = the union of phases that ran; `terminalState` and
`iterations` = those of the last phase that ran) using the atomic write-temp-then-rename protocol, and
no phase SHALL write its own marker. The command SHALL run **no** `openspec validate` (a PRD precedes
any proposal or spec delta). It SHALL NOT invoke `/ptp:apply`, SHALL NOT archive, and SHALL NOT
auto-commit. Its combined terminal states SHALL be `BOTH PHASES DONE`,
`PHASE 1 DONE — CODEX SKIPPED (mode=…)` (a green single-reviewer success, reported never collapsed),
`ITERATION CAP REACHED` (Phase 1 capped, Phase 2 not started), or `PHASE 2 ITERATION CAP REACHED`; a
green terminal state SHALL recommend `/ptp:plan <change-id>`.

#### Scenario: Two-phase loop drives kind=prd for both reviewers

- **WHEN** the user runs `/ptp:review-prd-full epic:XXXX` with `codex.mode` permitting Codex and `codex`
  on PATH
- **THEN** Phase 1 drives `ptp-review-loop` (`kind = prd`, `reviewer = superpowers`, `deferMarker = true`)
  to convergence, and — Phase 1 having terminated `DONE` — Phase 2 drives `ptp-review-loop`
  (`kind = prd`, `reviewer = codex`, `deferMarker = true`), both editing the PRD inline

#### Scenario: Phase 1 gates Phase 2

- **WHEN** Phase 1 terminates `ITERATION CAP REACHED`
- **THEN** the run STOPs, Phase 2 never starts, and the report lists the open Phase 1 findings

#### Scenario: Mode-skip is a green single-reviewer success

- **WHEN** `codex.mode` is `off`, or `auto` with `codex` not on PATH
- **THEN** Phase 2 is skipped non-silently and the run terminates in the green state
  `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, which is reported and never collapsed into a plain done state

#### Scenario: Exactly one combined change-folder marker write

- **WHEN** a `/ptp:review-prd-full` run resolves (after Phase 2, or after Phase 1 when Phase 2 is gated
  off)
- **THEN** the orchestrator performs exactly one marker write to
  `openspec/changes/<id>/stages/prd.json` (the change folder of the epic's lowest-numbered story) with
  `kind: "prd"`, `reviewers` = the union of phases that ran, and `terminalState`/`iterations` of the last
  phase that ran; no phase writes a provisional marker

#### Scenario: No openspec validate

- **WHEN** any phase of `/ptp:review-prd-full` runs its per-iteration verification
- **THEN** it runs NO `openspec validate` (a PRD precedes any proposal/spec), recording
  `verify = N/A (PRD precedes any spec)`

#### Scenario: Required mode with Codex missing STOPs

- **WHEN** `codex.mode` resolves to `required` and `codex` is not on PATH
- **THEN** the command STOPs in the outer session with the install-or-change-mode message before
  spawning the orchestration subagent


### Requirement: ptp-review-prd-full skill

The system SHALL provide a `ptp-review-prd-full` skill that owns the two-phase PRD-review orchestration
the thin `/ptp:review-prd-full` command delegates to (the command→skill split). The skill SHALL receive
the resolved epic + PRD path (`openspec/changes/<id>/prd.md`) and the pre-resolved `codex.mode` decision
and SHALL NOT re-run the branch guard, re-resolve `codex.mode`, or re-resolve the epic. It SHALL run
Phase 1 (Superpowers `kind = prd` loop), the convergence-based Phase-1-gates-Phase-2 gate, and Phase 2
(Codex `kind = prd` loop) per the resolved mode, driving both phase loops with `deferMarker = true`,
then perform the single combined marker write to `openspec/changes/<id>/stages/prd.json`. It SHALL run
**no** `openspec validate`, SHALL emit the combined terminal state and report (mirroring
`ptp-review-plan-full`), and SHALL relay the mode-skip green state accurately. For a multi-epic selector
it SHALL iterate per epic, writing one combined marker per epic.

#### Scenario: Skill drives both phase loops with deferMarker

- **WHEN** the `ptp-review-prd-full` skill runs with a permitting `codex.mode`
- **THEN** it drives `ptp-review-loop` (`kind = prd`) for Phase 1 (`superpowers`) and Phase 2 (`codex`),
  both with `deferMarker = true`, so neither phase writes a marker itself

#### Scenario: Skill performs the single combined write

- **WHEN** the run resolves
- **THEN** the skill performs exactly one combined marker write to
  `openspec/changes/<id>/stages/prd.json` recording the union of reviewers that ran and the last
  phase's terminal state/iterations, via the atomic write-temp-then-rename protocol

#### Scenario: Skill does not redo outer-session work

- **WHEN** the skill is invoked
- **THEN** it does not re-run the branch guard, does not re-resolve `codex.mode`, and does not re-resolve
  the epic — it uses the values passed in by the outer session


