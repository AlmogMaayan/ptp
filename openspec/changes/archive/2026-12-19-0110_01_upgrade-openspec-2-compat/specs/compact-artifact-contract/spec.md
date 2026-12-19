## ADDED Requirements

### Requirement: The contract bounds a requirement description's length

The contract's shape rules SHALL limit each `ADDED` requirement description to at most 500 characters.

The description is the lines below the `### Requirement:` heading up to its first `####`, not counting blank lines and fenced code.

Extra detail SHALL go into scenarios or a separate requirement.

A `MODIFIED` description over the limit SHALL be no longer than the one it replaces.

The schema fork and `commands/plan.md` SHALL only point to this rule, and no linter check SHALL enforce it.

#### Scenario: A 501-character description is a defect

- **WHEN** a change adds a requirement whose description is 501 characters, not counting blank lines and fenced code
- **THEN** it violates the contract, and `openspec validate <change-id> --strict` fails on OpenSpec 1.14.1 or newer

#### Scenario: A long scenario stays legal

- **WHEN** a requirement's description is 500 characters and one of its scenarios is 900 characters
- **THEN** it satisfies the contract

#### Scenario: A MODIFIED block keeps an over-limit description at its length

- **WHEN** a `MODIFIED` block copies a 617-character description unchanged, and another `MODIFIED` block adds one sentence to it
- **THEN** the first satisfies the contract and the second violates it

#### Scenario: The derived surfaces only point to the rule

- **WHEN** both copies of `ptp-compact/schema.yaml` and `commands/plan.md` are read
- **THEN** each names `skills/ptp-artifact-contract/SKILL.md` §2 for the length rule, none states the number 500, and `scripts/ptp-compact-lint.js` has no length check
