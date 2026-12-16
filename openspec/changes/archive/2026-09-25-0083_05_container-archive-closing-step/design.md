# Design — 0083_05_container-archive-closing-step

## Decisions

**One owner, three citers.**  `commands/archive.md` step 8 owns the closing step.  `ptp-archive-force`, and Phase A of both combined skills, cite "`/ptp:archive` step 8" and restate nothing.

**The step runs in the outer session.**  It runs once per invocation, after the story loop ends, whether the loop finished or stopped at a blocker.  A steps 3-4 STOP ends only the story loop.  It spawns nothing, like `plan-multiple` step 5f.  When no story ran, it first runs the branch-guard preamble, leaf the container id.  The outer session writes the report lines itself, after it relays the story results, so nothing crosses a subagent boundary.  For `ptp-archive-force`, whose per-change work runs in a `sonnet.medium` main run, the step runs after that main run returns.

**Candidates.**  The step checks two groups of epics:

- every epic with at least one story this run archived;
- every epic the selector covers that has a container and no active story.

`epic:XXXX` and a bare container id cover epic `XXXX`.  `epic:all`, and `ptp-archive-force`'s empty/all default, cover every epic.  Story selectors cover no extra epic.

**The move rule.**  For each candidate epic that has a container:

- Re-list `openspec/changes/` at closing time.  If any folder of that epic has a story path other than exactly `00`, at any depth, keep the container.  The report names those folders.
- If the epic has two container folders, move neither and report both.
- Target: `openspec/epics_00/<YYYY-MM-DD>-<container-id>`, using today's local date, as the archive fallback does.  Create `openspec/epics_00/` if missing.
- If the target already exists, fail that epic and leave the container in place.

Each epic is independent.  A failure is reported, and the step goes on to the next epic.

**Windows-safe move.**  The move is one rename inside the same `openspec/` tree.  It never copies and then deletes.  It never uses a form that nests the source inside an existing directory, such as a plain `mv` or `Move-Item` onto an existing folder.  The existence check comes first.  The rename itself must never nest either: `mv -T` in Git Bash, or `[System.IO.Directory]::Move` in PowerShell, which throws when the target exists.  Afterwards the step confirms that the target exists and the source is gone.  A locked file on Windows makes the rename fail whole, so it is reported as a failure with the tool's error.

**What the move never does.**  It runs no `openspec validate`, no `openspec archive`, and no spec sync.  It writes no `stages/archive.json`.  Any `stages/` markers inside the container move with it unchanged.

**Selector extension.**  0083_02's §3 names the archive family as an extension point.  This slice fills it in:

- `epic:XXXX` drops its "no changes in epic XXXX" STOP when a container exists.  It resolves to the epic's stories, possibly none, plus epic `XXXX` as a closing candidate.
- A bare container id resolves like `epic:XXXX`.  It never reaches the planning-artifact guard, and no gate validates the container.
- `epic:all` STOPs "no active changes" only when there is no story and no container.
- `story:NN`, `epic:XXXX story:NN` and the empty default stay as 0083_02 defines them.

**Combined flows.**  Each Phase A "STOP the whole command" ends the story loop instead.  The closing step then runs, before the archive-convergence gate, which still refuses Phase B after a blocker.  The gate keys only on story terminal states.  A container failure never blocks Phase B.  A run that resolves to no story converges trivially.

**Confirmation.**  `/ptp:archive` asks no new question.  Step 5's summary lists the planned container moves.  A run with no stories prints that summary before moving.  `ptp-archive-force` lists lone-container epics in its one-time empty/all confirmation.

**Callers that inherit.**  `ptp-backlog-continue` drives `/ptp:archive <story-id>` once per story.  The step closes the epic after its last story, with no edit there.
## Risks

A container left behind by a failed move stays in `openspec/changes/`.  Every non-archive selector skips it, and a later `epic:XXXX` archive retries it.
