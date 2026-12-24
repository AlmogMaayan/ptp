## Decision

`/ptp:plan-multiple` and `/ptp:plan` get one optional explicit input: a list of open review findings, supplied beside the request like the parallel posture (`commands/plan-multiple.md:18-24`).

Every planning run gets the whole list.  Each planner resolves or rejects every finding that touches its scope, and says so in its report.

## Alternatives

- Put the findings in the request text — rejected: that text is parsed for tokens and mode (`commands/plan-multiple.md:28-40`), and re-cut mode takes only an id (`:66-71`).
- Save the list as a file in the change folder — rejected: a re-cut deletes the parent folder (`:190`), and artifacts keep no review history.
- Let the decompose run settle findings — rejected: its return is a strict block, and any extra line is a refusal (`:141-148`).
- Give each member only the findings the decompose run picked for it — rejected: that needs a new field in the slice line.

## Assumptions

- An empty list counts as no list.
- The spec that owns `/ptp:plan`'s output is `compact-writers`, which has the requirement "/ptp:plan emits the compact artifact set".  No `plan` spec exists.
- A finding that no planner settled stays open.  The report then offers no `/ptp:apply`, because code is never applied from a plan with open findings (epic `prompt.md`).
- This is a patch release: no caller supplies the input yet, so users see no change.
