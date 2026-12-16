## Decision

`/ptp:plan-multiple` gains a folderless re-cut reading, tested after the existing-folder test and before the fresh-request fallback (`commands/plan-multiple.md:38`).  A full story id (story path not `00`) that names no `openspec/changes/<id>/` folder enters **re-cut mode** when its epic has an active container `XXXX_00_*`.

`/ptp:plan` leaves this case behind today.  A story planned from a container brainstorm is born holding its first OpenSpec artifact (`commands/plan.md:33`), so a `NEEDS SPLIT` at step 2(b) leaves no folder.  `/ptp:plan` then recommends `/ptp:plan-multiple <story-id>` (`commands/plan.md:163-168`), which falls through to a fresh request with a new epic.

A folderless re-cut reads the container's `prompt.md`, `brainstorm.md` and `analysis.md` in place, as container mode does (`commands/plan-multiple.md:95`).  It allocates no epic and names children per `ptp-change-selector` §4b (`skills/ptp-change-selector/SKILL.md:216-244`).  Step 4 moves and deletes nothing, since `commands/plan-multiple.md:173` and `:177` already depend on a parent folder.  The container is never written (`openspec/specs/change-selector/spec.md:401`).

The dependency rewrite and the fallback payload (the story id) are unchanged.  The report names the parent as folderless, with nothing moved.  Member prompts name the container as read-only context, since it is the members' only epic-level input.

## Alternatives

- Have `/ptp:plan` create the story folder on `NEEDS SPLIT` — rejected: that terminal path must "delete nothing and move nothing" (`commands/plan.md:169-172`), and an empty folder is invisible to git.
- Recommend `/ptp:plan-multiple <container-id>` instead — rejected: container mode numbers new top-level stories (§4c), not the §4b children the `NEEDS SPLIT` payload names (`skills/ptp-writing-plans/SKILL.md:85-95`).  The epic's chosen trigger also re-cuts by slice id.
- Re-cut every folderless story id, container or not — rejected: with no container there is no input to read.

## Assumptions

- Only an **active** container counts.  A closed epic's container sits under `openspec/changes/archive/archive_00/` (README.md:186-187).
- A folderless id matching an **archived** story keeps the fresh-request reading.  Re-cutting a shipped story would be wrong.
- A folderless re-cut always follows a `NEEDS SPLIT`.  `ARTIFACT BUDGET EXCEEDED` needs a planned folder to review.
- The "implementation already started" check passes trivially, with no `tasks.md` or `proposal.md`, as in container mode (`commands/plan-multiple.md:95`).
- `skills/ptp-change-selector/SKILL.md` needs no edit.  The input reading belongs to `/ptp:plan-multiple`.
