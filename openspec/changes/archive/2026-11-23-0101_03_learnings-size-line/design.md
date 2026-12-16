## Interfaces

### The sentence

Every command file carries this exact line, 19 words:

```
If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.
```

The first condition stops a command run inline by another command in the same session, for example `/ptp:archive` steps inside `/ptp:archive-and-deploy` (skills/ptp-archive-and-deploy/SKILL.md:92).  The second condition stops every subagent, Codex run and workflow agent that reads a command file.

The line is one physical paragraph, so the check matches a whole trimmed line.  The string lives once, as `SIZE_LINE_SENTENCE` in `scripts/check-learnings-size-line.js`.

### The `--size` operation

It is invoked as `node scripts/ptp-learn.js [--workspace <root>] --size`, an operation selector like 0101_02's `--append`, added by a MODIFIED delta of the `ptp-learn` requirement *The learnings resolver script*.  `--size` with `--append` or `--self-test` is a usage error.  `--size` stops being an unknown argument, so 0101_01's `usage-reserved-operation` self-test case keeps only `--list-insights`.  The `--workspace` flag is omitted when the command resolved no workspace root, so 0101_01's fallback path applies.

It reuses 0101_01's mode resolution, path resolution and same-file detection.  It never creates a file or folder.

Output, one line on stdout, exit 0:

| Case | Output |
|---|---|
| mode `off` | nothing |
| two files | `learnings — project: 12 issues, 340 lines · user: 30 issues, 810 lines` |
| one missing file | that slot reads `0 issues, 0 lines (no file yet)` |
| same file | `learnings — project + user (same file): 12 issues, 340 lines` |
| unreadable path | that slot reads `unreadable` |

Plurals stay fixed (`1 issues`), so the line has one shape.  A usage error exits 2 with a message on stderr.

**Lines** are physical lines, split on `\r?\n`.  Blank lines count, a final newline adds no line, and an empty file has 0 lines.

**Issues** are those lines that match `LESSON_HEADING_RE`, which 0101_02 exports from `scripts/ptp-learn.js`, so a CRLF heading counts.  This slice tests each line with that constant and declares no pattern of its own.  A round-trip self-test appends one lesson through 0101_02's append, including a Response line that looks like a heading, and then expects `1 issues`.

### Marker check

`scripts/check-learnings-size-line.js` follows the shape of `scripts/check-agent-types.js`.  It accepts `--root <dir>` and `--self-test`, it exits 0 or 1, and it exports `analyze` and `makeTree`.  Its rules:

- `missing-sentence`: a `commands/*.md` file has no matching line.

- `duplicate-sentence`: a file has more than one.

- `outside-report`: a file with `## Report` has the line outside that section.

- `no-commands`: the scan found no command file, so the check never passes on nothing.

- `missing-owner-section`: `skills/ptp-learn/SKILL.md` has no `## Size line` heading.

The 18 owner commands are checked for presence only, because their reporting steps share no heading.  Whether learning is off is decided at runtime, so the check does not test it.

## Decisions

### Placement rule (`skills/ptp-learn/SKILL.md` § Size line)

- The outer session runs the `--size` operation after every other part of its report, including any learnings write the command made.  It prints stdout word for word as the last line.

- This holds on every outcome that reaches a report: success, STOP, refusal, `NEEDS SPLIT` and `needs-human-action`.

- In a wrapped command, the line follows the relayed main-run result.  For `/ptp:prompt` and `/ptp:prompt-fix`, it follows the confirm-or-correct question.

- Empty stdout, a non-zero exit, or a script that cannot run prints nothing.  Without the script the mode is unknown, and printing anything could break the silence of `off`.

- The line is a trailer.  A requirement that fixes a report's shape, first or last line, or line count governs the report without the trailer.  The `/ptp:effort` single line is one example (openspec/specs/effort-rubric/spec.md:55).  Machine readers of a report are always nested callers, and nested callers never print the line.

### Sweep anchors

The sentence goes in as its own paragraph, with a blank line before and after it.

- **34 files with `## Report`:** it is the last paragraph of that section.  `## Report` is the last section in all 34, so the sentence ends the file.

- **15 owner commands:** it goes directly before the single `## Hard rules` heading, which closes their last step.

- **`commands/effort.md`:** it goes before `6. **Write**` (:91), indented three spaces, so it stays inside step 5, the on-screen report.

- **`commands/review-full.md` and `commands/review-plan-full.md`:** it goes before `### Review-convergence marker`, at the end of `### Combined summary`.

A one-off Node script kept outside the repo makes the edits.  Each anchor matches as a line prefix, and the script refuses a file whose anchor is missing or appears more than once.
