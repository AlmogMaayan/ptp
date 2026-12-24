## Decision

Score every planning run that no valid `models.plan` entry pins, with the planning-stage rubric of 0113_01.  The runs are steps 2-6 of `/ptp:plan` (`commands/plan.md:42-52`) and each per-slice member of `/ptp:plan-multiple` (`commands/plan-multiple.md:296-298`).  The score takes the place of the built-in `opus.high` that 0113_03_01 leaves as the last step.

The score reads the `brainstorm.md` that *Preconditions* makes this run's decision source (`commands/plan.md:22-36`).  Without one, a member is scored on its slice's scope and dependency notes, and any other run on the brainstorm score's inputs.  The lowest result is `sonnet.high`.

## Alternatives

- Score all members of one split once — rejected: the slices differ in risk, which is the reason to score.
- Let beat 2 return each member's target — rejected: its return grammar is strict (`commands/plan-multiple.md`, *Beat 2's return*), and a second scorer would appear.
- Score a member on the epic container's `brainstorm.md` — rejected: that file describes the whole epic and is context only for a story (`commands/plan.md:34`).

## Assumptions

- 0113_01, 0113_02 and 0113_03_01 are applied first.  They own the rubric, the brainstorm inputs, the `models.plan` key, its resolution and the printed line.
- A general brainstorm is scored before it is copied, because the run would copy it and plan from it — `commands/plan.md:35`.
- A `brainstorm.md` that a re-cut moved into the first child is that child's decision source — `commands/plan-multiple.md`, step 4.
- The branch guard can stash the working tree (`commands/plan.md:20`), so the text must be read before it.
- Under `main=codex` nothing is scored, because Codex picks its config tier from the literal `opus.high` — `skills/ptp-run-at-model/SKILL.md:598-613`.
- The decompose run stays at `opus.high`, because every slice depends on it.
