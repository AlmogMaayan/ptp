# Final-pass fix check

Loaded at step (g2) and step (i) of the last allowed pass, where `iteration == MAX_ITERATIONS`, and of the extra review (`size-repair.md`). The owning sections are `## Per-iteration steps` and `## Terminal states` in `SKILL.md`.

## When it runs

Once, on the last allowed pass and on the extra review, after step (g) and step (h), in place of step (i)'s return to step (a). Other passes loop exactly as before. It does not run when step (f) already exited to `DONE`, or when step (h) found a size breach on that pass, whether it halts the run or starts the size repair. `review.maxIterations` still counts full review passes, and the check is not one.

## The fix diff

The fix diff is each edit's own before and after text. It is in-conversation state and is never persisted. The party that fixes at step (g2) records it. The running session records its own edits. Any other fixing party, the Codex main under `roles.main = codex` or a dispatched fix run, gets a fix prompt that requires it to list every edit as file, before text and after text. The fix diff is never taken from `git diff`, because the change is uncommitted and may be untracked. A fixed finding with no complete record or no verdict counts as unresolved, and so does every fixed finding when the check fails. The trim record of a size repair (`size-repair.md`) uses this same form.

## Who checks

The reviewer that raised the findings:

- `reviewer = ptp`: in session.
- `reviewer = codex`: a second `codex exec -s read-only` call, built per `ptp-codex-mode`'s flag-append rule from this kind's Codex lookup chain, its prompt piped over stdin. The payload is only the confirmed findings fixed on this pass and the fix diff. Step (b)'s required set is not inlined, and the caller runs no `openspec validate` for it.

The check reads only the fix diff. Its instructions carry the acceptance bar and ask for:

1. one verdict per fixed finding, `resolved` or `unresolved`, with its reason; and
2. any defect inside the fix's own hunks, in the step (b) finding format.

## Handling the result

Each `unresolved` verdict, under the fixed finding's stable key, and each new defect go through steps (c) to (e) before they count. One dropped at (c1) or rejected at (d) or (e) counts as resolved. A new defect ranked below `MIN_SEVERITY` at (c2) joins this pass's below-threshold bucket after step (h) has counted it, marked `(fix check)`, and is never fixed. One that step (e) confirms is open. A fixed finding left open loses its key in `fixed_candidates`, as a later pass's step (b) removes one today.

Also open:

- a CONFIRMED in-scope finding of this pass that step (g) could not fix, such as the missing-`brainstorm.md` Critical; and
- a failed step (h) verify, listed as `verify failed: <result>`. It is not a finding and has no stable key. A `kind = brainstorm` or `kind = prompt` verify is `N/A` and never fails.

## Outcome

On the extra review, the end state and the `DONE` line come from `size-repair.md`. On any other pass:

- Nothing open: `DONE`, carrying `Fix check passed on the final round (N of N)`.
- Anything open: `ITERATION CAP REACHED`, whose *Open findings* are the open items.

Add `fix check: passed` or `fix check: failed (<n> open)` to this pass's `per_iteration_summary` entry. The check fixes nothing and starts no further pass.

## Tally

The check is not a review cycle. It adds no `cycles` and none of `found`, `droppedManual`, `belowThreshold`, `rejected` or `accepted`. It moves only the terminal counters: `fixed` through `fixed_candidates`, and `capped`, the count of open findings without the failed-verify item.
