## Decision

Add an always-rendered *Opus re-cut* bullet to the *Terminal report* of `skills/ptp-full/SKILL.md`, beside *Auto re-cut slices* (`:286-305`), whose own render rule stays as it is.

The bullet's rule sits in `SKILL.md` because `skills/ptp-full/references/opus-recut.md` loads only when the pass runs (`opus-recut.md:1`), so a step-1 STOP would load no "did not run" rule.

The reference gains the in-session outcome the pass keeps for each slice it walks, and the named reasons.  The pass already reads line 1 of every walked slice's `effort.md` (`opus-recut.md:7`, `:10`), so it can tell opus, sonnet, haiku and an unreadable line apart without a new read.

The silence rules at `SKILL.md:215` and `:303-304` go, and so do the matching spec text at `openspec/specs/full-plan/spec.md:547`, `:586-590` and the report side of `:656-659`.

## Alternatives

- Put the whole rule in `opus-recut.md` — rejected: the file is not loaded after a step-1 STOP, which is exactly when "did not run" must print.

- Fold the lines into *Auto re-cut slices* — rejected: that section renders only when a re-cut ran (`SKILL.md:286-288`), and the scope keeps its rule unchanged.

- Read `effort.md` at report time to rate slices the pass never walked — rejected: report lines come from the in-session outcome, as the tally rule does (`SKILL.md:281`).  A file read at report time could also see a rating that changed after the pass.

## Assumptions

- A slice the pass never walked gets a line whatever its rating, because the pass read no rating for it.  A step-1 STOP or a pass STOP gives "did not run".  A slice spliced in after the pass ends gives "not checked".  This errs toward showing too much rather than hiding a skip.

- A slice the pass walked keeps its line after a later re-cut replaces it, in ascending change id order.

- Sonnet and haiku slices get named reasons in `opus-recut.md` but no report line.  Slice `0106_04_opus-recut-record-writer` will use those reasons for its records.

- The Phase 0 STOP and the Codex-missing report come before Phase A, so they render no section (`SKILL.md:273-275`).

- The opus-recut.md phrase "leaves the folder untouched" (`:21`) and full-plan spec `:647`, `:661-669` stay for slice `0106_04`.

- `SKILL.md` measures about 8,356 of its 10,000-word cap, so about 250 added words fit.
