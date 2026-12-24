## ADDED Requirements

### Requirement: The brainstorm stage scores the slice or the request

For the brainstorm stage of the *Planning-stage rubric*, the scored text SHALL be a decompose slice's scope and dependency notes, else the token-stripped request plus the `prompt.md` and `analysis.md` that the epic-level file lookup finds.  A `brainstorm.md` SHALL NOT be scored, an epic container's included.  The floor SHALL be `sonnet.high`.

#### Scenario: A small settled task lands on the floor

- **WHEN** the request is a low-risk change in one place with nothing left to decide
- **THEN** the score is `sonnet.high`

#### Scenario: A story id does not score its epic's brainstorm

- **WHEN** `/ptp:brainstorm 0091_02_add-import` runs with no request text, and the epic container holds only `brainstorm.md`
- **THEN** that file is not scored, the signals are unclear, and the score is `opus.high`

#### Scenario: Container context files are scored

- **WHEN** a story id is given and only its epic container holds `prompt.md`
- **THEN** that `prompt.md` is scored together with the request
