## Decision

The decomposing flows keep epic-level files in the epic container `XXXX_00_<slug>`, never in a slice.  There are three input cases.

- **Container id.**  `/ptp:plan-multiple` and `/ptp:brainstorm-decompose` allocate no epic.  They number slices from the epic's next story, per `ptp-change-selector` §4c.  They read the container in place, and never write, move or delete it.

- **Fresh decomposition that splits.**  The new epic gets a container.  `/ptp:plan-multiple` moves the input folder's `prompt.md`, `brainstorm.md` and `analysis.md` into it.  When no `brainstorm.md` arrives that way, beat 2 writes its own epic capsule there.  `/ptp:brainstorm-decompose` always writes beat 2's capsule, and still leaves its input untouched.

- **Re-cut.**  A re-cut never touches the container.  The parent's files move per §4b, as today.

`/ptp:full <container-id>` materializes `prompt.md` into the container's `brainstorm.md`, then hands the container id to `/ptp:plan-multiple`.  The slice set it plans and applies never includes the container.

Files read: `commands/plan-multiple.md` (lines 36-57, 167-175, 271, 286-337), `commands/brainstorm-decompose.md`, `skills/ptp-full/SKILL.md:57-75`, `commands/full.md:8`, `commands/full-plan.md:8`, `skills/ptp-change-selector/SKILL.md:155-247`, `skills/ptp-branch-guard/SKILL.md:113-120`, `skills/ptp-full-apply/SKILL.md`, and the 0083_01 to 0083_03 plans.

## Alternatives

- A fresh split creates no container and persists no epic capsule.  Rejected.  Then only some multi-slice epics would have a container, and the epic brainstorm of a free-text split is lost.

- Copy the container's `brainstorm.md` into the first slice.  Rejected.  Two copies drift, and 0083_03 already makes planners read the container in place.

- Treat a container id as a monolithic change and delete it after the split.  Rejected.  That destroys the epic-level files the container exists to keep.

## Assumptions

- The epic capsule states the epic's decision, alternatives and assumptions.  It carries no slice list, so it is not an umbrella decomposition doc.

- A container never halts for size, so a container id always selects container mode, checked before the re-cut test.

- In container mode the branch-guard leaf is the container id (case 1, `skills/ptp-branch-guard/SKILL.md:113`).  That matches the branch `/ptp:prompt-write` cut for the same container.

- `ptp-full-apply` needs no edit.  Phase B gets explicit story ids, and 0083_02 already covers its listing.
