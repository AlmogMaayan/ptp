## Decisions

**One value crosses the phase gate.**  Phase 1's loop returns the names of the documents it trimmed.  The caller passes that list unchanged as the already-trimmed input of the Phase 2 loop, under the name `ptp-review-loop` **## Inputs** gives it.

`rejected_findings`, the iteration count, the size series and everything else start fresh.

The list lives in the conversation only.  It is per change and per run, and it is never written to a stage record.

A missing list is passed as an empty one, so a loop that returned none costs at most one more trim and never blocks Phase 2.

**The loop owns what the list does.**  The callers do not measure size, trim, or decide a halt.  Phase 2 may still trim a document that Phase 1 did not.

**The size-halt outcome.**  Both callers print the same three things and return them to their own caller:

| Item | `ARTIFACT BUDGET EXCEEDED` | `PHASE 2 ARTIFACT BUDGET EXCEEDED` |
|---|---|---|
| Halt reason and any documents it names | as Phase 1's loop reports it | as Phase 2's loop reports it |
| Open findings | Phase 1's list | Phase 2's list |
| Second-reviewer line | printed | left out |

Phase 1 converged before a Phase 2 halt, so it has no open findings to add.

The findings are carried as the loop returned them.  An empty list prints `None`, and a list that was not returned prints `unknown`, so a lost list never looks like a clean one.

The line is fixed text, so a caller can relay it as is:

```
Second reviewer never ran: Phase 1 halted on the artifact budget.
```

It is printed even when `codex.mode` would have skipped the reviewer, because the halt came first.

**`ptp-brainstorm-full` relays and adds nothing.**  Its two new rows recommend `/ptp:plan-multiple <change-id>`, the same command its wrapped skill already names.
