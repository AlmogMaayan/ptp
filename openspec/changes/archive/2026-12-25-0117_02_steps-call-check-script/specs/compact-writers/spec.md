## MODIFIED Requirements

### Requirement: The compactness linter runs in the plan write path as a reporting check

`commands/plan.md` SHALL run the compactness linter published by the `compact-artifact-contract` capability
over the change id, in one `scripts/ptp-check.js` run with `npx -y openspec validate <id> --strict`, **after every artifact the run
writes — `effort.md` included — is on disk**, and SHALL carry its findings into the terminal report. Linting
before the last artifact is written SHALL NOT satisfy this requirement: on a new change it would grade an
incomplete set, and on a re-plan it would grade the previous contract's `effort.md`.

The linter SHALL be a **reporting** check only and SHALL NOT rewrite any artifact. Only a keyed overrun it
reports SHALL bind the run; no other finding SHALL block the STOP or abort planning. When the check gives no lint result,
`/ptp:plan` SHALL say so in one line and continue.

`/ptp:plan` SHALL call the check as the `compactness-linter` capability defines it, and no brainstorm command SHALL run the linter — a brainstorm
precedes any OpenSpec artifact.

#### Scenario: Linter findings are reported without blocking

- **WHEN** the linter reports that an artifact exceeds its soft word budget
- **THEN** `/ptp:plan` includes the finding in its terminal report, still reports the validation result, and
  still ends with `/ptp:apply <change-id>` as the next command

#### Scenario: A missing linter does not abort planning

- **WHEN** the linter cannot be invoked
- **THEN** `/ptp:plan` reports that in one line and completes normally, having written every artifact

#### Scenario: The linter sees the effort.md the run just wrote

- **WHEN** `/ptp:plan` re-plans a change whose folder still holds a two-part `effort.md` from the previous
  contract
- **THEN** the run overwrites `effort.md` to its one-line shape **before** invoking the linter, so the linter
  grades the one-line file and never reports the superseded one

#### Scenario: A keyed overrun is trimmed and checked again

- **WHEN** the linter reports `tasks.md` over its keyed budget
- **THEN** `/ptp:plan` removes text and runs the whole check again, or returns `NEEDS SPLIT`

#### Scenario: A legacy change shows sizes that bind nothing

- **WHEN** the linter skips a legacy change and a word-count row shows `design.md` over its budget
- **THEN** `/ptp:plan` trims nothing because of that row

#### Scenario: A check without a validation result is not a pass

- **WHEN** the check output has no validation result
- **THEN** `/ptp:plan` runs `npx -y openspec validate <id> --strict` directly, and saves `stages/plan-run.json` only when that passes on the final text
