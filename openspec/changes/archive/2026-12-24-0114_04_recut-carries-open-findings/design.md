## Decisions

**One list per slice, copied down.**  Phase A keeps an open-findings list for each slice id.  A first-decomposition slice starts with any findings passed to that decomposition, else empty.  Each finding is tagged with the change id whose review found it, a brainstorm review included.  A budget halt adds the open findings of the outcome the gate read (the recheck's, if one ran).  On a split, each child starts with its own copy of the parent's list.

**The hand-over depends on the list, not on the trigger.**  Every re-cut call, before or after plan review, passes a non-empty list and omits the input for an empty one.

**Nothing removes a finding from a list.**  A later planner can confirm that one is already settled.  Rejected: matching against later reviews, which needs keys that hold across documents.

**A missing list never blocks a re-cut.**  If the outcome carries no findings list, or shows it as `unknown`, the slice's list gets nothing new and the re-cut still runs.

**The report lists each finding under the slice whose review found it.**  An entry whose re-cut also passed inherited findings names the ancestor ids from their tags, not their text.

## Report lines

Both places use the first four lines for a budget-halted slice.  The last is for any *Auto re-cut slices* entry, whatever its trigger:

| Case | Line |
|---|---|
| findings in the outcome | `Open findings:`, then each finding as the outcome gave it |
| outcome says there are none | `Open findings: none` |
| no list, or `unknown` | `Open findings: unknown` |
| outcome says so | `Second reviewer never ran: Phase 1 halted on the artifact budget.` |
| inherited findings passed | `Also passed: open findings of <ancestor ids>` |

The plan-convergence STOP prints them for every budget-halted slice it names, whatever the key's value.  A re-cut that failed and stopped the run still gets its *Auto re-cut slices* entry with these lines, because the parent folder may already be gone.

## Invariants

- The lists live in the session only.  No file or stage record holds them.
- No gate, guard or cap reads a list.
- An iteration-cap outcome adds nothing to a list, and its STOP entry gets none of these lines.
