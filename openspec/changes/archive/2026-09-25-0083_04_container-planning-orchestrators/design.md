# Design — 0083_04_container-planning-orchestrators

## Decisions

**One owner.**  `ptp-change-selector` §4c, which 0083_03 creates, gains one more rule: "Decomposing with a container".  The commands cite it.  They restate no numbering, lookup or no-write rule.

**Mode selection order.**  `/ptp:plan-multiple` tests its argument in this order:

1. A container id (story path exactly `00`, per 0083_02) selects container mode.

2. An id that halted for size selects re-cut mode.

3. Anything else selects fresh decomposition.

A container is never planned, so it can never halt for size.  So testing it first never hides a re-cut.  `/ptp:brainstorm-decompose` has no re-cut mode and applies test 1 only.

**Container mode.**

- Beat 1 allocates no epic.  Its branch leaf is the container id, per `ptp-branch-guard` case 1.

- Step 1 reads the container's `prompt.md`, `brainstorm.md` and `analysis.md`.  Its "implementation already started" check finds no `tasks.md`, so it passes.

- Beat 2 numbers slices consecutively from §4c's next story.  For a fresh container that is `01`.

- Step 4 moves and deletes nothing.

- On fallback, `/ptp:plan-multiple` hands the container id to `/ptp:plan`, which plans the next story per §4c.  `/ptp:brainstorm-decompose` hands a fresh story id at the next story number instead.  Handing it the container id would overwrite the container's `brainstorm.md`.

**Fresh split.**  This runs on the split path only.  A fallback creates no container, matching 0083_03's rule for a one-story epic.

- Beat 2 creates `XXXX_00_<desc>` in the new epic, before any member starts.  `<desc>` is the input folder's desc, or the ≤5-word summary of the request.

- `/ptp:plan-multiple` step 4 moves the input folder's `prompt.md`, `brainstorm.md` and `analysis.md` into the container.  Any other file the slices do not re-author moves to the first slice, as today.

- When no `brainstorm.md` was moved, beat 2 writes its decompose capsule as the container's `brainstorm.md`.  It uses the `ptp-brainstorming` shape and holds no slice list.

- `/ptp:brainstorm-decompose` keeps its input read-only.  It writes only beat 2's capsule, and copies nothing from the input.

**Members never write the container.**  A `/ptp:plan` member with a full story id treats the container brainstorm as context only (0083_03).  A `/ptp:brainstorm` member writes only its own story folder.  So fan-out safety condition 1 still holds: the container is written once, by beat 2, before any member starts.  The member prompt names the container id as read-only context.

**Re-cut.**  §4b gains one sentence: a re-cut never creates, writes, moves or deletes the epic container.  The parent's own files move as §4b already says.

**`/ptp:full`.**

- Phase A step 0 already applies to any resolved folder, and 0083_02 makes a bare container id resolve.  So step 0 only gains a line: for a container, it writes into the container and passes the container id on.  A legacy `_01` id is unchanged.

- The slice set still comes from `/ptp:plan-multiple`'s step-6 report, which lists story ids only.  So the container is never plan-reviewed, applied or handed to Phase B.  The 0083_02 consumer guard therefore never fires inside `/ptp:full`.

## Risks

A fresh decomposition of a story whose epic already has a container allocates a new epic, as today.  The old container is then left with no stories.  Nothing is lost: 0083_05's closing step moves a lone container on `epic:XXXX` or `epic:all`.
`commands/plan-multiple.md` line 172 and `ptp-change-selector` §4b disagree on where a re-cut `brainstorm.md` goes.  This slice keeps both as they are, because re-cut is out of its scope.
