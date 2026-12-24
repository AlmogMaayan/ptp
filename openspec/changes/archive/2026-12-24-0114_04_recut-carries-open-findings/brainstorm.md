## Decision

When the budget trigger re-cuts a halted slice, Phase A hands that slice's open review findings to `/ptp:plan-multiple` as an explicit input, the same way it already hands over the `parallel` posture (`skills/ptp-full/SKILL.md:142-145`).

Phase A keeps one findings list per slice in the session, and a child starts with a copy of its parent's list, so a later re-cut in the same lineage still carries it.

The terminal report shows the findings, because a re-cut deletes the parent folder and the report is then the only place a user can see them.

## Alternatives

- Write the findings to a file in the change folder — rejected: it adds a stage record that nothing else needs, and the re-cut removes the parent's `stages/` folder.
- Let `/ptp:plan-multiple` read the findings from `stages/plan.json` — rejected: the marker holds counts, not findings, and the epic keeps its format unchanged.
- One list for the whole run — rejected: a planner would be told to settle findings of slices it does not own.

## Assumptions

- `0114_02` puts the open findings and the "second reviewer never ran" fact in the `review-plan-full` outcome, and `0114_03` adds the "open review findings" input — both stated by this slice's scope, not yet in the repository.
- The opus pass runs before plan review (`skills/ptp-full/SKILL.md:140`), so it passes only the findings a slice started with.  The rule names no trigger, so it needs no exception.
- `ptp-backlog-run` needs no edit, because it runs this same Phase A.
