## MODIFIED Requirements

### Requirement: The learnings resolver script

`scripts/ptp-learn.js` SHALL accept zero or one `--workspace <root>` pair plus at most one implemented operation selector, or `--self-test` alone.  A successful resolution run without an operation selector SHALL print one JSON object holding `mode`, `modeLayer`, `project.path`, `project.fallback`, `user.path` and `sameFile`, and exit 0.

The flags `--append`, `--size` and `--list-insights` SHALL be reserved as operation selectors.  Until a change implements one, it SHALL be an unknown argument.

`--append` SHALL be implemented as *The append writes both copies from one input* defines, and `--size` as *The `--size` operation counts both learnings files read-only* defines; `--list-insights` is not.

An unknown argument, a missing or repeated `--workspace` value, or a `--workspace` path that is not an existing directory SHALL exit 2 with empty stdout.

`scripts/ptp-test.js` SHALL run `node scripts/ptp-learn.js --self-test` as a step named `learn-self-test`.

#### Scenario: A usage error

- **WHEN** the script runs with `--workspace` naming a missing directory
- **THEN** it exits 2 and stdout is empty

#### Scenario: A reserved operation is not yet implemented

- **WHEN** the script runs with `--list-insights`
- **THEN** it exits 2 and stdout is empty

#### Scenario: The suite runs the self-test

- **WHEN** `node scripts/ptp-test.js --list` runs
- **THEN** its output includes `learn-self-test`

## ADDED Requirements

### Requirement: The `--size` operation counts both learnings files read-only

When `learning-mode` resolves to `off`, `--size` SHALL print nothing and exit 0.  Otherwise it SHALL print one line, `learnings — project: <n> issues, <m> lines · user: <n> issues, <m> lines`, and exit 0.

Issues SHALL be the lines that match `LESSON_HEADING_RE`, the pattern *Lessons use one append-only Markdown format* exports.  Lines SHALL be physical lines, blank lines included, with a final newline adding none.

A missing file SHALL show `0 issues, 0 lines (no file yet)` in its slot.  An unreadable path SHALL show `unreadable` in its slot.  When both paths are the same file, the line SHALL show one shared figure.  The operation SHALL NOT create, write or delete any file or folder.

#### Scenario: Default config prints nothing

- **WHEN** no config layer sets a valid `learning-mode`
- **THEN** `--size` prints nothing and exits 0

#### Scenario: Two files are counted

- **WHEN** the mode is `learn-only` and the project file holds 2 lessons in 20 lines and the user file holds 3 lessons in 31 lines
- **THEN** it prints `learnings — project: 2 issues, 20 lines · user: 3 issues, 31 lines`

#### Scenario: A missing file is reported, not created

- **WHEN** the mode is not `off` and the project file does not exist
- **THEN** the project slot reads `0 issues, 0 lines (no file yet)` and no file or folder is created

#### Scenario: Both copies are the same file

- **WHEN** the project path and the user path resolve to the same file
- **THEN** it prints `learnings — project + user (same file): <n> issues, <m> lines`

#### Scenario: A heading-like line inside a lesson is not an issue

- **WHEN** one lesson is appended whose Response contains a line that looks like a heading
- **THEN** the count shows `1 issues`
