## Decision

Add the `tally` job to `scripts/ptp-stage-record.js`, and delete the adding, merging and drawing text it replaces.

The agent keeps the counts of each iteration in the conversation, as today.  At a terminal state it sends them, with the final `fixed` and `capped`, in one JSON object.  The script returns the `reviewTally` data, or the printed table with `--table`.

One input shape serves every caller.  It is a list of entries, and an entry is a phase's own counts, a returned `reviewTally`, a skipped reviewer, or a reviewer whose counts are unknown.  So the loop, the dual-reviewer commands and the rechecked slices of `skills/ptp-full/SKILL.md:123` need no second merge rule.

The full format rules stay in the `review-tally-format` spec.  `references/review-tally-table.md` keeps its path and describes only the call.

## Alternatives

- Let the script keep the running counts between iterations — rejected: loop state must stay off disk (`skills/ptp-review-loop/SKILL.md:820`).
- Merge phases in the script but keep the recheck sum as prose — rejected: it leaves an agent adding numbers by hand (`skills/ptp-full/SKILL.md:123`).
- Fail the run when the counts do not add up — rejected: a wrong count would then lose the whole tally, while today it is still printed.  The script prints a notice instead.
- A second script file for the tally — rejected: `0118_01_script-lifecycle-stage-records` reserves the name `tally` in the one script.

## Assumptions

- `0118_01_script-lifecycle-stage-records` and `0118_03_script-review-stage-records` are applied first.  Neither is in the tree yet, so this plan relies on their stated interface only.
- Every caller can run the script.  `agents/ptp-review.md:4` holds `Bash`, and the other callers already run repository scripts.
- A column with no number at all has no rule today: `references/review-tally-table.md` only says that `—` and `unknown` are never read as `0`.  Its total prints `unknown`.
- The caption has no fixed wording today, so the script fixes one.
- The cycle definition already lives in `references/review-cycle-tally.md:6`, while the `review-cycle-tally` spec names `SKILL.md` as its home.  The spec follows the file.
- The synthesized counts of `commands/review-fix.md:102` are one ready entry and need no adding, so that file stays as it is.
