# Design — 0083_06_container-status-row-release

## Decisions

**Status widens the selector, it does not bypass it.**  `ptp-change-selector` §3 gets a status clause at the extension point 0083_02 leaves (anchor "0083_06").  `commands/status.md` cites that clause and restates no resolution rule.  This mirrors how 0083_05 took the archive extension point, and the archive clause's closing skip sentence gains a `/ptp:status` exception.

**Container detection is by name.**  Status uses 0083_02's test: story path exactly `00`.  It reads no marker file to decide.

**The container branch sits in Step A, before Steps B to F.**  Once Step A finds a container, it renders the one row and moves on.  So Step C's validate, the tally, Step D-stage and the Step E ladder never run for it.  This keeps the planning-artifact guard intact, since validate is a guarded consumer.

**The row shape.**  Heading `## Epic container: <id>`, then a three-column table with one row:

| Step | Status | Signal / Notes |
|---|---|---|
| container | container, not plannable | files: prompt.md, brainstorm.md; stories: see `epic:0083` |

The notes add the Step D-review rendering of `stages/brainstorm.json` only when that marker is well-formed.

**Moved containers.**  An explicit container id with no active folder is looked up in `openspec/epics_00/*-<id>/`.  This mirrors the archived-change clause.  It is a directed per-id lookup, so bare `/ptp:status` never sweeps `epics_00/`.

**Stories read the container's files.**  0083_03's story-then-container lookup binds every reader, and `/ptp:plan <container-id>` never copies the container brainstorm.  So Step B falls back to the active container for an absent `analysis.md` or `brainstorm.md`.  Review markers stay per folder.

**README placement.**  A new `### Epic container (_00)` subsection goes after the selector table in "Change ids and selectors".  It names:

- the contents: `prompt.md`, `brainstorm.md`, `analysis.md`, `stages/`, never planning artifacts;
- the writers: `/ptp:analyze` (always), `/ptp:prompt-write`, `/ptp:brainstorm` and `/ptp:brainstorm-full` on a fresh epic, and `/ptp:plan-multiple`, `/ptp:brainstorm-decompose` and `/ptp:full` on a fresh split or a container id;
- `/ptp:plan <container-id>`, which plans the epic's next story;
- the selector skip, the bare-id read, and the status row;
- the archive closing step: the container moves as-is to `openspec/epics_00/<YYYY-MM-DD>-XXXX_00_<slug>` once no active story remains, with no spec sync, and a failed move never undoes stories or blocks the deploy gate.

0083_05 already edits the `/ptp:archive` row, so this slice leaves that row alone.

**One release row.**  The 0.19.0 row sits above the 0.18.0 row.  It covers:

- the `/ptp:prd*` removal: six commands, four skills, the review loop's `prd` kind, the `prd.md` budget, and three retired specs;
- the container definition and selector skip;
- the writers and orchestrators;
- the archive closing step;
- the status row.

It cites slice ids 0083_01 to 0083_06, like the recent rows.
