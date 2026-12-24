## Decision

On the parallel path, Phase A settles every budget re-cut first, then runs one recheck walk over the final slice set, then applies the gate.

This replaces the repeated join, recheck, re-cut and gate cycle (`skills/ptp-full/SKILL.md:226-229`), which can recheck a slice against a plan that a later re-cut deletes.

A split counts as a change.  Its dependents were reviewed against a parent that no longer exists, because the re-cut repoints them to the last child (`skills/ptp-full/SKILL.md:154-157`).

## Alternatives

- Keep the cycle and skip slices that were already rechecked — rejected: a slice rechecked before a split would stay checked against the deleted parent.
- Recheck a split's dependents right after each re-cut — rejected: a second split in the same lineage would need a second recheck.
- Compare a dependent only with the last child — rejected: the parent's content is spread over all of its children, and only the edge names the last one.
- Stop re-cutting once another slice hits an iteration cap — rejected: the user would see only part of the remaining work in the report.

## Assumptions

- `0115_01_narrow-recheck-pass` is applied first.  It owns the pass, its pass or fail rule, its report, and the copies taken before each first review, a child's included.
- The name of the reference file that slice creates under `skills/ptp-full/references/` is not known here.  The first task looks it up.
- "Can be re-cut" means what the guards and caps allow today (`skills/ptp-full/SKILL.md:183-220`).  None of them changes.
- The one-lineage-at-a-time paragraph (`skills/ptp-full/SKILL.md:232-240`) already fits the new order, so it stays as it is.
- A budget fallback plans the slice again under its own id (`commands/plan-multiple.md:223`).  The copy comparison of `0115_01_narrow-recheck-pass` shows that as an edit, so no extra rule is needed.
- A re-cut also edits the `depends on` line in a dependent's `proposal.md` (`commands/plan-multiple.md:345`).  If the comparison reads that as an edit, the only cost is an extra recheck.
- The serial path needs no change, because it already reviews children before any later slice (`skills/ptp-full/SKILL.md:225-226`).
