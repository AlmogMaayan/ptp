> Loaded from skills/ptp-review-loop/SKILL.md when: producing or printing a review-cycle tally.
## The `tally` call

`scripts/ptp-stage-record.js` adds and merges the review counts and draws the tally table. The
`review-tally-format` spec owns the table format. Never add counts, or draw or complete a table,
yourself: relay the output unchanged.

One input serves both calls:

```bash
node scripts/ptp-stage-record.js tally <<'JSON'
{ "change": "<change id>", "terminalState": "<the run's own literal>", "entries": [
  { "reviewer": "ptp", "iterations": [ { "found": 3, "droppedManual": 0, "belowThreshold": 1, "rejected": 0, "accepted": 2 } ], "fixed": 2, "capped": 0 },
  { "reviewer": "codex", "skipped": "mode=off" }
] }
JSON
```

- **Data call**, as shown: prints the `reviewTally` object as one JSON line.
- **Table call**, `tally --table`: prints the caption and the table. Only this call needs `change` and
  `terminalState`. `change` is the change id, or `prompt` for a `kind = prompt` run. `terminalState` is
  the producing run's literal, verbatim.

The script is named relative to the ptp checkout; a Codex work prompt carries its absolute path. The call
writes no file.

## Entry forms

`entries` holds every reviewer the run was configured to run. Each entry has exactly one form:

| Form | Fields | Used for |
|---|---|---|
| own counts | `reviewer`, `iterations`, `fixed`, `capped` | a loop's own run: one item in `iterations` per completed iteration |
| returned | `reviewTally` | a tally returned by a phase or member, read from a stage marker, or a recheck's counts |
| skipped | `reviewer`, `skipped` (the run's own reason) | a configured phase that never ran |
| unknown | `reviewer`, `unknown: true` | a phase that ran, or may have run, and returned no tally |

`reviewer` is `ptp` or `codex`; pass a stored tally's legacy key `superpowers` as `ptp`. Pass a returned
tally verbatim. Leave a count you do not know out, or pass `null`, never `0`. Entries that name the same
reviewer are added together, so repeat a reviewer only for a recheck.

A caller that holds only an aggregate takes the terminal state and any skipped entry from the same
source: the returned terminal state, or a marker's `gateState`.

## A notice

When counts do not add up, the call still succeeds and prints a line such as
`tally notice: ptp iteration 2: found 6, but the four outcomes add up to 5` on stderr. Recount your own
iteration, correct a slip and run the call again. When someone else returned the counts, or they still
disagree, keep the output and repeat the notice in the report.

## A failed call

A call that exits non-zero prints its reason on stderr and nothing else. It changes no terminal state.

- **Data call:** omit `reviewTally` and report the reason, per `SKILL.md`'s *omit, never fabricate* note.
  An unknown count, or no reviewer that ran, fails this call and not the table call.
- **Table call:** print the reason and the line `Review tally: unknown` in the table's place.

## Encoding

Terminal states hold an em dash, so use a Bash heredoc with a quoted delimiter, as above. Windows
PowerShell can turn a piped em dash into `?`: from PowerShell, write each non-ASCII character as its JSON
escape, `\u2014` for the em dash.
