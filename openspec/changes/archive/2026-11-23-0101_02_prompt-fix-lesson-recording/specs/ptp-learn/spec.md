## MODIFIED Requirements

### Requirement: The learnings resolver script

`scripts/ptp-learn.js` SHALL accept zero or one `--workspace <root>` pair plus at most one implemented operation selector, or `--self-test` alone.  A successful resolution run without an operation selector SHALL print one JSON object holding `mode`, `modeLayer`, `project.path`, `project.fallback`, `user.path` and `sameFile`, and exit 0.

The flags `--append`, `--size` and `--list-insights` SHALL be reserved as operation selectors.  Until a change implements one, it SHALL be an unknown argument.

`--append` SHALL be implemented as *The append writes both copies from one input* defines; `--size` and `--list-insights` are not.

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

## ADDED Requirements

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
