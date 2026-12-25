## Interface

```
node scripts/ptp-stage-record.js tally          < input.json   # prints reviewTally as one JSON line
node scripts/ptp-stage-record.js tally --table  < input.json   # prints the caption and the table
```

```json
{
  "change": "0118_04_script-review-tally",
  "terminalState": "PHASE 2 ITERATION CAP REACHED",
  "entries": [
    { "reviewer": "ptp",
      "iterations": [{ "found": 3, "droppedManual": 0, "belowThreshold": 1, "rejected": 0, "accepted": 2 }],
      "fixed": 2, "capped": 0 },
    { "reviewTally": { "codex": { "cycles": 1, "found": 1, "droppedManual": 0, "belowThreshold": 0, "rejected": 0, "accepted": 1, "fixed": 0, "capped": 1 } } }
  ]
}
```

An entry has exactly one of four forms:

| Form | Fields | Used for |
|---|---|---|
| own counts | `reviewer`, `iterations`, `fixed`, `capped` | the loop at its terminal state, and `agents/ptp-review.md` for each of its two phases |
| returned | `reviewTally` | a phase return, a member's return, a stage marker, or a recheck's counts |
| skipped | `reviewer`, `skipped` (the reason) | a configured phase that never ran |
| unknown | `reviewer`, `unknown: true` | a phase that ran, or may have run, and returned no tally |

`change` and `terminalState` are needed only with `--table`.  A caller that holds only an aggregate takes the terminal state and any skipped entry from the same source: the returned terminal state, or a marker's `gateState`.  When Codex plays main and Phase 1 caps, the record puts the printed `codex` counts under `ptp`, unchanged (`0118_03`).

## Rules

- `cycles` of an own-counts entry is the length of `iterations`.
- Rows and data keys follow the order in which each reviewer first appears.
- Entries with different reviewers never touch each other's counts.  Entries with the same reviewer are added counter by counter, and a skipped one among them is ignored.  Only a recheck repeats a reviewer.
- A count is known only when it is a non-negative integer.  Anything else, a missing field included, is unknown.  Adding an unknown count gives unknown.
- An unknown entry makes all eight counters of its reviewer unknown.
- The check of the sum runs per iteration for own counts and per reviewer for a returned tally, and only when all five counts are known.

## Output and exit codes

| Case | Data call | `--table` call |
|---|---|---|
| every count known | JSON line, exit 0 | table, exit 0 |
| an unknown count, or no reviewer ran | reason on stderr, exit 1 | table with `unknown`, or `None` for no entries, exit 0 |
| counts do not add up | JSON line, notice on stderr, exit 0 | table, notice on stderr, exit 0 |
| bad input | reason on stderr, exit 1 | the same |

Bad input is: text that is not a JSON object, no `entries` list, an entry of no form or of two, a reviewer other than `ptp` or `codex`, or no `change` or `terminalState` with `--table`.  An unknown flag exits 2, as for `write`.  A failing call prints nothing on stdout, and its one-line reason on stderr after any notice.

A notice has this form: `tally notice: ptp iteration 2: found 6, but the four outcomes add up to 5`.

A `|` in a cell is escaped and a line break in a cell becomes a space.

## Decisions

**A mismatch is a notice, not a failure.**  The caller recounts its own iteration, corrects a slip and runs the call again.  When the counts were returned by someone else, or still disagree, it repeats the notice in its report (`agents/ptp-review.md`: in `notes`) and keeps the output.

**The data call fails on an unknown count, and the table call does not.**  The table has a cell text for unknown.  A record has none, so the caller must omit `reviewTally`.

**A failed table call has a fixed replacement.**  The report prints the reason and the line `Review tally: unknown`, which `ptp-brainstorm-full` and `ptp-prompt-full` already use for a missing tally.

**A recheck without counts.**  `narrow-recheck.md` keeps today's rule that the whole slice is unknown.  The caller sends one unknown entry for each reviewer that ran, and a skipped entry stays skipped.

**One owner per fact.**

| Fact | Owner |
|---|---|
| table format | the `review-tally-format` spec and the script |
| the calls, the four entry forms, failure handling | `references/review-tally-table.md` |
| meaning of each counter, the cycle, the `fixed` lifecycle | `references/review-cycle-tally.md` |
| which phase gives which entry | `SKILL.md` § *Combined review tally* |

Callers cite these.

**The headings `## Review cycle tally` and `### Combined review tally`, and the note *omit, never fabricate*, stay in `SKILL.md`.**  Other files cite them by name.

## Encoding

Terminal states hold an em dash.  Windows PowerShell can turn it into `?` when it pipes text.  The reference therefore shows a Bash heredoc with a quoted delimiter, and tells a PowerShell caller to write non-ASCII characters as `\uXXXX`.

## Checks

| Id in `behavior-tests.md` | File | Rule |
|---|---|---|
| `tally-before-size-check` | `SKILL.md` | requires, inside step (h), "record this iteration's five counts" before "Size measurement" |
| `tally-script-call` | `SKILL.md` | requires `ptp-stage-record.js tally` |
| `tally-table-call` | `review-tally-table.md` | requires `tally --table` |
| `tally-table-no-format` | `review-tally-table.md` | forbids `right-aligned` |
| `tally-no-hand-sum` | `review-cycle-tally.md` | forbids `by addition` |
