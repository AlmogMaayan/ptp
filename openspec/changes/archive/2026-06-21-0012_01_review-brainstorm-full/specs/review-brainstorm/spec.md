# review-brainstorm — spec delta for `0012_01_review-brainstorm-full`

## ADDED Requirements

### Requirement: Read-only dual-reviewer brainstorm-review command

The system SHALL provide a read-only `/ptp:review-brainstorm-full` command — the dual-reviewer
(Superpowers + Codex) variant of `/ptp:review-brainstorm` — that audits a change's `brainstorm.md`
with two independent reviewers and reports a combined verdict, without editing the brainstorm. The
command SHALL be a thin entry point that delegates its dual-reviewer methodology to a shared
`ptp-review-brainstorm-full` skill, and SHALL run that work at `opus.high` via the `ptp-run-at-model`
skill. Before delegating, the command SHALL run its outer abort-preconditions: selector
disambiguation that STOPs and asks the user, and resolution of `codex.mode` per the `ptp-codex-mode`
skill — and under `codex.mode = required` with `codex` not on PATH it SHALL STOP with the
install-or-change-mode message. The command SHALL be read-only: it SHALL NOT run `ptp-branch-guard`,
SHALL NOT perform any git operation, SHALL NOT edit, fix, or write any file (including the
brainstorm), SHALL NOT run `openspec validate`, SHALL NOT run any inline fix loop, and SHALL NOT
invoke or trigger any other ptp command. It SHALL run Codex only under `codex exec -s read-only` with
the prompt over stdin, and Codex SHALL run no commands.

#### Scenario: Command delegates the dual-reviewer work at opus.high and stops

- **WHEN** the user runs `/ptp:review-brainstorm-full` with a change selector and `codex.mode` permits Codex
- **THEN** the command runs its outer abort-preconditions, then invokes `ptp-run-at-model` with
  target `opus.high` to run the `ptp-review-brainstorm-full` skill over the resolved scope, and
  relays the subagent's combined terminal result without editing any file

#### Scenario: Required mode with missing Codex stops in the outer preconditions

- **WHEN** `/ptp:review-brainstorm-full` runs with `codex.mode = required` and `codex` is not on PATH
- **THEN** the command STOPs in its outer preconditions with the install-Codex-or-change-mode
  message and spawns no subagent

#### Scenario: Auto-missing or off mode skips Codex and reports the mode-skip terminal state

- **WHEN** `/ptp:review-brainstorm-full` runs with `codex.mode = off`, or with `codex.mode = auto`
  and `codex` not on PATH
- **THEN** the Codex phase is skipped, the run proceeds Superpowers-only, and the summary contains the
  non-silent `Codex phase skipped (mode=…)` line — and the combined terminal state is
  `PHASE 1 DONE — CODEX SKIPPED (mode=…)` when Superpowers PASSed, or `REVIEW FINDINGS — REVISE
  BRAINSTORM` when Superpowers returned WARN/FAIL (a Superpowers non-pass is never reported as the
  green mode-skip state)

#### Scenario: Command is read-only and exempt from the branch guard

- **WHEN** `/ptp:review-brainstorm-full` runs on any branch (including `master`)
- **THEN** the command does not invoke `ptp-branch-guard`, does not switch or create a branch,
  performs no git operation, runs no `openspec validate`, runs no inline fix loop, and edits no file

#### Scenario: Command triggers no other ptp command

- **WHEN** `/ptp:review-brainstorm-full` completes its review
- **THEN** it recommends the next command in text (`/ptp:plan <change-id>` on either green state —
  `BOTH REVIEWERS PASS` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, both of which mean Superpowers
  PASSed; or re-running `/ptp:brainstorm <change-id>` to revise on any non-pass) but does not invoke
  `/ptp:plan`, `/ptp:brainstorm`, `/ptp:review-brainstorm`, or any other ptp command itself

### Requirement: Shared ptp-review-brainstorm-full methodology skill

The system SHALL provide a shared `ptp-review-brainstorm-full` skill that owns the dual-reviewer
**report-only** brainstorm-review contract as the single source of truth the
`/ptp:review-brainstorm-full` command delegates to. The skill SHALL run a Phase 1 Superpowers
brainstorm review that composes the existing `ptp-review-brainstorm` skill's locate/rubric/classify/
verdict methodology, gate Phase 2 on a **located** brainstorm (a missing brainstorm — the Critical "no
brainstorm to review" FAIL — SHALL skip Phase 2, since there is no brainstorm text for Codex to
review), run a Phase 2 Codex closed-book read-only brainstorm review (mode-gated per `ptp-codex-mode`)
that runs no `openspec validate`, and emit a combined verdict in which `REVIEW FINDINGS — REVISE
BRAINSTORM` takes precedence over the green mode-skip state (a Superpowers WARN/FAIL SHALL NOT be
reported as the green `PHASE 1 DONE — CODEX SKIPPED (mode=…)`). The skill SHALL run no inline fix loop,
SHALL have no iteration cap, SHALL NOT invoke `ptp-review-loop`, and SHALL never hand-edit the
brainstorm.

#### Scenario: Phase 1 composes the ptp-review-brainstorm rubric

- **WHEN** the skill runs Phase 1 over a resolved change
- **THEN** it applies the existing `ptp-review-brainstorm` skill's methodology (locate the brainstorm
  change-scoped-first with the deterministic general fallback, the brainstorm-specific rubric, the
  Critical/High/Medium/Low classification, and the PASS/WARN/FAIL verdict) without re-authoring the
  rubric, and edits nothing

#### Scenario: Phase 1 gates Phase 2 on a located brainstorm, not on convergence

- **WHEN** Phase 1 produces a PASS, WARN, or FAIL verdict for a **located** brainstorm
- **THEN** Phase 2 (the Codex second opinion) proceeds even on a WARN/FAIL — a thin-brainstorm
  finding does not block the second reviewer — because the report-only flow has no fix loop and thus
  no convergence-to-zero gate

#### Scenario: A missing brainstorm skips Phase 2

- **WHEN** Phase 1 finds no brainstorm to review (the Critical "no brainstorm to review" FAIL)
- **THEN** Phase 2 is skipped — there is no brainstorm text for Codex to second-opinion — and the run
  goes straight to the combined `REVIEW FINDINGS — REVISE BRAINSTORM` state recommending
  `/ptp:brainstorm <change-id>` first, reported distinctly from a `codex.mode` mode-skip

#### Scenario: Phase 2 Codex review is closed-book and runs no openspec validate

- **WHEN** the skill runs Phase 2 and `codex.mode` permits Codex
- **THEN** the caller reads the brainstorm and context, inlines them and the brainstorm rubric as
  audit instructions into one self-contained prompt, pipes it to `codex exec -s read-only` over
  stdin (Codex running no commands), and the prompt runs NO `openspec validate` because a brainstorm
  precedes any proposal or spec delta; the skill states this omission explicitly

#### Scenario: Combined verdict folds the two per-reviewer verdicts with non-pass precedence

- **WHEN** the skill has a Superpowers verdict and either a Codex verdict or a Codex mode-skip
- **THEN** it emits one combined terminal state, evaluating `REVIEW FINDINGS — REVISE BRAINSTORM`
  **first** (any reviewer returned WARN or FAIL — including a Superpowers WARN/FAIL when Codex was
  mode-skipped), then `BOTH REVIEWERS PASS` (both reviewers PASS), then `PHASE 1 DONE — CODEX SKIPPED
  (mode=…)` (Superpowers PASS and Codex mode-skipped) — so a Superpowers WARN/FAIL is never reported
  as the green mode-skip state — and always reports the per-reviewer PASS/WARN/FAIL detail under the
  combined state so a reviewer disagreement is visible

#### Scenario: A Superpowers non-pass with Codex mode-skipped is non-green

- **WHEN** Superpowers returns WARN or FAIL and Codex is mode-skipped (`off`, or `auto` with `codex`
  not on PATH)
- **THEN** the combined terminal state is `REVIEW FINDINGS — REVISE BRAINSTORM` (non-green), the
  `Codex phase skipped (mode=…)` line is still reported, and the green `PHASE 1 DONE — CODEX SKIPPED
  (mode=…)` state is NOT used

#### Scenario: Skill runs no inline fix loop and never edits the brainstorm

- **WHEN** the skill records findings at any severity
- **THEN** it runs each reviewer once with no iteration cap, does not invoke `ptp-review-loop`, does
  not hand-edit the brainstorm, and recommends the user revise by re-running `/ptp:brainstorm`,
  mirroring the report-only contract of the shipped `/ptp:review-brainstorm`

#### Scenario: Report recommends the next step without fixing

- **WHEN** the skill finishes a single-change review
- **THEN** it reports the per-reviewer findings and verdicts, the combined terminal state, and the
  next step (`/ptp:plan <change-id>` on either green state — `BOTH REVIEWERS PASS` or `PHASE 1 DONE —
  CODEX SKIPPED (mode=…)`, both of which mean Superpowers PASSed; re-running `/ptp:brainstorm
  <change-id>` to revise then re-running `/ptp:review-brainstorm-full <change-id>` on `REVIEW
  FINDINGS — REVISE BRAINSTORM`), and it does NOT edit or fix the brainstorm

#### Scenario: All-changes review reports a summary table then per-non-PASS detail

- **WHEN** the skill reviews more than one change in a single run
- **THEN** it reports a summary table mapping each change id to its combined terminal state and
  per-reviewer verdicts, followed by a detail block for each change that is not `BOTH REVIEWERS PASS`,
  with both-PASS changes needing no detail
