## Decision

On the last allowed pass (`iteration == MAX_ITERATIONS`), `ptp-review-loop` runs a final-pass fix check after step (h), in place of step (i)'s loop-back (`skills/ptp-review-loop/SKILL.md:668-670`).  The check's full text goes in a new `skills/ptp-review-loop/references/final-pass-fix-check.md`, with a short pointer in step (i), because the skill body is 9,348 of its 10,000 words (`scripts/check-prompt-budgets.js:31`).

The fix diff is the fixing party's own record of each edit's before and after text.  A fixed finding with no complete record counts as unresolved.

The requirement at `openspec/specs/review-loop/spec.md:205` is replaced by REMOVED plus ADDED, not MODIFIED.  OpenSpec rejects a MODIFIED block that drops a current scenario name (`validator.js:544` in the installed `@fission-ai/openspec`).  Keeping the scenario "Open findings at the cap are a split signal" would leave obsolete truth in the spec.

`openspec/specs/review-cycle-tally/spec.md:8` and `:38` are also modified.  They say `DONE` is reached only on a clean pass and that `fixed` loses a key only on a later review pass, and both stop being true.

## Alternatives

- Use `git diff` as the fix diff — rejected: the change is uncommitted and can be untracked, so `git diff` misses new files.
- Re-run the full review pass as the check — rejected: that is today's loop, and the point is a cheaper check limited to the fix.
- MODIFY the `:205` requirement and keep its scenario names — rejected: one name would state the opposite of its body.

## Assumptions

- A `kind ∈ {artifact, brainstorm}` budget halt at step (h) wins over the check (`SKILL.md:639-642`).  The halt already ends the run in place of another iteration.
- A check new defect ranked below `MIN_SEVERITY` joins that pass's below-threshold bucket.  This keeps the never-silently-drop rule (`SKILL.md:796`).
- A failed verify is listed as an open item but is not a finding, so it adds nothing to `capped`.
- `agents/ptp-review.md:50-53` runs the steps as `SKILL.md` defines them, so the agent needs no edit.
- Step (a)'s abort (`SKILL.md:461`) stays as a backstop, though the check now ends every last pass that fixed something.
