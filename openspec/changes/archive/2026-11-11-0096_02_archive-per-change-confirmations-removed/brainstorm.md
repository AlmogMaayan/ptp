## Decision

Delete the two per-change archive questions at their owner, `commands/archive.md` steps 4 and 5 (`:48-80`), and keep every step number.

Step 4 becomes a review-assumed-clean notice that prints the resolved `review.minSeverity` and its layer.  Step 5 becomes a per-change action summary notice that lists what moves, `--skip-specs`, and the planned container moves.  Neither waits.

The two combined skills (`skills/ptp-archive-and-deploy/SKILL.md:92-128`, `skills/ptp-archive-and-merge-to-master/SKILL.md:93-129`) and `skills/ptp-backlog-continue/SKILL.md:368-391` cite those two notices instead of restating the questions.  Convergence mode (b) and the "Interactive confirmations stay outer" hard rule go away, because nothing can be declined any more.

## Alternatives

- Remove steps 4 and 5 and renumber — rejected: step 6 and step 8 are cited by number from `skills/ptp-archive-and-deploy/SKILL.md:80-87` and `skills/ptp-backlog-continue/SKILL.md:364-366`.
- Add a config key that turns the questions off — rejected: the user always confirms and asked for removal, so a key adds a registry entry and a reader nobody sets the other way.
- Drop the `review.minSeverity` read from archive — rejected: the epic's settled understanding keeps it as printed information (`openspec/changes/0096_00_archive-family-no-confirmations/prompt.md:32`).

## Assumptions

- Tasks-complete and strict validation stay absolute refusals, outer and inside the subagent (`commands/archive.md:44-45`, `:87`).  Only review-clean leaves the gate list (`:187`, `:191`).

- The multi-change loop paragraph (`commands/archive.md:132`) names "a step 3 or step 4 STOP".  Step 4 can no longer stop, so it becomes "a step 3 STOP".

- `/ptp:backlog-continue` stays unwrapped for the nesting reason (`skills/ptp-backlog-continue/SKILL.md:39-53`).  Its review evidence is printed, and the withheld-or-declined branch (`:382-384`) is removed.

- `skills/ptp-run-at-model/SKILL.md:87-91` keeps the "known before the work starts" bullet in generic words, because `:92-97` rely on the split.  No archive-family command has such a confirmation.

- 0096_01 lands first and also edits `commands/archive.md`, both combined skills, `skills/ptp-run-at-model/SKILL.md:88` and the `archive-and-deploy` spec.  This slice locates text by content, and its delta for the shared closing-step requirement carries 0096_01's archive-force scope-announcement sentence.

- The `/ptp:archive-force` skill line "Does NOT ask for review-clean confirmation" (`skills/ptp-archive-force/SKILL.md:31`) stays true and is not touched.

- The `archive-and-deploy` spec still names `openspec/epics_00/` (`openspec/specs/archive-and-deploy/spec.md:286`, `:311`) while code uses `openspec/changes/archive/archive_00/` (`commands/archive.md:151`).  That drift is pre-existing and copied unchanged.
