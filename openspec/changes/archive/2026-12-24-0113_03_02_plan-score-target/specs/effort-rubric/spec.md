## ADDED Requirements

### Requirement: The plan stage scores the run's decision source

For the plan stage of the *Planning-stage rubric*, the scored text SHALL be the `brainstorm.md` that *Preconditions* of `commands/plan.md` makes the run's decision source, wherever it sits.  Without one, a `/ptp:plan-multiple` member SHALL be scored on its slice's scope and dependency notes, and any other run on the brainstorm stage's text.

For a story id, the epic container's `brainstorm.md` SHALL NOT be scored.  The floor SHALL be `sonnet.high`.

#### Scenario: A brainstormed story is scored on its own file

- **WHEN** `/ptp:plan 0120_02_x` runs and that folder holds `brainstorm.md`
- **THEN** that file is the scored text

#### Scenario: A file moved by a re-cut is scored

- **WHEN** a re-cut moved the parent's `brainstorm.md` into the first child's folder
- **THEN** the first child's member is scored on that file

#### Scenario: A container id is scored on the container's file

- **WHEN** `/ptp:plan 0120_00_x` runs and that container holds `brainstorm.md`
- **THEN** the container's file is scored in place

#### Scenario: A general brainstorm is scored before the copy

- **WHEN** the run would copy a file from `openspec/brainstorms/` as its decision source
- **THEN** that general file is the scored text

#### Scenario: A split member is scored on its slice

- **WHEN** a member's folder holds no `brainstorm.md` and the epic container does
- **THEN** the slice's scope and dependency notes are scored, and the container's file is not

#### Scenario: A run with nothing to plan from uses the brainstorm inputs

- **WHEN** `/ptp:plan` gets a raw request and no decision source exists
- **THEN** the token-stripped request is scored, with any `prompt.md` and `analysis.md` the epic-level lookup finds
