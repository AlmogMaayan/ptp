## Decision

The recheck after a parallel plan review becomes one narrow main-agent pass per slice.

It replaces the further `review-plan-full` run that `skills/ptp-full/SKILL.md:121` gives a slice whose dependency changed.

The pass asks only whether the slice still agrees with what changed in the slices it depends on.

A new file, `skills/ptp-full/references/narrow-recheck.md`, owns the detail, because `SKILL.md` holds 9,331 of its 10,000 allowed words (`scripts/check-prompt-budgets.js`).

The walk stays where it is today: after the join and before the gate.

## Alternatives

- Add a narrow scope option to `review-plan-full` or `ptp-review-loop` — rejected: it brings the size check along, so a recheck could ask for a re-cut, and other commands share those files.
- Use `/ptp:review-plan` for the pass — rejected: it reviews the whole plan and never edits (`commands/review-plan.md`, *Hard rules*).
- Let the pass write the stage marker itself — rejected: a pass that fails to run cannot write it, and that case must be recorded too.

## Assumptions

- The outer session copies `proposal.md`, `design.md`, `tasks.md` and the spec deltas.  Other files in a slice folder are not what a dependent slice relies on.
- One sentence is added to the *Parallel* bullet of Phase A step 2 (`skills/ptp-full/SKILL.md:115`), because the copy must happen before the first review and nothing else in that step would trigger it.
- When today's cycle repeats the walk (`skills/ptp-full/SKILL.md:222-230`), a slice is rechecked again only for a dependency that changed after its last recheck.  Without this, every repeat would redo every recheck.
- A failed recheck is final for the run, as a capped recheck is today.
- Every mismatch counts, whatever its severity, because the pass ignores `review.minSeverity`.
- A failed recheck writes `cap-reached` over the slice's `stages/plan.json`, so `/ptp:status` shows "reviewed but not converged" (`commands/status.md:134-145`).
- The recheck's counts go under the `ptp` key of the tally, because the main agent runs the pass.
- A dependency that a re-cut replaced with children keeps today's handling.  `0115_02_recut-before-recheck` owns that rule.
- `commands/full-plan.md` has no "step 2e", so the `SKILL.md:121` pointer to it is dead and goes away.
- `commands/full-plan.md` needs no edit, because it only points to `skills/ptp-full/SKILL.md`.
