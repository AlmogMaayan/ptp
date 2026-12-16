# review-brainstorm Specification (delta)

This delta converts the two `/ptp:review-brainstorm-full` requirements (the command and the methodology skill) from report-only to a dual-reviewer inline-fix convergence loop. The single-reviewer `/ptp:review-brainstorm` requirements are unchanged and are not restated here.

## MODIFIED Requirements

### Requirement: Read-only dual-reviewer brainstorm-review command

The system SHALL provide a write-capable `/ptp:review-brainstorm-full` command — the dual-reviewer
(Superpowers + Codex) variant of `/ptp:review-brainstorm` — that audits a change's `brainstorm.md`
with two independent reviewers as **inline-fix convergence loops**, editing `brainstorm.md` to
resolve confirmed findings until each phase converges to zero confirmed findings or the configured
iteration cap is reached. The command SHALL be a thin entry point that delegates its dual-reviewer
loop methodology to a shared `ptp-review-brainstorm-full` skill, and SHALL run that work at
`opus.high` via the `ptp-run-at-model` skill. Because both phases apply inline edits, the command
SHALL run the `ptp-branch-guard` preamble before any write: on `master` it SHALL derive
`ptp/<change-id>` and launch the minimal `ptp-branch-prep` workflow before writing anything; on a
feature branch it SHALL be a no-op. Before delegating, the command SHALL run its outer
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
- **THEN** the command derives `ptp/<change-id>` and launches the minimal `ptp-branch-prep` workflow (stash → checkout master → pull → cut the branch) before any edit to `brainstorm.md`; on a feature branch the guard is a no-op and the command proceeds as-is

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

### Requirement: Shared ptp-review-brainstorm-full methodology skill

The system SHALL provide a shared `ptp-review-brainstorm-full` skill that owns the dual-reviewer
**inline-fix convergence loop** brainstorm-review contract as the single source of truth the
`/ptp:review-brainstorm-full` command delegates to. The skill SHALL run a Phase 1 Superpowers
brainstorm loop by invoking `ptp-review-loop` with `kind = brainstorm` and `reviewer = superpowers`,
gate Phase 2 on Phase 1 terminating `DONE` (convergence-based — if Phase 1 terminates `ITERATION CAP
REACHED` the skill SHALL STOP and SHALL NOT start Phase 2), and run a Phase 2 Codex brainstorm loop
(mode-gated per `ptp-codex-mode`) by invoking `ptp-review-loop` with `kind = brainstorm` and
`reviewer = codex` and fresh loop state. Each phase SHALL edit `brainstorm.md` to resolve confirmed
findings, SHALL NOT regenerate the brainstorm via `/ptp:brainstorm`, and SHALL run no `openspec
validate` (verification is N/A for a brainstorm). The skill SHALL emit a combined terminal state in
the loop vocabulary — `BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (a green success
state), `PHASE 2 ITERATION CAP REACHED`, or `ITERATION CAP REACHED` (Phase 1 capped) — keeping the
`Codex phase skipped (mode=…)` line non-silent. The skill SHALL NOT archive the change and SHALL NOT
auto-commit. The brainstorm-quality rubric SHALL remain the existing `ptp-review-brainstorm` skill's
(not re-authored here) — only the disposition of findings (inline fix vs. report) changes.

#### Scenario: Phase 1 drives the Superpowers brainstorm loop

- **WHEN** the skill runs Phase 1 over a resolved change
- **THEN** it invokes `ptp-review-loop` with `kind = brainstorm`, `reviewer = superpowers`, and the resolved `change-id`, and the loop drives review→confirm→fix-`brainstorm.md`→verify(N/A) until it terminates `DONE` or `ITERATION CAP REACHED`, applying the existing `ptp-review-brainstorm` rubric for the review pass without re-authoring it

#### Scenario: Phase 1 convergence gates Phase 2

- **WHEN** Phase 1 terminates `ITERATION CAP REACHED`
- **THEN** the skill STOPs, reports the Phase 1 outcome and open findings, and does NOT start Phase 2 — mirroring `/ptp:review-plan-full`'s convergence-based gate

#### Scenario: A missing brainstorm is an unfixable Critical that stops the loop

- **WHEN** Phase 1 finds no `brainstorm.md` to review (the Critical "no brainstorm to review" finding)
- **THEN** the loop cannot fix it (there is nothing to edit and nothing to validate), Phase 1 terminates at the iteration-cap backstop rather than looping forever, the skill recommends authoring the brainstorm via `/ptp:brainstorm <change-id>` first, and Phase 2 does not start

#### Scenario: Phase 2 Codex loop runs only on Phase 1 DONE and a permitting mode

- **WHEN** Phase 1 terminates `DONE` and `codex.mode` permits Codex
- **THEN** the skill invokes `ptp-review-loop` with `kind = brainstorm`, `reviewer = codex`, and fresh loop state (Phase 1 `rejected_findings` do NOT carry over), the loop drives the closed-book Codex review with no `openspec validate`, and confirmed findings are fixed by editing `brainstorm.md`

#### Scenario: Mode-skipped Codex yields the green mode-skip state

- **WHEN** Phase 1 terminates `DONE` and `codex.mode` skips Codex (`off`, or `auto` with `codex` not on PATH)
- **THEN** Phase 2 is not started, the combined terminal state is `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (a green success state), and the `Codex phase skipped (mode=…)` line is reported (never silent)

#### Scenario: Skill edits the brainstorm but never regenerates, validates, archives, or commits

- **WHEN** either phase confirms a finding
- **THEN** the skill fixes it by minimal targeted edits to `brainstorm.md` (corrections only — add a missing option, expand a thin tradeoff, document an assumption), does NOT regenerate the brainstorm via `/ptp:brainstorm`, runs no `openspec validate`, does not archive the change, and does not auto-commit

#### Scenario: Combined summary reports both phases and the next step

- **WHEN** the skill finishes a single-change review
- **THEN** it reports the Phase 1 loop summary (per-iteration table, total fixes, rejected/carry-over set, terminal state), the Phase 2 loop summary or the `Codex phase skipped (mode=…)` line, the combined terminal state, and the next step (`/ptp:plan <change-id>` on `BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`; resolving remaining findings then re-running `/ptp:review-brainstorm-full <change-id>` on a cap)

#### Scenario: All-changes review reports a summary table then per-unconverged detail

- **WHEN** the skill reviews more than one change in a single run
- **THEN** it reports a summary table mapping each change id to its combined terminal state, followed by a detail block for each change that did not reach `BOTH PHASES DONE` (or the green mode-skip state), with fully-converged changes needing no detail
