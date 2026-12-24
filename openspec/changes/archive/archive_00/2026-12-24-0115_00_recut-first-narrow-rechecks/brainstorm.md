## Decision

On the parallel path, Phase A finishes every size re-cut before one recheck walk, and each recheck is one narrow main-agent pass.

New order: join, re-cut and review the children until no size-halted slice can be re-cut, recheck once, then gate.

A new `skills/ptp-full/references/` file owns the pass.

This ends the repeated cycle (`skills/ptp-full/SKILL.md:226-229`) and the full dual review per recheck (`:121`).

## Alternatives

- Narrow the recheck but keep it before the re-cut — rejected: a slice can still be rechecked twice.
- Add a scope option to `review-plan-full` or `ptp-review-loop` — rejected: it brings size halts, so a recheck could ask for a re-cut.
- Use `/ptp:review-plan` — rejected: it checks the whole plan and never edits (`commands/review-plan.md:263`).
- Review slices in dependency waves, with no recheck — rejected: chained slices run one by one, and the spec defers it (`openspec/specs/full-plan/spec.md:92-95`).

## Assumptions

- The open questions in `prompt.md` keep their defaults: main agent only, before/after comparison, no work during a Codex wait.
- The outer session copies each slice's plan files to an OS temp folder before its first review.  The pass uses the difference as a guide, but checks the slice against the dependency's current plan.
- A dependency also counts as changed when the comparison shows an edit or is missing.  Today's signal counts only fixed findings (`spec.md:68-70`), but a size trim edits files (`skills/ptp-review-loop/references/size-repair.md:21-24`).
- A slice whose dependency a budget re-cut repointed is always rechecked against the final replacements; the old parent is only the "before" side.
- The gate needs a green full review and, where one ran, a passed recheck.  A green recheck no longer replaces a capped result (`SKILL.md:123`).
- A recheck passes only with no mismatch left and `openspec validate --strict` clean.  It ignores `review.minSeverity`.  A failed run fails the slice and counts as changed.
- A recheck edits only its own slice.  The report shows its result beside the full review's state, and adds its counts to the tally.
- A failed recheck also removes the slice and its dependents from the report's `/ptp:full-apply` advice (`SKILL.md:285`), and sets its `stages/plan.json` to `cap-reached`, so `/ptp:status` never shows convergence (`commands/status.md:134`).
- Planned slices are rechecked even when the gate must fail (`spec.md:126-130`).
- Serial runs, caps, guards and config keys stay.
- The `full-plan` spec, the dead "step 2e" reference (`SKILL.md:121`), the README and both version files change.
