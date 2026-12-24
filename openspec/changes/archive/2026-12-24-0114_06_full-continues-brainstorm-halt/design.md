## Decisions

**The gate stays a list of allowed outcomes.**  The two green states give `passed`, the two size halts give `continued`, and the skip check gives `skipped`.  Everything else is `STOP`, so an unknown or future state still stops the run.

**`continued` is its own status.**  Reusing `passed` would hide that the brainstorm did not converge.

**The findings travel as an explicit input.**  Phase A step 1 takes the list from the relayed `ptp-brainstorm-full` outcome and passes it unchanged through the open-findings input of `/ptp:plan-multiple`.  It never adds them to the request text and never writes them to a file.

**The findings belong to the whole brainstorm.**  No slice exists yet, so each slice of the first decomposition starts with the full list, by the `0114_04` rule for findings passed to that decomposition.  Each finding is tagged with Phase 0's change id, which a re-cut slice's `Also passed` line then names.

## Interfaces

| Phase 0 outcome | Input to `/ptp:plan-multiple` | Line in the Phase 0 section |
|---|---|---|
| size halt, findings listed | the list | `Open findings:`, then one line per finding |
| size halt, empty list or `None` | none | `Open findings: none` |
| size halt, no list or `unknown` | none | `Open findings: unknown` |

On `ARTIFACT BUDGET EXCEEDED` the section also prints `Second reviewer never ran: Phase 1 halted on the artifact budget.`

On `continued` the report leaves out the next-step recommendation of `ptp-brainstorm-full`, because Phase A runs that split itself.

## Failure behavior

A Phase A failure after `continued` STOPs as it does after `passed`, and that report still renders the Phase 0 section.
