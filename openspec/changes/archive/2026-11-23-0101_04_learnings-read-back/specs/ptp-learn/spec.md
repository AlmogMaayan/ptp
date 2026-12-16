## MODIFIED Requirements

### Requirement: The learnings resolver script

`scripts/ptp-learn.js` SHALL accept zero or one `--workspace <root>` pair plus at most one implemented operation selector, or `--self-test` alone.  A successful resolution run without an operation selector SHALL print one JSON object holding `mode`, `modeLayer`, `project.path`, `project.fallback`, `user.path` and `sameFile`, and exit 0.

The flags `--append`, `--size` and `--list-insights` SHALL be the operation selectors, and all three SHALL be implemented: `--append` as *The append writes both copies from one input* defines, `--size` as *The `--size` operation counts both learnings files read-only* defines, and `--list-insights` as the `learnings-read-back` requirement *The insight listing merges both learnings files into one block* defines.

An unknown argument, a missing or repeated `--workspace` value, or a `--workspace` path that is not an existing directory SHALL exit 2 with empty stdout.

`scripts/ptp-test.js` SHALL run `node scripts/ptp-learn.js --self-test` as a step named `learn-self-test`.

#### Scenario: A usage error

- **WHEN** the script runs with `--workspace` naming a missing directory
- **THEN** it exits 2 and stdout is empty

#### Scenario: A reserved operation is not yet implemented

- **WHEN** the script runs with `--no-such-operation`
- **THEN** it exits 2 and stdout is empty

#### Scenario: The suite runs the self-test

- **WHEN** `node scripts/ptp-test.js --list` runs
- **THEN** its output includes `learn-self-test`
