## Data flow

`skills/ptp-full/references/opus-recut.md` starts with `> Loaded from skills/ptp-full/SKILL.md when: Phase A runs the opus trigger pass between step 1 and step 2.`, then `## The opus trigger`, then these parts.

1. **When.**  The pass runs once per invocation, after step 1 has settled with no slice standing as `NEEDS SPLIT`, and before step 2.  After a step-1 STOP it never runs.  It walks the slice set in ascending change id order, one slice at a time, on both gate paths, and reads no configuration key.

2. **Offered.**  A slice is offered when line 1 of its `effort.md` is an explicit `opus` and it is not a descendant of an opus split from this invocation.

3. **Declines, checked in this order.**
   - Line 1 is missing, does not match `^(haiku|sonnet|opus)\.(low|medium|high|xhigh)$`, or is not `opus`.
   - Line 1 is `opus.xhigh`.  No other artifact is read.
   - The id is in the re-cut id set, the over-cap lock is set, the slice is at depth 2, or the real slice count has reached `max(originalCount * 3, originalCount + 2)`.
   - The epic has no `openspec/changes/XXXX_00_*/brainstorm.md`.
   - The slice's `## Build state` is `RED`, or an active change's `## Build state` names this id as its closing change.
   - No size signal can be named from `tasks.md`, the `specs/**/spec.md` files, `proposal.md` and `design.md`: more than 30 checkboxes (`- [ ]` and `- [x]`), more than 3 delta files, or broad blast radius as `commands/effort.md`'s decision table means it.

4. **The call.**  Take the snapshot (*Failure*).  Invoke `/ptp:plan-multiple <id>` with the opus re-cut input of `commands/plan-multiple.md` and the resolved `parallel` posture.  Take its step-6 report verbatim.

5. **Outcomes.**
   - A split is an ordinary re-cut under *Auto re-cut*'s "If it splits" rule.  The parent id joins the re-cut id set.  A child whose `/ptp:plan` returns `NEEDS SPLIT` is re-cut by the planner trigger under step 1's rules, its lineage STOP included.  A successfully planned child that rates `opus` or declares `RED` is kept.
   - A no-op is a decline, a fallback, the implementation-already-started STOP, or a `refused`, failed or `needs-human-action` run whose snapshot is unchanged.  It leaves the folder untouched, adds nothing to the re-cut id set, and moves to the next slice with no STOP and no manual-command recommendation.
   - Any other failure STOPs before step 2, reported as step 1 reports a failed re-cut.

## Failure

Before the call, the orchestrator lists every file and folder path under `openspec/changes/` and `openspec/brainstorms/` with its size and last-write time; an absent folder lists as empty.  If that listing cannot be taken, the slice is declined.  After a failed run it lists them again, and any difference, or a second listing that cannot be taken, counts as a change and STOPs.

## Invariants

Phase A keeps a running total `opusGrowth`, starting at 0.  Each opus split adds its child count minus 1 as it is spliced in, before any child's re-cut is checked.  For the pre-check and post-check, `currentTotal` is the real slice count minus `opusGrowth`, and `originalCount` never changes.  Its children keep the parent's depth.  A later planner-trigger or budget-trigger re-cut of one of its children counts as usual.

## Interfaces

Exact `SKILL.md` copy; put literals in backticks.

- After "Step 2 starts only when no slice in the set stands as `NEEDS SPLIT`." (`:108`): `Then the opus trigger's one pass (*Auto re-cut*) runs, and only then step 2.`
- `:124-125`: "two triggers" and "Two triggers" become "three triggers" and "Three triggers".
- New bullet after the budget trigger bullet (`:132-136`): `**Opus trigger — always on, optional.** One pass between step 1 and step 2 offers each slice whose effort.md line 1 is an explicit opus to /ptp:plan-multiple <id> with the opus re-cut input. It reads no configuration key, and an attempt that changes nothing never stops the run. Contract: skills/ptp-full/references/opus-recut.md.`
- After "decomposition's." (`:144`): `An opus-trigger attempt that changed nothing is a no-op instead (references/opus-recut.md).`
- End of the recursion-safety lead (`:179`): `The opus trigger declines instead (references/opus-recut.md).`
- Depth cap bullet (`:190-195`): `An opus split adds no depth: its children keep the parent's.`
- Growth cap bullet, after "never compounded." (`:211`): `An opus split's net growth is left out of the total in both checks, so it never sets this lock.`
- Guard bullet (`:212-214`): `An opus-trigger decline stops no lineage, so it reports and recommends nothing.`
- New hard rule after `:310`: `**An opus attempt that changes nothing never stops a run.** It reads no key and runs once between step 1 and step 2. A guard, cap, fallback or unchanged failure is a no-op with no STOP and no manual command. Its split is an ordinary re-cut that the other triggers' cap checks ignore. See references/opus-recut.md.`

The front matter (`:1-4`) and `## Terminal report` (`:268-296`) stay byte-identical.
