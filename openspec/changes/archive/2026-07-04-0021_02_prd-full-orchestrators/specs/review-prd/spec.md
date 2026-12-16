# review-prd Specification — delta for 0021_02_prd-full-orchestrators

> ADDED to the `review-prd` capability introduced by `0021_01_prd-review-and-loop`. This slice depends
> on that capability (the individual reviewers and the `kind = prd` `ptp-review-loop` infrastructure)
> and on the `review-loop` `kind = prd` requirement; it must be archived after slice 1.

## ADDED Requirements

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
write to `openspec/changes/<id>/reviews/prd.json` (the change-folder `reviews/` directory for the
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
  `openspec/changes/<id>/reviews/prd.json` (the change folder of the epic's lowest-numbered story) with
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
then perform the single combined marker write to `openspec/changes/<id>/reviews/prd.json`. It SHALL run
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
  `openspec/changes/<id>/reviews/prd.json` recording the union of reviewers that ran and the last
  phase's terminal state/iterations, via the atomic write-temp-then-rename protocol

#### Scenario: Skill does not redo outer-session work

- **WHEN** the skill is invoked
- **THEN** it does not re-run the branch guard, does not re-resolve `codex.mode`, and does not re-resolve
  the epic — it uses the values passed in by the outer session

### Requirement: prd-full command

The system SHALL provide a `/ptp:prd-full` command — the seam-free union of `/ptp:prd` and
`/ptp:review-prd-full` in one uninterrupted flow, the PRD-stage analog of `/ptp:brainstorm-full`. It SHALL
be epic-selector-based (like `/ptp:prd`). Its outer session SHALL, in order: (1) resolve `codex.mode` per
`ptp-codex-mode` FIRST and, under `required` with `codex` not on PATH, STOP immediately with no work done
(no PRD authored, no subagent spawned); (2) resolve the epic selector and, if it resolves to no active
epic, report nothing-to-do and exit without cutting a branch; (3) run the `ptp-branch-guard` preamble (it
writes the PRD). It SHALL then delegate to a `ptp-prd-full` skill that runs Phase A (author the PRD via `ptp-prd`,
writing `openspec/changes/<id>/prd.md`), a prd-gate (read `openspec/changes/<id>/prd.md`; if missing →
STOP and do not enter Phase B, recommending `/ptp:prd <epic>` to debug), and Phase B (run
`ptp-review-prd-full` over the resolved epic with the pre-resolved `codex.mode`) — without a manual
re-invocation between phases. Both phases SHALL run at `opus.high` via `ptp-run-at-model`. The command
SHALL NOT archive, SHALL NOT auto-commit, SHALL NOT re-confirm scope between phases, SHALL NOT re-resolve
the epic in the skill, and SHALL run **no** `openspec validate`. On a green terminal state it SHALL
recommend `/ptp:plan <change-id>`.

#### Scenario: Seam-free author then review

- **WHEN** the user runs `/ptp:prd-full epic:XXXX` on a feature branch with a permitting `codex.mode`
- **THEN** Phase A authors `openspec/changes/<id>/prd.md` via `ptp-prd`, the prd-gate confirms it
  exists, and Phase B runs `ptp-review-prd-full` over the epic without a manual re-invocation, ending in
  a combined terminal state whose green form recommends `/ptp:plan <change-id>`

#### Scenario: prd-gate blocks Phase B

- **WHEN** Phase A completes but `openspec/changes/<id>/prd.md` is absent
- **THEN** the prd-gate STOPs, Phase B is not entered, and the report recommends `/ptp:prd <epic>` to
  debug, then `/ptp:review-prd-full <epic>`

#### Scenario: Required mode with Codex missing STOPs before any work

- **WHEN** `codex.mode` resolves to `required` and `codex` is not on PATH
- **THEN** the command STOPs immediately with the install-or-change-mode message, authoring no PRD and
  spawning no subagent

#### Scenario: Empty selection — nothing to do, no branch cut

- **WHEN** the selector resolves to no active epic
- **THEN** the command reports nothing-to-do and exits without cutting a branch and without authoring a
  PRD

### Requirement: ptp-prd-full skill

The system SHALL provide a `ptp-prd-full` skill that owns the two-phase author→gate→review orchestration
behind `/ptp:prd-full` (mirroring `ptp-brainstorm-full`). The skill SHALL receive the resolved epic, the
original selector, and the pre-resolved `codex.mode` decision, and SHALL NOT re-run the branch guard,
re-resolve `codex.mode`, or re-allocate/re-resolve the epic. It SHALL run Phase A by invoking `ptp-prd`
via `ptp-run-at-model` at `opus.high` (the wrapped subagent's branch guard a no-op that does not launch
`ptp-branch-prep`), which writes `openspec/changes/<id>/prd.md`; apply the prd-gate (missing
`openspec/changes/<id>/prd.md` → STOP, do not invoke Phase B); and run Phase B by invoking
`ptp-review-prd-full` via `ptp-run-at-model` at `opus.high` with the pre-resolved `codex.mode`. It SHALL
relay terminal states accurately (never collapsing the mode-skip green state), SHALL NOT archive, SHALL
NOT auto-commit, and SHALL run no `openspec validate`. For a multi-epic selector it SHALL run
author→gate→review per epic in sequence.

#### Scenario: Phase A suppresses the /ptp:prd terminal stop

- **WHEN** the skill runs Phase A
- **THEN** it invokes `ptp-prd` to author the PRD but suppresses `/ptp:prd`'s terminal STOP/next-step so
  the flow continues to the prd-gate

#### Scenario: Skill relays the review terminal state accurately

- **WHEN** Phase B's `ptp-review-prd-full` returns a combined terminal state (including
  `PHASE 1 DONE — CODEX SKIPPED (mode=…)`)
- **THEN** the skill relays it exactly, never collapsing the mode-skip green state into a plain done
  state

#### Scenario: Skill does not redo outer-session work

- **WHEN** the skill is invoked
- **THEN** it does not re-run the branch guard, does not re-resolve `codex.mode`, and does not
  re-allocate or re-resolve the epic — it uses the values passed in by the outer session
