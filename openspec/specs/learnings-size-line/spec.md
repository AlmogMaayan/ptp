# learnings-size-line Specification

## Purpose
TBD - created by archiving change 0101_03_learnings-size-line. Update Purpose after archive.

## Requirements

### Requirement: The size line closes the invoked command's final report

`skills/ptp-learn/SKILL.md` SHALL hold a `## Size line` section that owns this rule.  Only the outer session of the command the user invoked SHALL print the size line, as the last line of its final report, after any learnings write that command made.  This SHALL hold on every outcome that reaches a report.  No command run inline by another, subagent, Codex run or workflow agent SHALL print it.

For `/ptp:prompt`, `/ptp:prompt-fix` and `/ptp:prompt-new`, it SHALL follow the confirm-or-correct question when the turn asks one.

When `node scripts/ptp-learn.js --size` prints nothing, exits non-zero, or cannot run, the outer session SHALL print no size line and no hint line.

The line SHALL be a trailer.  A requirement that fixes a command report's shape, first or last line, or line count SHALL govern the report without the trailer.

#### Scenario: A nested command stays quiet

- **WHEN** the user invokes `/ptp:archive-and-deploy` with the mode not `off`, and it runs `/ptp:archive` steps inline
- **THEN** only `/ptp:archive-and-deploy`'s final report ends with the size line

#### Scenario: The prompt question comes first

- **WHEN** the user invokes `/ptp:prompt` with the mode not `off`
- **THEN** the confirm-or-correct question comes before the size line, and the size line is last

#### Scenario: The effort single line keeps its contract

- **WHEN** the user invokes `/ptp:effort` with the mode not `off`
- **THEN** the report is the line `effort: <model>.<effort>` followed by the size line as a trailer

#### Scenario: A script failure prints nothing

- **WHEN** the `--size` call exits non-zero
- **THEN** the report carries no size line and the command's outcome is unchanged

### Requirement: Every command file carries the size-line sentence

Every `commands/*.md` file SHALL contain exactly one line that reads `` If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report. `` after trimming.  In a file with a `## Report` section, that line SHALL be inside that section.

#### Scenario: An ordinary command

- **WHEN** a command file has a `## Report` section
- **THEN** the sentence appears exactly once, inside that section

### Requirement: A marker check enforces the sentence

`scripts/check-learnings-size-line.js` SHALL scan `commands/*.md` and exit 1 when a file lacks the sentence, carries it twice, or carries it outside its `## Report` section.  It SHALL exit 1 when it finds no command file, or when `skills/ptp-learn/SKILL.md` has no `## Size line` heading.  It SHALL exit 0 otherwise.  It SHALL have a `--self-test` mode with one fixture per rule.  `scripts/ptp-test.js` SHALL run both the scan and the self-test as steps.

#### Scenario: A new command without the sentence fails

- **WHEN** a command file is added without the sentence
- **THEN** the check names that file with `missing-sentence` and exits 1

#### Scenario: The suite runs the check

- **WHEN** `node scripts/ptp-test.js --list` runs
- **THEN** it lists `learnings-size-line` and `learnings-size-line-self-test`
