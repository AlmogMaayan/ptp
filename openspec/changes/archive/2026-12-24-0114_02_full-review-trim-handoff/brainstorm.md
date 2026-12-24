## Decision

The two callers that run both review phases, `commands/review-plan-full.md` and `skills/ptp-review-brainstorm-full/SKILL.md`, hand the names of the documents Phase 1 trimmed to Phase 2.

Phase 2 then never trims the same document again, so its size halt goes straight to `PHASE 2 ARTIFACT BUDGET EXCEEDED`.

On either leftover size halt, both callers print and return the open findings, and say when the second reviewer never ran.

`skills/ptp-brainstorm-full/SKILL.md` gets the two size-halt rows its terminal table lacks (`:167-173`).

## Alternatives

- Let each phase trim on its own — rejected: a document could be trimmed twice in one run, and cutting it twice raises the risk of losing a requirement.
- Save the trimmed names in the stage marker — rejected: the epic keeps the marker format, and both phases already run inside one main run (`commands/review-plan-full.md:35-38`).
- Carry all of Phase 1's loop state over — rejected: the second reviewer must judge findings on its own (`commands/review-plan-full.md:78`).

## Assumptions

- `0114_01_03_size-breach-trim` gives the loop an optional already-trimmed input, and returns the trimmed names and open findings.  This slice uses those and defines no trim rule.
- "Once per run" counts per change.  The extra review pass that `/ptp:full-plan` may give a slice is a new run.
- `skills/ptp-full/SKILL.md:80` says that brainstorm-full's table omits the two size halts.  That remark becomes false, so it is removed.  The gate itself does not change.
- The tally text in the brainstorm review skill counts four end states where its table has six (`skills/ptp-review-brainstorm-full/SKILL.md:134-158`).  The table is right, so the text follows it.
