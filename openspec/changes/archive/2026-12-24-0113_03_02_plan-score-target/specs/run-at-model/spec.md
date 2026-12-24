## ADDED Requirements

### Requirement: Unpinned planning runs are scored runs

*Scored target* in `family-default-target.md` SHALL list steps 2-6 of `/ptp:plan` and each per-slice member of `/ptp:plan-multiple` at the plan stage.  The audit table SHALL name both in its scored-run row.

A valid `models.plan` entry SHALL stop the scoring.  Beat 2 of `/ptp:plan-multiple` SHALL NOT be scored.  Under `main=codex` nothing SHALL be scored, and the caller SHALL still pass the literal `opus.high`.

#### Scenario: A settled small change runs at the floor

- **WHEN** `models.plan` is unset and every signal of the decision source is low
- **THEN** `/ptp:plan` runs at `sonnet.high`

#### Scenario: A valid entry stops the scoring

- **WHEN** `models.plan` is `opus.high` and `/ptp:plan-multiple` starts three members
- **THEN** each member runs at `opus.high` and nothing is scored

#### Scenario: A Codex planning run is not scored

- **WHEN** `main` is `codex` and `models.plan` is unset
- **THEN** nothing is scored, and the caller passes the literal `opus.high`

### Requirement: Plan scoring has a fixed place in the flow

When a score is needed, `/ptp:plan` SHALL score after the change id is settled and before the branch guard.  Each `/ptp:plan-multiple` member SHALL be scored on its own, after beat 2 returns and before the first member starts.  For members this SHALL take precedence over any rule that resolves a target once, before any spawn.  Beat 2 SHALL NOT return a target.

#### Scenario: The guard cannot hide the scored text

- **WHEN** `/ptp:plan` runs on `master` and the decision source is an uncommitted `brainstorm.md`
- **THEN** that file is scored before the guard stashes the working tree

#### Scenario: Two members of one split run at different targets

- **WHEN** `models.plan` is unset, one slice scores `sonnet.high` and its sibling scores `opus.xhigh`
- **THEN** each member runs at its own score, and beat 2 ran at `opus.high`

## MODIFIED Requirements

### Requirement: The built-in plan target applies without a valid entry

When no layer holds a valid `models.plan`, the plan target SHALL be the built-in plan target.  Unless `main` is `codex`, it SHALL be the planning-stage score, between `sonnet.high` and `opus.xhigh`.

#### Scenario: No entry keeps opus.high

- **WHEN** no layer sets `models.plan`, `/ptp:plan` runs, and the scored text leaves the reach unclear
- **THEN** it runs at `opus.high`, after a printed target line whose source is the score

#### Scenario: An invalid entry falls through

- **WHEN** the only `models.plan` value is `opus`
- **THEN** the run of `/ptp:plan` is scored and the command does not stop
