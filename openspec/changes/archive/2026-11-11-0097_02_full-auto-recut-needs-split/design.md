## Decisions

- **One step, two triggers.**  The step-3 block becomes *Auto re-cut* with a planner trigger (`NEEDS SPLIT`, always on) and a budget trigger (the key, as today).  Step 1 and step 3 both call that one block, so the splice rule, the caps, the report and the serial decision rule exist once.

- **Where the planner trigger runs.**  In step 1, after `plan-multiple`'s report, and again inside any later re-cut whose report names a `NEEDS SPLIT` child.  So a budget re-cut in step 3 re-cuts its `NEEDS SPLIT` children before those children are plan-reviewed.

- **Walk order.**  Phase A walks the slice set in ascending change id order and re-cuts each `NEEDS SPLIT` slice it meets.  A child id such as `0099_02_01` sorts after `0099_02` and before `0099_03`, so the walk reaches a fresh child before the next original slice.  This is depth-first per lineage without any extra bookkeeping.

- **Cap accounting.**  Depth is per lineage and counts re-cuts by either trigger.  A slice from the first decomposition is depth 0.  `originalCount` is the first decomposition's slice count, standing `NEEDS SPLIT` slices included.  `currentTotal` counts every slice in the set.  A fallback re-cut that plans one change adds nothing to the total.

- **No id twice.**  Phase A keeps the set of ids it has re-cut.  An id in that set is never handed to `/ptp:plan-multiple` again, whatever the trigger.  This also stops a budget re-cut of a slice whose planner-trigger re-cut fell back to one plan.

- **Folderless guard.**  Before invoking, Phase A checks that `openspec/changes/<id>/` exists, or that the id meets `0097_01`'s folderless re-cut reading: an active `XXXX_00_*` container and no archived change of that id.  Otherwise `/ptp:plan-multiple` would read the id as a fresh request and allocate a new epic (`commands/plan-multiple.md:38`).

- **Dependencies.**  The slice set takes each child's dependencies and every sibling repoint from the re-cut's step-6 report (`commands/plan-multiple.md:317`).  Step 3's recheck walk reads those edges.

- **Fail-fast stop.**  The first lineage stop ends step 1.  The report then lists every slice still standing as `NEEDS SPLIT`, with its children verbatim and the manual command.  This keeps the serial path's fail-fast shape (`skills/ptp-full/SKILL.md:114`).

## Invariants

- `review.autoRecutOnBudgetExceeded` is never read by the planner trigger.  With the key `false`, a budget halt still stops the run, even on a re-cut child.

- Phase B still receives only Phase A's final set (`skills/ptp-full/SKILL.md:210`).

## Cross-slice dependency

The planner trigger can hand `/ptp:plan-multiple` a story id with no folder.  Only `0097_01` makes re-cut mode accept that id, so this slice is applied after it.  `0097_01` ships `0.29.0` and this slice ships `0.30.0`.
