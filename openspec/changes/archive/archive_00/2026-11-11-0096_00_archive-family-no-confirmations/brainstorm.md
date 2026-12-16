## Decision

Delete every archive-family question at its owner and keep the step numbers.

`commands/archive.md` steps 4 and 5 (`:48-80`) become non-blocking notices: one review-assumed-clean line carrying the resolved `review.minSeverity` and its layer, then the per-change action summary.

The empty-selector rule gets one owner: `skills/ptp-change-selector/SKILL.md` §5 *Archive-family resolution* (`:321-334`) says an empty selector resolves exactly as `epic:all` for all four commands.  The commands and skills cite that rule and the two notices instead of restating them.

This removes a parallel mechanism (`from_all`, `skills/ptp-archive-force/SKILL.md:21`), convergence mode (b) and the "confirmations stay outer" rule in both combined skills, with no new state.

Version goes to 0.28.0 with a README changelog row.

## Alternatives

- Remove steps 4 and 5 and renumber — rejected: "step 6" and "step 8" are cited by number from `skills/ptp-archive-and-deploy/SKILL.md:80-87`, `skills/ptp-archive-force/SKILL.md:84-89` and `skills/ptp-backlog-continue/SKILL.md:364-366`, so renumbering widens the edit for no behavior gain.
- A config key that turns the questions off (default on) — rejected: the user always confirms and asked for removal, and a key adds a registry entry, a reader and spec text that nobody will set the other way.
- Drop the `review.minSeverity` read from the archive flow, since nothing gates on it — rejected: the approved understanding in `prompt.md` keeps the line as information, and one printed line is cheaper than retiring the requirement at `openspec/specs/review-severity/spec.md:426`.
- Skip a gate-blocked change and continue under an empty selector — rejected: it changes the story-loop stop (`commands/archive.md:132-134`) and the no-partial-deploy gate (`skills/ptp-archive-and-deploy/SKILL.md:138-155`) for explicit selectors too, which the request did not ask for.

## Assumptions

- The hard gates stay: unchecked tasks and failing `openspec validate --strict` still refuse (`commands/archive.md:44-45`, `:87`).  Review-clean leaves the gate list at `:187` and `:191`.
- A bare `/ptp:archive` now stops at the first gate-blocked change in `(epic, story)` order, so an old unfinished epic blocks later finished ones.  The workaround is an explicit `epic:XXXX`.
- A bare `/ptp:archive-force` force-archives every active change after printing its scope line.  The user chose this (`prompt.md` decisions).
- Nothing active still STOPs with "no active changes" (`skills/ptp-change-selector/SKILL.md:125`, `:330-332`).
- `skills/ptp-run-at-model/SKILL.md:87-91` keeps its "known before the work starts" rule in generic words, because `:92-97` rely on the split.
- `/ptp:backlog-continue` stays unwrapped for the nesting reason at `skills/ptp-backlog-continue/SKILL.md:39-53`.  Its review evidence (`:372-385`) is printed, never asked.  Its issue-text prefix question (`:479-498`) is kept, with the archive precedent at `:493` reworded.
- `/ptp:full-apply`'s own no-arg scope confirmation (`skills/ptp-full-apply/SKILL.md:53-55`) is not an archive question and is untouched.
- Two stale lines found outside `prompt.md`'s list are fixed in passing: `commands/apply.md:78` ("only on explicit confirmation") and the Role B list at `skills/ptp-change-selector/SKILL.md:309`, which omits `archive-and-merge-to-master`.
- README rows `:252-258` are reworded; `:252` drops "no open Critical/High" from its gate list.
- Spec deltas follow `prompt.md`'s list.  The archive-force rule stays in `openspec/specs/archive-and-deploy/spec.md` (`:318`), with no new capability.
- No test or script encodes the old prompts.  Only `scripts/check-prompt-budgets.js:91` names `commands/archive.md`, as a size budget that shrinking text cannot break.
