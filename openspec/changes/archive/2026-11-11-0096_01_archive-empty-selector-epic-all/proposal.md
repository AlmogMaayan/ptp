# 0096_01_archive-empty-selector-epic-all

## Why

A bare `/ptp:archive` asks which change to archive, the two combined commands defer to that question, and a bare `/ptp:archive-force` stops to confirm its scope.  The user always answers "everything", so an empty selector on all four archive-family commands now resolves exactly as `epic:all` and asks nothing.

## Context

Part of splitting `0096_00_archive-family-no-confirmations` (remove every archive-family confirmation; empty selector resolves as `epic:all`) into slices `0096_01_archive-empty-selector-epic-all`, `0096_02_archive-per-change-confirmations-removed`. This slice has no dependencies.

## What Changes

- `skills/ptp-change-selector/SKILL.md` owns the rule.  §3's empty branch and §5 *Archive-family resolution* say an empty selector resolves exactly as `epic:all` for all four commands, with no per-command carve-out.  §5's Role B list gains `archive-and-merge-to-master`.

- `commands/archive.md` cites that rule in its argument hint, Inputs and step 1, and drops the "which change" question.  The branch-name leaf for an empty selector is the first resolved id.

- `commands/archive-force.md` and `skills/ptp-archive-force/SKILL.md` drop the `from_all` input and the scope STOP.  A non-blocking scope line lists the resolved ids and lone-container epics before the first archive, for every selector.

- `commands/archive-and-deploy.md`, `commands/archive-and-merge-to-master.md` and their skills make the selector optional, and an empty one resolves as `epic:all`.

- `skills/ptp-run-at-model/SKILL.md` drops the archive-force scope-confirm example.

- The README command rows change, and release 0.27.4 bumps the plugin and marketplace versions and adds a changelog row.

## Capabilities

### Modified Capabilities

- `change-selector`: the archive-family empty selector resolves as `epic:all`, and the empty-selector disambiguation scenario is scoped to other commands.

- `archive-and-deploy`: the empty-selector requirement is replaced by one that resolves as `epic:all`, a new requirement gives force-archive its non-blocking scope line, and the container-closing requirement's archive-force clause names that line.

- `archive-and-merge-to-master`: the selector requirement is replaced by one whose empty clause resolves as `epic:all`.  OpenSpec cannot drop a scenario through a modification, so the replacement is a removal plus an addition.

- `run-at-model`: the in-outer-session confirmation scenario loses its archive-force example.

## Impact

- A bare `/ptp:archive-force` force-archives every active change after printing its scope line.

- A bare combined command archives every active change in `(epic, story)` order and ships only if all of them archive.  One unfinished change blocks the deploy or merge, and an explicit `epic:XXXX` is the way around it.

- The review-clean and confirm-action questions are unchanged here.  Slice `0096_02` removes them.

## Build state

GREEN
