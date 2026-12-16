## ADDED Requirements

### Requirement: ptp-learn owns the learning-mode key

`skills/ptp-learn/SKILL.md` SHALL own the top-level `learning-mode` key.  Its values SHALL be `off`, `learn-only`, `learn-and-suggest` and `learn-and-use`, matched exactly, with default `off`.

`off` SHALL mean nothing is recorded and nothing is read back.  `learn-only` SHALL permit recording and no read-back.  `learn-and-suggest` SHALL permit recording and a read-back that shows a matching insight beside the run's own default without applying it.  `learn-and-use` SHALL permit recording and a read-back that adopts a matching insight as the default, named so the user can override it.  Switching to `off` SHALL delete no file.

The key SHALL resolve through the layered configuration contract of `ptp-workspace`.  A value that is not one of the four exact strings SHALL skip that layer for this key only.  `off` SHALL apply only when no layer holds a valid value.  Resolution SHALL never fail a command.

`skills/ptp-workspace/SKILL.md`'s key-owner list SHALL name `learning-mode` with `ptp-learn`.

#### Scenario: No layer sets the key

- **WHEN** no configuration layer carries `learning-mode`
- **THEN** the mode resolves to `off` with layer `default`

#### Scenario: A typo in a later layer keeps the earlier value

- **WHEN** the global layer sets `learn-only` and the workspace layer sets `Learn-Only`
- **THEN** the mode resolves to `learn-only` with layer `global`

#### Scenario: A typo alone leaves learning off

- **WHEN** the only layer carrying the key sets it to `true`
- **THEN** the mode resolves to `off` with layer `default`, and the script exits 0

### Requirement: The learnings files have fixed locations

The project file SHALL be `<root>/.claude/ptp/learnings.md`.  `<root>` SHALL be the workspace root the caller passes.  With none passed, it SHALL be the workspace root found by the `ptp-workspace` walk, then the git root, then the working directory.

The git-root and working-directory cases SHALL be reported as fallbacks named `repo` and `cwd`.  A workspace root that equals the git root SHALL NOT be reported as a fallback.

The config file under the same `<root>` SHALL be one of the layers that resolve `learning-mode`.

The user file SHALL be `<home>/.claude/ptp/learnings.md`, where `PTP_HOME_DIR` overrides the home folder.

#### Scenario: A passed workspace root

- **WHEN** the script runs with `--workspace <root>`
- **THEN** the project path is `<root>/.claude/ptp/learnings.md` with no fallback, and `<root>`'s config layer decides the mode

#### Scenario: No workspace inside a git repository

- **WHEN** the script runs without `--workspace` inside a git repository holding no `openspec/` directory on the walk
- **THEN** the project path is under the git root and the fallback is `repo`

#### Scenario: Outside any git repository

- **WHEN** the script runs without `--workspace` and no `.git` entry exists above the working directory
- **THEN** the project path is under the working directory and the fallback is `cwd`

#### Scenario: The home override

- **WHEN** `PTP_HOME_DIR` is set
- **THEN** the user path is under `PTP_HOME_DIR`

### Requirement: Same-file detection

The script SHALL report `sameFile` true when the project path and the user path name one file.  It SHALL follow symbolic links on the existing part of each path.  It SHALL compare case-insensitively on Windows.  It SHALL work when the file does not exist yet.

#### Scenario: The workspace root is the home folder

- **WHEN** the passed workspace root is the folder `PTP_HOME_DIR` names
- **THEN** `sameFile` is true

#### Scenario: Two distinct files

- **WHEN** the workspace root and the home folder differ and neither links to the other
- **THEN** `sameFile` is false

### Requirement: The learnings resolver script

`scripts/ptp-learn.js` SHALL accept zero or one `--workspace <root>` pair, or `--self-test` alone.  A successful resolution run SHALL print one JSON object holding `mode`, `modeLayer`, `project.path`, `project.fallback`, `user.path` and `sameFile`, and exit 0.

The flags `--append`, `--size` and `--list-insights` SHALL be reserved as operation selectors.  Until a change implements one, it SHALL be an unknown argument.

An unknown argument, a missing or repeated `--workspace` value, or a `--workspace` path that is not an existing directory SHALL exit 2 with empty stdout.

`scripts/ptp-test.js` SHALL run `node scripts/ptp-learn.js --self-test` as a step named `learn-self-test`.

#### Scenario: A usage error

- **WHEN** the script runs with `--workspace` naming a missing directory
- **THEN** it exits 2 and stdout is empty

#### Scenario: A reserved operation is not yet implemented

- **WHEN** the script runs with `--size`
- **THEN** it exits 2 and stdout is empty

#### Scenario: The suite runs the self-test

- **WHEN** `node scripts/ptp-test.js --list` runs
- **THEN** its output includes `learn-self-test`
