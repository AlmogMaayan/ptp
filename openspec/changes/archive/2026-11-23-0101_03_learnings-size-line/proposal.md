# 0101_03_learnings-size-line

## Why

When learning is on, the user needs to see the learnings files grow.  Every command the user invokes should end its report with one line that shows the size of both files.

## What Changes

- `scripts/ptp-learn.js` gains a read-only `--size` operation that counts lessons with 0101_02's `LESSON_HEADING_RE`.  It prints `learnings — project: 12 issues, 340 lines · user: 30 issues, 810 lines`, or nothing when `learning-mode` is `off`.

- `skills/ptp-learn/SKILL.md` gains a `## Size line` section.  It owns who prints the line, where it goes, and when it stays silent.

- All 52 `commands/*.md` files gain one fixed sentence that points at that section.  The 34 files with a `## Report` section get it there.  The 18 owner commands get it at a design.md anchor.

- New `scripts/check-learnings-size-line.js` fails when a command file lacks the sentence.  It has a self-test, and both run as new `scripts/ptp-test.js` steps.

- `README.md` describes the size line.  Both manifests move to the next minor version after the one current when this slice is applied, with a changelog row.

## Context

Part of splitting `ptp learns how the user answers (learning-mode, lessons, /ptp:learn)` into slices 0101_01_learn-skill-core, 0101_02_prompt-fix-lesson-recording, 0101_03_learnings-size-line, 0101_04_learnings-read-back, 0101_05_learning-mode-config-entry, 0101_06_learn-command. This slice depends on: 0101_01_learn-skill-core, 0101_02_prompt-fix-lesson-recording.

Under the default `off`, no command prints anything new.

## Capabilities

### New Capabilities

- `learnings-size-line`: the placement and silence rule, the sentence in every command, and the marker check.

### Modified Capabilities

- `ptp-learn`: the `--size` operation, implemented through *The learnings resolver script*.

- `plugin-docs`: the README size-line text and the version bump.

## Impact

- Every file under `commands/` changes by one line.

- `scripts/check-prompt-budgets.js` must list the same violations after the sweep as before it.  Its 8 existing violations stay out of scope.

- `/ptp:learn` (0101_06) must carry the sentence, because the check covers every command file.

## Build state

GREEN
