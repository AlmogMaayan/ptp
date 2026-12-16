## Decision

The archive family gets one closing step that moves an epic container `XXXX_00_<slug>` to `openspec/epics_00/<YYYY-MM-DD>-XXXX_00_<slug>`.  It runs once, after the story loop, in the outer session.

`commands/archive.md` owns the step as a new step 8.  `ptp-archive-force`, `ptp-archive-and-deploy` and `ptp-archive-and-merge-to-master` cite it.  `ptp-change-selector` §3 takes the archive extension point that slice 0083_02 leaves, so `epic:XXXX`, `epic:all` and a bare container id can reach a lone container.

Inspected: `commands/archive.md:14-105`, `skills/ptp-archive-force/SKILL.md:33-101`, `skills/ptp-archive-and-deploy/SKILL.md:58-212`, `skills/ptp-archive-and-merge-to-master/SKILL.md:59-215`, `skills/ptp-run-at-model/SKILL.md:83-136`, `skills/ptp-parallel-fanout/SKILL.md:235-238`, `skills/ptp-backlog-continue/SKILL.md:355-395`, and the 0083_02 artifacts.

## Alternatives

- Run the move inside each story's `sonnet.medium` archive subagent — rejected: a lone-container run has no story subagent, and the last story's subagent cannot see whether later stories in the run will be refused.

- Run the move in one extra `sonnet.medium` subagent after the loop — rejected: the move is mechanical (fully specified, one verifiable outcome, per `ptp-run-at-model` step 3).  An extra spawn buys nothing, and `plan-multiple` step 5f already sets the outer-session precedent.

- Archive the container through `openspec archive` — rejected: the CLI fails on a folder with no delta, and a container has no specs to sync.

- Make each archive-family skill restate the step — rejected: one owner avoids drift.

## Assumptions

- A bare container id behaves like `epic:XXXX` in the archive family, so it also archives that epic's active stories.  Basis: the epic prompt, `0083_01_remove-prd-surface/prompt.md:76`.

- The closing step runs whether the story loop finished or stopped at a blocker.  Each epic is judged only by the folders on disk, so a stopped epic keeps its container.

- The move needs no extra question.  `/ptp:archive` step 5 already treats the invocation as intent once a summary is shown.

- In the combined flows, a run that resolves to no story converges trivially, and Phase B still runs.

- Two containers for one epic are a defect.  The step moves neither and reports both.
