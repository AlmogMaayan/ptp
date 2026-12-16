# review-brainstorm — spec delta for `0011_01_review-brainstorm-command`

## ADDED Requirements

### Requirement: Read-only brainstorm-review command

The system SHALL provide a read-only `/ptp:review-brainstorm` command that audits a change's
`brainstorm.md` for quality before it is transcribed into OpenSpec artifacts — the gate one step
earlier than `/ptp:review-plan`, sitting between `/ptp:brainstorm` and `/ptp:plan`. The command
SHALL be a thin entry point that delegates its review methodology to a shared
`ptp-review-brainstorm` skill. The command SHALL run its review work at `opus.high` via the
`ptp-run-at-model` skill. The command SHALL be read-only: it SHALL NOT run `ptp-branch-guard`,
SHALL NOT perform any git operation, SHALL NOT edit, fix, or write any file (including the
brainstorm), and SHALL NOT invoke or trigger any other ptp command.

#### Scenario: Command delegates the review work at opus.high and stops

- **WHEN** the user runs `/ptp:review-brainstorm` with a change selector
- **THEN** the command runs its outer abort-preconditions, then invokes `ptp-run-at-model` with
  target `opus.high` to run the `ptp-review-brainstorm` skill over the resolved scope, and relays
  the subagent's terminal result without editing any file

#### Scenario: Command is exempt from the branch guard

- **WHEN** `/ptp:review-brainstorm` runs on any branch (including `master`)
- **THEN** the command does not invoke `ptp-branch-guard`, does not switch or create a branch, and
  performs no git operation

#### Scenario: Empty argument reviews all active changes' brainstorms

- **WHEN** the user runs `/ptp:review-brainstorm` with no argument
- **THEN** the command reviews every active change's `brainstorm.md`, mirroring `/ptp:review-plan`'s
  empty-argument review-all-active default

#### Scenario: Command triggers no other ptp command

- **WHEN** `/ptp:review-brainstorm` completes its review
- **THEN** it recommends the next command in text (`/ptp:plan <change-id>` on PASS, or re-running
  `/ptp:brainstorm` on WARN/FAIL) but does not invoke `/ptp:plan`, `/ptp:brainstorm`, or any other
  ptp command itself

### Requirement: Shared ptp-review-brainstorm methodology skill

The system SHALL provide a shared `ptp-review-brainstorm` skill that owns the brainstorm-review
methodology as the single source of truth the `/ptp:review-brainstorm` command delegates to. The
skill SHALL locate the brainstorm file, apply a brainstorm-specific rubric, classify findings,
assign a verdict, and report findings with a next-step recommendation, editing nothing.

#### Scenario: Brainstorm located change-scoped first, general fallback

- **WHEN** the skill reviews a named change
- **THEN** it prefers `openspec/changes/<change-id>/brainstorm.md` (the `/ptp:brainstorm` output),
  and only if that change-scoped file is absent does it fall back to a general
  `openspec/brainstorms/*-brainstorm.md` (the `/ptp:brainstorm-only` output) — and only when **exactly
  one** such general file is unambiguously associated with the change (it names the change id or its
  story/epic token in its filename or body); zero matches or two-or-more matches yield no fallback
  (see the missing-brainstorm scenario), mirroring `/ptp:plan`'s Preconditions ordering

#### Scenario: Missing brainstorm is a Critical finding

- **WHEN** a selector names a change but no `openspec/changes/<change-id>/brainstorm.md` exists and
  no unambiguous general brainstorm is associated
- **THEN** the skill records a Critical "no brainstorm to review" finding, assigns the FAIL verdict,
  and recommends running `/ptp:brainstorm <change-id>` first

#### Scenario: Brainstorm-specific rubric is applied

- **WHEN** the skill audits a brainstorm that exists
- **THEN** it checks: the file is non-placeholder; there are at least two real options each with the
  four tradeoff axes (what it changes, risk/blast-radius, effort, reversibility) and
  interaction-with-existing-specs (a single option is acceptable only with an explicit reasoned
  "only one viable" statement); a clear recommendation with rationale; documented assumptions;
  scope/blast-radius addressed; interaction with existing specs considered; and a usable handoff to
  `/ptp:plan`

#### Scenario: Findings classified with the review vocabulary

- **WHEN** the skill records findings
- **THEN** each finding is classified **Critical** (brainstorm missing entirely), **High**
  (placeholder/empty content, no real second option without an "only one viable" rationale, no
  recommendation, or an unusable handoff), **Medium** (shallow tradeoffs, recommendation without
  rationale, undocumented assumptions, scope/blast-radius unaddressed, spec-interaction not
  considered, or a usable-but-gappy handoff), or **Low** (wording, formatting, ordering nits)

#### Scenario: Verdict assigned from finding severities

- **WHEN** the skill has classified all findings for a brainstorm
- **THEN** it assigns **PASS** when there is no Critical or High finding, **WARN** when a High is
  present but no Critical, and **FAIL** when any Critical is present

#### Scenario: No openspec validate step is run

- **WHEN** the skill reviews a brainstorm
- **THEN** it does NOT run `openspec validate`, because a brainstorm precedes any proposal or spec
  delta and there is nothing to validate; the skill states this omission explicitly as a deliberate
  difference from `/ptp:review-plan`

#### Scenario: Report recommends the next step without fixing

- **WHEN** the skill finishes a single-change review
- **THEN** it groups findings by severity, states the verdict, and recommends the next step
  (`/ptp:plan <change-id>` on PASS; re-running `/ptp:brainstorm` to revise on WARN/FAIL), and it does
  NOT edit or fix the brainstorm

#### Scenario: All-changes review reports a summary table then per-non-PASS detail

- **WHEN** the skill reviews more than one change in a single run
- **THEN** it reports a summary table mapping each change id to its PASS/WARN/FAIL verdict and finding
  counts, followed by a detail block for each non-PASS change, with PASS changes needing no detail
