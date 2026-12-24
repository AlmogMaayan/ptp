# Prompt

## Understanding

The user's request, word for word: "implement re-cut before recheck and narrow rechecks".

It is about the ptp plugin itself, which is this repository.

### What it will do

- **Scope:** change how the plan phase of `/ptp:full` and `/ptp:full-plan` handles slices after their first plan review.  It affects only runs that review slices in parallel.  Serial runs do no recheck (`openspec/specs/full-plan/spec.md:92-93`).  They already re-cut a slice before moving to later ones (`skills/ptp-full/SKILL.md:225-226`).  Parallel is off by default (`skills/ptp-parallel-fanout/SKILL.md:116`).
- **Re-cut before recheck:**
  - Today a parallel run rechecks dependent slices first.  It then re-cuts slices that halted on size.  Then it repeats the cycle (`skills/ptp-full/SKILL.md:226-228`).
  - After the change, the run waits until all first reviews are back.  Every size-halted slice then goes through the existing re-cut step.  The children it produces are planned and reviewed.  A child that must be split again is split first.
  - Only then does the recheck run, once, over the final set of slices.  So no slice is rechecked twice.  The pass/fail gate follows.
- **Narrow rechecks:**
  - Today a recheck is another full `review-plan-full` run, with the main reviewer and then the second reviewer (`skills/ptp-full/SKILL.md:121`).
  - After the change it is one pass that asks a single question: does this slice still agree with what changed in the slices it depends on?  It does not review the rest of the plan again.
- **Unchanged:** a slice is rechecked only if something it depends on changed.  If a recheck edits a slice, the slices that depend on it are rechecked too.  Every slice must still pass before any code is applied.

### Open questions

The user was shown these three questions with their defaults.  The user then ran `/ptp:prompt-write` without answering or changing any of them.

So each default below stands as a default the user did not explicitly answer.

1. **Who does the narrow recheck?**  Default: the main reviewer only (Claude by default), with no Codex pass.  The cost is that edits made during a recheck get no second opinion.
2. **How does the recheck know what changed in a dependency?**  Today a review reports only whether it made fixes, not which ones (`openspec/specs/full-plan/spec.md:65-70`).  Default: compare the dependency's plan files from before its review with the current ones.  For a split, compare the old slice with its children.  If no comparison is available, read the dependency's whole current plan, still in one pass.
3. **Should the run also keep doing Claude-only work, such as the re-cut, while Codex waits for a usage limit to reset?**  The assistant suggested adding this to the first change, but the request does not name it.  Default: leave it out.

## Assumptions

- **A split counts as a change.**  Slices that depended on the split slice are always rechecked, even if the children's reviews fixed nothing.  Their dependency now points at the last child (`skills/ptp-full/SKILL.md:154-157`).  They were reviewed against a plan that no longer exists.
- **A recheck never starts a re-cut.**  The narrow pass does no size check, so there is only ever one recheck round.
- **The narrow pass may fix what it finds**, with small edits to the slice being checked.  A mismatch it cannot fix fails that slice and stops the run before apply.  A clean recheck never clears a slice whose own full review failed.
- **Unknown still means recheck.**  If it is unclear whether a dependency was edited, its dependents are rechecked, as today (`openspec/specs/full-plan/spec.md:72-74`).
- **When re-cuts happen does not change otherwise.**  The size limits, the growth and depth caps, and `review.autoRecutOnBudgetExceeded` stay as they are.  With that key `false`, or when a slice cannot be split, a size halt still stops the run.
- **No new config key.**  The new behavior is simply how parallel runs work.
- **The report still names each rechecked slice** and includes the recheck in its review counts.
- **The written rules change too.**  The `full-plan` spec requires the full recheck today (`openspec/specs/full-plan/spec.md:75-77`), so it is updated with the skill.  `skills/ptp-full/SKILL.md:121` also points to "step 2e" of `commands/full-plan.md`, which no longer exists, so that reference gets fixed.
- **Release:** bump the version in `plugin.json` and `marketplace.json` from 0.59.5 (assumed to 0.60.0) and update `README.md`.

## Source

Captured via /ptp:prompt-write on 2026-12-24.

The restatement was reviewed by Claude and then Codex before the user saw it (state `BOTH PHASES DONE`).
