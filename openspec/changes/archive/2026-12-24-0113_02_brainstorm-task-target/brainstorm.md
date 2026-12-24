## Decision

Score every run that writes a brainstorm with the planning-stage rubric that slice 0113_01 adds, using brainstorm inputs and a floor of `sonnet.high`.  It covers `/ptp:brainstorm`, `/ptp:brainstorm-only`, Phase A of `/ptp:brainstorm-full`, and each `/ptp:brainstorm-decompose` member on its own.

The score replaces only the built-in `opus.high` step of `skills/ptp-run-at-model/references/family-default-target.md:37`.  A valid `model:` token and a valid `models.brainstorm` entry still win.

Today `ptp-brainstorm-full` runs both phases at one `target` (`skills/ptp-brainstorm-full/SKILL.md:31-34`).  It gets a second input for the review run, so a cheaper brainstorm never makes the review cheaper.  `skills/ptp-full/SKILL.md:73` hands Phase 0 both inputs.

## Alternatives

- Keep one target for both phases — rejected: the review would run at the scored target, and it is the check on that same brainstorm.
- Score a decomposition once for all members — rejected: slices differ in risk, and one risky slice would set the price of all of them.
- Score an existing `brainstorm.md` too — rejected: the run replaces that file, and an epic container's file describes the whole epic, not one story.

## Assumptions

- Slice 0113_01 is applied first.  It owns the rubric, the scored step and the printing rule.  This change adds only what differs for brainstorms.
- A single-run command scores after its change id is known and before the branch guard.  The id is needed to find `prompt.md` and `analysis.md` (`commands/brainstorm.md:74-76`), and the target is resolved before any spawn (`family-default-target.md:26`).
- A decompose member is scored after beat 2, because its scope does not exist earlier (`commands/brainstorm-decompose.md:115-121`).
- A decompose fallback needs no rule of its own.  It invokes `/ptp:brainstorm` as an ordinary command (`commands/brainstorm-decompose.md:138-141`), which scores itself.
- With nothing to read, for example a bare story id with no `prompt.md`, the signals are unclear and the target is `opus.high`.
- `/ptp:review-brainstorm*` stay in the `brainstorm` family (`family-default-target.md:16`), so for them an unset `models.brainstorm` still means `opus.high`.  The README row says so.
- `/ptp:brainstorm-only` takes no `model:` token today (`commands/brainstorm-only.md:12`), and that stays.
