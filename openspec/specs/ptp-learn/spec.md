# ptp-learn Specification

## Purpose
TBD - created by archiving change 0101_01_learn-skill-core. Update Purpose after archive.

## Requirements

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

### Requirement: Lessons use one append-only Markdown format

A learnings file SHALL be an append-only sequence of lessons.  Each lesson SHALL begin with a heading line `## Lesson <lesson-id>` matching `^## Lesson [0-9]{8}T[0-9]{6}Z-[0-9a-f]{6}$`: a UTC time, a hyphen and 6 random hex digits.  `scripts/ptp-learn.js` SHALL export that pattern, with no flags, as `LESSON_HEADING_RE`, the one pattern every operation tests single lines with to find lesson headings.

After the heading and one blank line SHALL come field lines `- date: <YYYY-MM-DD>`, `- source: <prompt-fix|learn>`, then, on the user copy only, `- origin: <tag>` and `- scope: <general|project-specific>`, in that order.  Then SHALL come the blocks `### Reference`, `### Response` and `### Insight`, in that order, each block heading preceded and followed by one blank line.

Every content line SHALL carry a `> ` prefix, and an empty content line SHALL be `>`.  Content SHALL be normalized only by turning CRLF into LF and removing trailing line breaks.

The origin tag SHALL be the repo folder name, followed by `/<slug>` only when the workspace slug is not empty.

#### Scenario: Verbatim text survives and a pasted heading is not counted

- **WHEN** a Response with CRLF line breaks, an empty line and the line `## Lesson 20260101T000000Z-abcdef` is appended
- **THEN** the lesson holds one heading line, and stripping each `> ` or `>` prefix from its Response block gives that text with LF line breaks and no other change

#### Scenario: The heading pattern is exported

- **WHEN** another module requires `scripts/ptp-learn.js`
- **THEN** `LESSON_HEADING_RE` has that pattern as its source and no flags, and every heading the append writes matches it

### Requirement: The append writes both copies from one input

`--append <input.json>` SHALL read `source`, `reference`, `response`, `specificInsight`, `generalInsight` and `scope` from that JSON file.  A missing or repeated `--append` value, a file that is not a readable JSON object, or a missing, empty or out-of-domain field SHALL exit 2 with empty stdout before any write.

When `learning-mode` resolves to `off`, it SHALL write nothing, run no git command, print `{"written":false,"reason":"learning-mode off"}` and exit 0.

Otherwise it SHALL append, under one lesson id, the project copy with the specific insight and then the user copy with the general insight, origin and scope.  Reference and Response SHALL be identical in both.  When both paths are one file, it SHALL write one lesson in the user form.

It SHALL then run `git check-ignore -q -- <project path>` and report `ignored` on exit 0, `not-ignored` on exit 1, and `no-git` otherwise.  It SHALL never run `git add` or `git commit` and never edit `.gitignore`.

It SHALL print one JSON line carrying `written`, `lessonId`, `writes` and `git`.  A failed write SHALL exit 1 and name the failing path.

#### Scenario: Two copies share one id

- **WHEN** the append runs under `learn-only` with two distinct paths
- **THEN** each file gains one lesson with the same id, and only the user copy has `origin` and `scope` lines

#### Scenario: One file gets one general lesson

- **WHEN** both paths resolve to the same file
- **THEN** that file gains exactly one lesson, in the user form, and `writes` holds one `shared` entry

#### Scenario: Off writes nothing

- **WHEN** the append runs under `off`
- **THEN** no file is created or changed and `written` is false

#### Scenario: An ignored project copy stays local

- **WHEN** the project file sits under a git-ignored folder
- **THEN** `git` is `ignored` and no git state changes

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
