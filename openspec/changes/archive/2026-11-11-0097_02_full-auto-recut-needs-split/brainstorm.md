## Decision

Phase A of `skills/ptp-full/SKILL.md` re-cuts a slice whose own `/ptp:plan` returned `NEEDS SPLIT` instead of stopping (`:107`, hard rule `:265`).

The re-cut is a second trigger of the existing auto re-cut step (`:121-195`), the "planner trigger".  It is always on and reads no config key.  It runs in step 1, before any plan review, one slice at a time in ascending id order, with the resolved `parallel` posture.

Both triggers share one procedure and one cap budget: depth 2 per lineage and growth `max(originalCount*3, originalCount+2)`.  A child that returns `NEEDS SPLIT` is re-cut again under those caps, so the immediate-cap rule (`:147-152`) goes.

An id is re-cut at most once per run.  A re-cut that falls back and still returns `NEEDS SPLIT` stops its lineage.

`/ptp:full-plan` and `ptp-backlog-run` `phase:plan` get the same behavior, because both run this Phase A (`commands/full-plan.md:12`, `skills/ptp-backlog-run/SKILL.md:247`).

## Alternatives

- Process every standing `NEEDS SPLIT` slice before stopping on the first lineage stop — rejected: the serial path is fail-fast everywhere else (`skills/ptp-full/SKILL.md:114`), and the stop report already lists every slice still standing.

- Keep a separate cap budget per trigger — rejected: the epic brainstorm requires one budget, and two budgets would let a lineage grow past both caps together.

- Gate the planner trigger behind `review.autoRecutOnBudgetExceeded` — rejected by the epic brainstorm: the key defaults to `false` (`skills/ptp-full/SKILL.md:46`).

## Assumptions

- A folderless `NEEDS SPLIT` slice always has an epic container.  Only `/ptp:plan` planning from a container brainstorm leaves no folder (`commands/plan.md:33`).  Sibling `0097_01` makes re-cut mode accept that id.  As a guard, an id with neither a folder nor a container is never handed to `/ptp:plan-multiple`, which would read it as a fresh request (`commands/plan-multiple.md:38`).

- A re-cut also repoints sibling dependencies onto the last child (`commands/plan-multiple.md:317`).  Phase A takes those repointed dependencies into its slice set, so step 3's recheck walk stays correct.

- The cap values, the config key's default and meaning, and direct `/ptp:plan` and `/ptp:plan-multiple` stay unchanged (`commands/plan.md:163`, `commands/plan-multiple.md:308`).

- Version `0.29.0` belongs to `0097_01`; this slice ships `0.30.0` (orchestrator fact).

- No script reads `NEEDS SPLIT` or the edited skill text.  A grep of `scripts/*.js` found only the compact linter's budget keys.
