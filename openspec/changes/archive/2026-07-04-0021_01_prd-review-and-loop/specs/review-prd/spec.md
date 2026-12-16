# review-prd Specification — delta for 0021_01_prd-review-and-loop

## ADDED Requirements

### Requirement: review-prd command and skill

The system SHALL provide a `/ptp:review-prd` command — a read-only single-pass Superpowers
PRD-quality gate — backed by a `ptp-review-prd` skill that owns the methodology (the thin-command →
skill split used by `commands/config.md` → `ptp-config`). The command SHALL be **epic-selector-based**,
reusing the `ptp-prd` selector→epic projection (it SHALL NOT modify the `ptp-change-selector` grammar),
and SHALL preserve the empty-argument default of reviewing **all active epics' PRDs**. The command
SHALL run its audit work at `opus.high` via `ptp-run-at-model`, SHALL run **no** `ptp-branch-guard` and
SHALL NOT launch `ptp-branch-prep` (it is read-only, like `/ptp:review-plan` and `/ptp:status`), and
SHALL edit nothing. For each targeted epic the skill SHALL resolve the PRD at
`openspec/changes/<id>/prd.md` (where `<id>` is the epic's lowest-numbered story across active and
archived changes, per `ptp-prd`), audit it against a PRD rubric (schema completeness over Problem/Why,
Goals, Non-goals, Scope, Users/Stakeholders, Requirements, Acceptance criteria, Dependencies, Risks,
Open questions; testable acceptance criteria; requirements tracing to goals; scope/non-goal consistency),
classify findings Critical/High/Medium/Low, and emit a PASS/WARN/FAIL verdict (PASS = no Critical/High;
WARN = High, no Critical; FAIL = any Critical). A **missing PRD file** SHALL be a Critical finding
inside the rubric, NOT an outer abort. The skill SHALL run **no** `openspec validate` (a PRD precedes
any proposal or spec delta, so there is nothing to validate) and SHALL state that omission explicitly.
The gate SHALL be advisory (a non-PASS verdict SHALL NOT block `/ptp:plan`) and SHALL trigger no other
ptp command — recommending the next step in text only: PASS → `/ptp:plan <change-id>`; a FAIL caused by
a missing PRD → author it via `/ptp:prd <epic>` first; WARN/FAIL otherwise → re-run `/ptp:prd <epic>`
to revise.

#### Scenario: Happy path — read-only PRD audit with a verdict

- **WHEN** the user runs `/ptp:review-prd epic:XXXX` and the epic's PRD exists
- **THEN** the command resolves `openspec/changes/<id>/prd.md`, audits it against the PRD rubric at
  `opus.high`, edits nothing, runs no `openspec validate`, and reports findings grouped by severity
  with a PASS/WARN/FAIL verdict and a text-only next-step recommendation

#### Scenario: Missing PRD is a Critical finding, not an abort

- **WHEN** `/ptp:review-prd` targets an epic that has no `openspec/changes/<id>/prd.md`
- **THEN** the missing PRD is reported as a Critical "no PRD to review" finding (verdict FAIL) and the
  next step recommended is `/ptp:prd <epic>` to author it — the command does not crash or abort before
  the rubric

#### Scenario: No openspec validate

- **WHEN** `/ptp:review-prd` runs its rubric
- **THEN** it runs NO `openspec validate` (a PRD precedes any proposal/spec) and says so, mirroring
  `/ptp:review-brainstorm`

#### Scenario: Empty-argument reviews all active epics' PRDs

- **WHEN** `/ptp:review-prd` is invoked with no selector
- **THEN** it reviews every active epic's PRD, emitting a summary table (epic → PASS/WARN/FAIL + finding
  counts) followed by a detail block for each non-PASS epic

#### Scenario: Read-only — no branch guard

- **WHEN** `/ptp:review-prd` runs while HEAD is `master`
- **THEN** it runs no `ptp-branch-guard` and never launches `ptp-branch-prep` (it writes nothing), and
  it edits no file including the PRD

### Requirement: codex-review-prd command

The system SHALL provide a `/ptp:codex-review-prd` command — a read-only single-pass closed-book Codex
PRD audit, the Codex counterpart of `/ptp:review-prd`, analogous to `/ptp:codex-review-plan` but
targeting the epic PRD and running **no** `openspec validate`. It SHALL be epic-selector-based (reusing
the `ptp-prd` projection; omit = audit all active epics' PRDs) and SHALL require the `codex` CLI on PATH,
**STOPping** with an install message if it is absent (it SHALL NOT silently fall back to another
reviewer). A **missing PRD file** SHALL NOT abort the command: the caller SHALL surface it to Codex as a
Critical "no PRD to review" finding in the prompt (in place of the PRD text), mirroring the single-pass
gate, NOT abort before building the prompt. The caller SHALL resolve the PRD at
`openspec/changes/<id>/prd.md` (where `<id>` is the epic's lowest-numbered story), do all file reading,
and SHALL build ONE self-contained closed-book prompt — the PRD text (or, when the PRD is absent, the
missing-PRD note above) plus the PRD rubric as audit instructions, ending in exactly one
`VERDICT: PASS|WARN|FAIL` line — and pipe it to `codex exec -s read-only` over **stdin** (`-`); Codex
SHALL run **no** commands (no `npx`, no `openspec validate`, no network, no installs) and SHALL NOT be
run with a writable or bypassed sandbox. The command SHALL only review and display findings — it SHALL
**NEVER** fix the PRD or any other file — and SHALL NOT invoke `/ptp:plan` or `/ptp:prd`.

#### Scenario: Closed-book Codex PRD audit

- **WHEN** the user runs `/ptp:codex-review-prd epic:XXXX` with `codex` on PATH
- **THEN** the caller reads `openspec/changes/<id>/prd.md`, builds one self-contained prompt (PRD text +
  rubric, no `openspec validate` result inlined because none applies), pipes it to `codex exec -s read-only`
  over stdin, relays the findings + verdict, and edits nothing

#### Scenario: Missing PRD is surfaced in the prompt, not an abort

- **WHEN** `/ptp:codex-review-prd` targets an epic that has no `openspec/changes/<id>/prd.md`
- **THEN** the caller does NOT abort; it builds the prompt with a Critical "no PRD to review" note in
  place of the PRD text and pipes it to `codex exec -s read-only`, so Codex returns a FAIL verdict —
  mirroring the single-pass `/ptp:review-prd` missing-PRD handling

#### Scenario: Codex missing — STOP

- **WHEN** `/ptp:codex-review-prd` runs and `codex --version` is not on PATH
- **THEN** the command STOPs with an install-Codex message and does not fall back to another reviewer

#### Scenario: Never fixes

- **WHEN** `/ptp:codex-review-prd` surfaces findings of any severity
- **THEN** it only displays them and never edits the PRD — fixing is a separate explicit user action
  (`/ptp:codex-review-prd-loop` or re-running `/ptp:prd`)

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
`openspec/changes/<id>/reviews/prd.json` (a sibling of `reviews/brainstorm.json`). The command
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
- **THEN** it writes `openspec/changes/<id>/reviews/prd.json` recording the terminal state, the
  reviewer (`["codex"]`), the iteration count, and a timestamp

#### Scenario: Codex missing — STOP

- **WHEN** `/ptp:codex-review-prd-loop` runs and `codex --version` is not on PATH
- **THEN** the command STOPs with an install-Codex message before any fix
