# 0096_02_archive-per-change-confirmations-removed

## Why

`/ptp:archive` asks the user one or two questions per change, a review-clean confirmation and a confirm-the-action step, and the user always says yes.  The two combined archive commands and the bare `/ptp:backlog-continue` flow ask the same questions because they drive the same steps.

## Context

Part of splitting `0096_00_archive-family-no-confirmations` (remove every archive-family confirmation; empty selector resolves as `epic:all`) into slices `0096_01_archive-empty-selector-epic-all`, `0096_02_archive-per-change-confirmations-removed`. This slice depends on `0096_01_archive-empty-selector-epic-all`.

## What Changes

- `commands/archive.md` steps 4 and 5 become non-blocking notices and keep their numbers.  Step 4 prints one review-assumed-clean line with the resolved `review.minSeverity` and its layer.  Step 5 prints the per-change action summary: what moves, `--skip-specs`, and planned container moves.

- Review-clean leaves the archive gate list.  Tasks-complete and strict validation stay absolute refusals, in the outer session and inside the subagent.

- `skills/ptp-archive-and-deploy/SKILL.md` and `skills/ptp-archive-and-merge-to-master/SKILL.md` cite the two notices.  Convergence mode (b) and the "Interactive confirmations stay outer" hard rule are deleted, and "Archive gates reused unweakened" names two gates.

- `skills/ptp-backlog-continue/SKILL.md` prints its review evidence instead of asking, and its withheld-or-declined branch is removed.  The command stays unwrapped for its nesting reason.

- `skills/ptp-run-at-model/SKILL.md` states its known-before-the-work-starts rule generically: no archive-family command has such a confirmation.  `commands/apply.md` drops "only on explicit confirmation".

- README rows for `/ptp:archive`, the two combined commands and `/ptp:backlog-continue` are updated.  Release 0.28.0 bumps both manifests and adds a changelog row.

## Capabilities

### Modified Capabilities

- `review-severity`: the archive flow prints the threshold as information and gates on no review finding.
- `run-at-model`: the outer-confirmation scenario no longer names archive examples.
- `archive-and-deploy`: Phase A prints two notices, asks nothing, and has two convergence failure modes.  The gate list drops review-clean.
- `archive-and-merge-to-master`: the per-change gates drop review-clean and the withheld-confirmation stop.
- `backlog-continue`: the review evidence is printed, never asked.

## Impact

- Kept unchanged: the backlog-continue issue-text prefix question, `/ptp:full-apply`'s no-arg scope confirmation, and the no-partial-deploy or merge gate.

- Out of scope: empty-selector resolution and archive-force's scope prompt, both owned by 0096_01.

- After this release, review state is the user's responsibility before invoking an archive command.  No automated check replaces the question.

## Build state

GREEN
