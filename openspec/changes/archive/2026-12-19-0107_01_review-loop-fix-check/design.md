## The reference file

Create `skills/ptp-review-loop/references/final-pass-fix-check.md` with this text:

```
# Final-pass fix check

Loaded at step (g2) and step (i) of the last allowed pass, where `iteration == MAX_ITERATIONS`. The owning sections are `## Per-iteration steps` and `## Terminal states` in `SKILL.md`.

## When it runs

Once, on the last allowed pass, after step (g) and step (h), in place of step (i)'s return to step (a). Earlier passes loop exactly as before. It does not run when step (f) already exited to `DONE`, or when step (h)'s budget check ended the run in `ARTIFACT BUDGET EXCEEDED`. `review.maxIterations` still counts full review passes, and the check is not one.

## The fix diff

The fix diff is each edit's own before and after text. It is in-conversation state and is never persisted. The party that fixes at step (g2) records it. The running session records its own edits. Any other fixing party, the Codex main under `roles.main = codex` or a dispatched fix run, gets a fix prompt that requires it to list every edit as file, before text and after text. The fix diff is never taken from `git diff`, because the change is uncommitted and may be untracked. A fixed finding with no complete record or no verdict counts as unresolved, and so does every fixed finding when the check fails.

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
- a failed step (h) verify, listed as `verify failed: <result>`. It is not a finding and has no stable key. A `kind = brainstorm` verify is `N/A` and never fails.

## Outcome

- Nothing open: `DONE`, carrying `Fix check passed on the final round (N of N)`.
- Anything open: `ITERATION CAP REACHED`, whose *Open findings* are the open items.

Add `fix check: passed` or `fix check: failed (<n> open)` to this pass's `per_iteration_summary` entry. The check fixes nothing and starts no further pass.

## Tally

The check is not a review cycle. It adds no `cycles` and none of `found`, `droppedManual`, `belowThreshold`, `rejected` or `accepted`. It moves only the terminal counters: `fixed` through `fixed_candidates`, and `capped`, the count of open findings without the failed-verify item.
```

## Edits to `skills/ptp-review-loop/SKILL.md`

Each `->` line is the replacement text.

```
E1 ## Section index, new last bullet:
-> - `skills/ptp-review-loop/references/final-pass-fix-check.md` — loaded at step (g2) and step (i) of the last allowed pass.

E2 (g2), new paragraph after the "**Prefer removal, ...**" line:
-> On the last allowed pass, the party that fixes also records each edit's before and after text, per `references/final-pass-fix-check.md` § *The fix diff*.

E3 (i), the body "Go back to step (a).":
-> On the last allowed pass (`iteration == MAX_ITERATIONS`), run the final-pass fix check in `references/final-pass-fix-check.md` and end at the terminal state it names. Otherwise go back to step (a).

E4 ### DONE, the "Reached when" line:
-> Reached when step (f) finds zero CONFIRMED **in-scope** findings for the current iteration, or when the final-pass fix check leaves nothing open.

E5 the "**Converged-on-the-final-round line.**" paragraph:
-> **Final-round line.** A `DONE` reached on the last allowed pass carries `Converged on the final round (N of N)` after a clean review pass, or `Fix check passed on the final round (N of N)` after the final-pass fix check. Either line is informational, never a defect and never a reason to split the change.

E6 ### ITERATION CAP REACHED, the "Reached when" line and the "**Reaching the cap is evidence ...**" paragraph:
-> Reached when the final-pass fix check leaves anything open. Step (a)'s abort past `MAX_ITERATIONS` is only a backstop.
->
-> It means items stayed open at the cap, never that the change is too large: at a low cap it can follow a single pass.

E7 report item 2:
-> 2. **Open findings** — every finding from the last completed review still CONFIRMED and unfixed or, after the final-pass fix check, the items it left open.

E8 report item 6, the sentence after "Add, when open findings remain:":
-> "Fix them, or raise `review.maxIterations` for another full review pass."

E9 the "**Iteration cap is resolved ...**" hard rule:
-> - **Iteration cap is resolved from `review.maxIterations` (layered config, default 5).** There is no `--max-iterations` CLI flag. The cap counts full review passes; a last allowed pass that reaches step (i) ends with the final-pass fix check, never with another review pass. If the cap is hit, report and stop — do not silently increment past it.

E13 the "**Never auto-fix a below-threshold finding ...**" hard rule, the words "individually in both terminal reports":
-> individually in both terminal reports, beside the final-pass fix check's below-threshold defects, which are listed but never counted
```

## Edits to other files

```
E10 skills/ptp-review-brainstorm-full/SKILL.md:50, "`DONE` (zero confirmed findings)":
-> `DONE` (zero confirmed findings, or a passed final-pass fix check)

E11 skills/ptp-review-loop/references/review-cycle-tally.md, the sentence "At `ITERATION CAP REACHED` this is the resolved cap, ... is not a cycle.":
-> At `ITERATION CAP REACHED` this is the resolved cap. The final-pass fix check (`final-pass-fix-check.md`) is not a cycle, and neither is step (a)'s backstop increment past `MAX_ITERATIONS`.

E12 same file, after "removes that candidate — the fix did not hold.":
-> A final-pass fix check that leaves the finding open removes it too.

E14 same file, the `capped` row, "in-scope accepted findings still open":
-> in-scope confirmed findings still open
```

## Decisions

- **Pointers at (g2) and (i).**  The fix diff must be recorded while the fix runs, so step (i) alone would load the rule too late.

- **A missing before-and-after record is unresolved.**  A fix the check cannot see is not confirmed.

- **Below-threshold check defects are listed, not counted.**  They come after step (h) has added this pass's counters, so `belowThreshold` stays per pass and reconciles.

- **The `:205` requirement is REMOVED and ADDED, not MODIFIED.**  OpenSpec's validator rejects a MODIFIED block that drops a current scenario name.  The scenario "Open findings at the cap are a split signal" would then have to stay with a body that says the opposite.  The new requirement keeps the scenario name "A clean final round is not a split signal".

- **Slice 0107_02 MODIFIES the cap requirement again.**  This slice's block keeps every current scenario name, so that MODIFIED replacement can carry it.
