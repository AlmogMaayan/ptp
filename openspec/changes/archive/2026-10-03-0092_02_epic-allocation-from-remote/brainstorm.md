## Decision

Rewrite `skills/ptp-change-selector/SKILL.md` §4 (lines 170-191) so a fresh allocation runs `scripts/ptp-allocate-epic.js` with the resolved workspace root and uses the `epic_str` it prints.

The producer relays a script STOP verbatim and writes nothing.  It carries the script's no-remote notice into its report.

The old four-step scan stays in §4, renamed "the local scan", because the script still takes it into its max.

Record the claim push as the one push outside `ptp-deploy`, in §4, in the change-selector spec delta, and in the exception sentence at `skills/ptp-deploy/SKILL.md:18-23`.

Ship it as 0.26.0 with a README changelog row.

## Alternatives

- Only one viable direction.  The epic brainstorm (`openspec/changes/0092_00_epic-number-from-remote/brainstorm.md`) already chose the remote claim.  §4 is the one owner that all seven producers cite (`skills/ptp-change-selector/SKILL.md:172`), so editing it switches them all with no producer edits.

## Assumptions

- The `--seed` run is documented, not run during apply.  `skills/ptp-writing-plans/SKILL.md:79` bans a `git push` task.  This repo's `origin` is HTTPS and the active `git37` account has push:false, so the push would STOP anyway.  The seed moves to `proposal.md > Success criteria` as an operator step.  This replaces the epic brainstorm's "the apply step runs it from this clone".

- The deploy spec needs no delta.  Its exclusivity covers only pushes made "as part of shipping" (`openspec/specs/deploy/spec.md:13-14`), and the claim push is not shipping.

- The other never-push lines bind their own command or workflow, not ptp as a whole.  They stay true: `skills/ptp-branch-guard/SKILL.md:145`, `workflows/ptp-branch-prep.js:87`, `skills/ptp-config/SKILL.md:940`, `skills/ptp-backlog-run/SKILL.md:631`.

- Only a fresh allocation claims.  §4b re-cuts, §4c container input and the preserved full story id allocate no epic (`skills/ptp-change-selector/SKILL.md:194-197`), so they push nothing.

- The script tells the caller when it fell back to the local scan.  This comes from the 0092_01 contract, which this slice cites but does not define.

- In this repo, a fresh allocation STOPs until a push-capable identity reaches `origin`.  That is the designed STOP, not a defect of this slice.
