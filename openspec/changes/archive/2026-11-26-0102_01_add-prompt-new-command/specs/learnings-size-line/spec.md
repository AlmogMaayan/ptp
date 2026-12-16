## MODIFIED Requirements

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

