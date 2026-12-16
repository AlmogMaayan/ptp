## Decisions

### D1. The two notices in `commands/archive.md`

Step 4 is titled **Review-assumed-clean notice** (outer session, non-blocking).  It keeps the paragraph that resolves `review.minSeverity` once from layered config with its fallback to `low` and its pointer to the `/ptp:config` registry.  It drops the actionable-Critical/High test, the "never reword" warning and the "ask the user to confirm" paragraph.  It prints one line, for example `review assumed clean (review.minSeverity = high, from project config)`, using a `ptp-workspace` provenance label for the layer.  It never asks, waits or STOPs.

The "other two gates are unaffected" paragraph stays, reworded so tasks-complete and validation are the only gates and the subagent gains no refusal.

Step 5 is titled **Action summary notice** (outer session, non-blocking).  It prints the same content as today before that change's archive runs, then proceeds.  The sentence "the user invoking this command counts as intent" survives without the "show the summary first" hedge.

Step 3's "to build the confirmation payload" becomes "to build the step-4 and step-5 notices".  Step 6's title drops "already-confirmed".  Step 7's "the next story's confirmations" becomes "the next story's notices".  The loop paragraph's "A step 3 or step 4 STOP" becomes "A step 3 STOP", because step 4 can no longer stop.

The hard rule at `:187` becomes: never archive with unchecked tasks or a failing strict validation, and review state is not a gate.  The rule at `:191` lists exactly two gates and adds that steps 4 and 5 print and never ask.

### D2. Combined skills cite, never restate

Phase A step 1 in both skills shrinks to: run `/ptp:archive` steps 1–3, STOP the whole command on a failed tasks-complete or validation check, else print steps 4 and 5's notices exactly as `commands/archive.md` words them and continue.  The restated severity paragraph is deleted, since `commands/archive.md` step 4 owns it.  Step 2 drops "already-confirmed".  The Purpose line at `:20` / `:21` says "its two outer-session notices".

Convergence modes are re-lettered (a) outer gate failure and (b) subagent `refused`.  The gate section, the terminal report and the "Archive-convergence gate" hard rule follow that lettering and say "gate", not "gate/confirmation".

### D3. `/ptp:backlog-continue`

The *Execution contract* paragraph that names reachable confirmations as a second reason is deleted.  The two bullets under *Driving `/ptp:archive`* become notice bullets.  The review notice keeps its evidence text, its "never phrased as a review that ran" rule and the guard-3 pointer, and loses the withheld-or-declined branch.  The action-summary bullet keeps "shown before that change's archive runs, restated per shape 1".  Line `:41` drops "already-confirmed".  The issue-text precedent at `:493` cites outer-session execution instead of archive's confirmations.

### D4. Locate by content

0096_01 edits the same files first, so line numbers shift.  Every task finds its target by a quoted phrase or heading, and never reverts 0096_01's empty-selector or archive-force wording.

### D5. Overlapping spec requirements

`MODIFIED` replaces a whole requirement at archive time.  The closing-step requirement in `archive-and-deploy` is also touched by 0096_01, so this delta carries 0096_01's archive-force sentence verbatim: its non-blocking scope line.  A task compares this change's deltas with 0096_01's delta, active or archived, and copies any of 0096_01's changed lines into a requirement both modify.  That keeps archive order from reverting either slice.

The `openspec/epics_00/` wording inside copied requirements is pre-existing drift and is copied unchanged.

### D6. README and release

The `/ptp:archive` row's parenthetical becomes `(tasks complete, validation passes) and asks no confirmation question`.  Each combined row adds `, asking no confirmation question` to its first sentence.  The backlog-continue row says it "archives without a confirmation question".

The 0.28.0 changelog row names `/ptp:archive`, `/ptp:archive-and-deploy`, `/ptp:archive-and-merge-to-master` and the bare `/ptp:backlog-continue`.  It notes that, with 0.27.4's change to `/ptp:archive-force`, the archive family now asks nothing.  The row is tagged `0096_02`.

## Failure behavior

A blocked change still stops the story loop at step 3, and step 8 still runs.  A combined command still ships nothing when any change fails a gate.
