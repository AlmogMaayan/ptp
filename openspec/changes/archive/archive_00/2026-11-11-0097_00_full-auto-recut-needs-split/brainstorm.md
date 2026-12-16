## Decision

Phase A step 1 of `skills/ptp-full/SKILL.md` stops when a slice's own `/ptp:plan` returns `NEEDS SPLIT` (line 107, hard rule line 265).  It will instead run `/ptp:plan-multiple <that-slice-id>` in re-cut mode itself, splice the children into the slice set, and carry on to plan review and apply.

This is always on, with no config key.

It reuses the existing auto re-cut step (lines 121-195) as a second trigger, under the same two recursion caps, so endless re-cutting stays impossible.

Details the plan must keep:

- **Where it runs.** In step 1, before any plan review.  Slices are handled one at a time in ascending id order, as line 188 already requires.  The re-cut gets the same resolved `parallel` posture.
- **One cap budget for both triggers.** Depth cap 2 per lineage and the growth cap `max(originalCount*3, originalCount+2)` count every re-cut, whichever trigger caused it.  A child that returns `NEEDS SPLIT` is re-cut again under those caps.  Today it stops at once (lines 150-152); that rule goes away.
- **No id is re-cut twice.** If the re-cut falls back to one `/ptp:plan` and that plan returns `NEEDS SPLIT` again, the lineage stops.
- **`/ptp:full-plan` behaves the same.** Phase A is one shared flow (line 81), and `ptp-backlog-run` `phase:plan` runs it inline.
- **What still stops.** A cap hit.  A refused, failed or cross-reference-unverified member, in the first decomposition or in a re-cut.  The "implementation already started" stop in `commands/plan-multiple.md` step 1.  Both iteration caps.  A budget halt while `review.autoRecutOnBudgetExceeded` is `false`.  Each stop keeps today's report.
- **A slice with no folder is still re-cut.** A story planned from the container brainstorm is born with its first artifact (`commands/plan.md:33`), so its `NEEDS SPLIT` leaves no folder, and `/ptp:plan-multiple` would take the id as a fresh request (`commands/plan-multiple.md:38`).  Re-cut mode will accept a full story id with no folder when its epic container exists.  It reads the container's files in place as input and moves nothing.
- **Report.** The existing "Auto re-cut slices" bullet (line 246) also names which trigger fired.
- **Text to update.** `skills/ptp-full/SKILL.md`, `openspec/specs/full-plan/spec.md` (lines 415-417, 440-442, scenarios at 507 and 530), the "recommends the re-cut" scenario at `openspec/specs/ptp-writing-plans/spec.md:26-30`, the folderless rule in `commands/plan-multiple.md` and `openspec/specs/plan-multiple/spec.md`, `README.md`, and the wording at `skills/ptp-backlog-run/SKILL.md:257` and `openspec/specs/backlog-run/spec.md:564`.  A `NEEDS SPLIT` that a cap left unresolved is still non-convergence there.

## Alternatives

- Gate it behind `review.autoRecutOnBudgetExceeded`, or a new key — rejected: the key defaults to `false` (`skills/ptp-full/SKILL.md:46`), so the user would still get the stop they asked to remove.  A new key adds config surface for a behaviour nobody wants off.
- Make `/ptp:plan-multiple` re-cut its own `NEEDS SPLIT` members — rejected: it changes every direct `/ptp:plan-multiple` run, which the request does not cover.  It also puts the caps in a second owner.
- Change `/ptp:full` only and leave `/ptp:full-plan` stopping — rejected: it splits Phase A into two flows and leaves `backlog-run phase:plan` blocked on the same case.
- Also make the budget-halt re-cut unconditional and delete its key — rejected: larger blast radius (`skills/ptp-config/SKILL.md`, `openspec/specs/config/spec.md`), and the request names only `NEEDS SPLIT`.

## Assumptions

- "Under ptp:full" covers `/ptp:full-plan` and `ptp-backlog-run`, because they run the same Phase A — `commands/full-plan.md:12`, `skills/ptp-backlog-run/SKILL.md:247`.
- The cap values stay as they are.  A cap stop is acceptable to the user, since the only other choice is unbounded re-cutting.
- Direct `/ptp:plan` and `/ptp:plan-multiple` keep recommending the re-cut and do not chain it — `commands/plan.md:163`, `commands/plan-multiple.md:308`.
- `review.autoRecutOnBudgetExceeded` keeps its default and its meaning.  Its "governs only the budget halt" wording stays true — `skills/ptp-config/SKILL.md:582`.
- Re-cut mode needs only the folderless rule.  It already accepts a `NEEDS SPLIT` parent and reports children, moved files and repointed dependencies — `commands/plan-multiple.md:60`, `:329`.
- No script or test reads `NEEDS SPLIT`; a grep of `*.js` and `*.json` found none.  The change is skill, command, spec and README text only.
