## Decisions

- **Substitution, not a new branch.**  For an archive-family command, an empty selector is read as the literal `epic:all` before `ptp-change-selector` §3 runs.  The stories, the covered epics, the ordering and the "no active changes" STOP are then identical by construction.  §3's `empty:` branch gains one clause pointing archive-family commands at §5, and every other command keeps deferring to its own default.

- **§2 stays generic.**  The §2 table row "empty → command's own existing default" (`skills/ptp-change-selector/SKILL.md:81`, `:88`) is unchanged.  Other commands still have an empty default with a disambiguation, for example `commands/review-plan.md:46`.

- **The scope line prints for every selector.**  `ptp-archive-force` no longer receives `from_all`, so it cannot tell an empty selector from an explicit one.  Printing the line always keeps its inputs to `resolved-ids` and `covered-epics`.  The line is information only and never waits.

- **Branch-name leaf.**  For an empty `/ptp:archive`, the branch guard names the branch after the first resolved story id.  With containers only, step 8's existing container-id leaf applies (`commands/archive.md:138-139`).

- **Removal plus addition in two spec deltas.**  OpenSpec 1.8's validator refuses a modification that drops a scenario the current spec still has.  The two empty-selector scenarios that defer to `openspec list` must go, so `archive-and-deploy` removes its empty-selector requirement and adds a new one.  `archive-and-merge-to-master` replaces its selector requirement the same way, keeping every other clause and scenario.

## Invariants

- Explicit selectors resolve exactly as before.

- The archive gates and the per-change review-clean and confirm-action questions are untouched in this slice.

## Cross-slice hazard with `0096_02`

Archive replaces a modified requirement wholesale.  This slice modifies two requirements that `0096_02` may also touch:

- `archive-and-deploy`: "The archive family closes an epic container after its stories".  This slice changes only its archive-force clause.

- `run-at-model`: "Outer session runs preconditions and the branch guard before spawning".  This slice changes only the confirmation scenario's archive-force example.

Any `0096_02` block for either requirement must carry this slice's wording.  Otherwise archiving `0096_02` after this slice silently restores the old text.

## Known drift kept verbatim

The modified container-closing block keeps `openspec/epics_00/`.  `commands/archive.md:151` moved that target to `openspec/changes/archive/archive_00/` in 0.27.3 without a spec sync.  Fixing it is out of scope here, so the block is reproduced as it stands.
