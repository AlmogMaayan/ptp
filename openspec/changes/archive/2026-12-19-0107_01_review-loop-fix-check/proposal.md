# 0107_01_review-loop-fix-check

## Why

Today the review loop converges only on a pass that finds nothing, so a run that fixes something on its last allowed pass always ends at `ITERATION CAP REACHED`.  This slice ends the last allowed pass with a cheap check of the fixes alone, so a cap as low as 1 can still end at `DONE`.

## What Changes

- New `skills/ptp-review-loop/references/final-pass-fix-check.md`.  On the last allowed pass, after the fix and verify steps, the reviewer that raised the findings checks only the fixed findings against the fix diff.  The fix diff is each edit's own before and after text, never `git diff`.

- For `reviewer=ptp` the check runs in session.  For `reviewer=codex` it is a second read-only `codex exec` whose payload is only the fixed findings and the fix diff.

- Each unresolved verdict and each new defect in the fix's hunks goes through steps (c) to (e).  An unfixable finding and a failed verify count as open.  Nothing open ends in `DONE`.  Anything open ends in `ITERATION CAP REACHED`, and an open fixed finding leaves `fixed_candidates`.  The check is not a review cycle.

- `skills/ptp-review-loop/SKILL.md` gets short pointers in step (g2) and step (i), and new entry conditions for both terminal states.  Its texts that read the cap as a sign the change is too large are reworded.  The default cap stays 5.

- `references/review-cycle-tally.md` and `skills/ptp-review-brainstorm-full/SKILL.md:50` follow the new terminal rules.

- Release: the next minor above the value on disk in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and a README changelog row.

## Capabilities

### Modified Capabilities

- `review-loop`: the cap requirement ends the last pass with the fix check, and the converging-at-the-cap requirement is replaced by one for the fix check.
- `review-cycle-tally`: the check adds no cycle, an open fixed finding loses its candidate, and `DONE` can follow a passed check.

## Impact

- All three kinds and both reviewers.  Each `-full` phase keeps its own cap.  `agents/ptp-review.md` runs the steps as `SKILL.md` defines them, so it needs no edit.

- Earlier passes loop exactly as today.  At the default of 5 only the way pass 5 ends changes.

## Context

Part of splitting `0107_00_orchestration-token-time-efficiency` into slices `0107_01_review-loop-fix-check`, `0107_02_review-max-iterations-default-1`, `0107_03_openspec-version-check`. This slice depends on nothing; slice 0107_02 depends on it.

## Build state

GREEN
