## ADDED Requirements

### Requirement: The planning-stage rubric scores a run before tasks exist

`commands/effort.md` SHALL state a *Planning-stage rubric* in its own section, and no other file SHALL copy it.  It SHALL read only text that exists before the run.  It SHALL weigh subject risk, reach and how much is undecided.

An unclear signal SHALL give `opus.high`.  When every signal is clear, high subject risk together with another high signal SHALL give `opus.xhigh`.  No result SHALL be below the stage's floor or use `haiku` or `fable`.

#### Scenario: An unclear signal gives opus.high

- **WHEN** the text does not show how far the work reaches
- **THEN** the result is `opus.high`

#### Scenario: A risky and open request reaches opus.xhigh

- **WHEN** the text asks for a permission change that several features rely on, and all three signals are clear
- **THEN** the result is `opus.xhigh`

### Requirement: The prompt stage scores the request

For the prompt stage, the scored text SHALL be the token-stripped request.  On a fix turn it SHALL be the correction and the held understanding, scored as one task.  The floor SHALL be `sonnet.medium`.

#### Scenario: A small clear request gets the floor

- **WHEN** the request is a settled wording fix in one place
- **THEN** the result is `sonnet.medium`

#### Scenario: A small correction to a risky request stays high

- **WHEN** a correction renames one label, and the held understanding is a clear data migration
- **THEN** subject risk reads high, and the result is at least `opus.high`
