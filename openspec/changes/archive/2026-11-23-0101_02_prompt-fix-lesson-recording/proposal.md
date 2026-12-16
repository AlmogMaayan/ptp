# 0101_02_prompt-fix-lesson-recording

## Why

When the user corrects ptp's restatement, that correction shows how the user decides, but ptp forgets it.  With `learning-mode` on, `/ptp:prompt-fix` should save each correction as a lesson in the project file and the user file.

## What Changes

- `scripts/ptp-learn.js` gains `--append <input.json>`.  It writes one lesson to both learnings files, or once in the general form when both paths are the same file.  It reports read-only whether git ignores the project copy.

- The lesson format is defined here: a `## Lesson <id>` heading line, a date, a source, a shared lesson id, and an origin tag and scope on the user copy only.  Reference and Response are word for word in both copies.  The script exports the heading pattern as `LESSON_HEADING_RE` for 0101_03 and 0101_04 to reuse.

- `skills/ptp-learn/SKILL.md` owns the format and the append.

- `skills/ptp-prompt-draft/SKILL.md`: on a correcting turn with `learning-mode` not `off`, the main run also returns a specific and a general insight, and the outer session appends the lesson.  The no-file rule becomes conditional; it is not removed.  The first-request fallback records nothing.

- `commands/prompt-fix.md`: the report says no file is written unless learning is on.

- `skills/ptp-branch-guard/SKILL.md`: `/ptp:prompt-fix` is guard-exempt, because its only write is tool state under `.claude/ptp/`.

- `README.md` rows, the plugin and marketplace versions bumped to the next minor version after the one current when this slice is applied, and a changelog row.

## Capabilities

### Modified Capabilities

- `ptp-learn` (created by 0101_01): the resolver script requirement now implements `--append`, and the lesson format, the append, and the git report are added.

- `ptp-prompt-draft`: two requirements become conditional on `learning-mode`, and one requirement adds lesson recording.

- `plugin-docs`: the README rows and the version bump.

## Impact

- Under the default `off`, `/ptp:prompt-fix` output and files are exactly as today.

- `scripts/check-prompt-budgets.js` must report no new violation.  Its existing violations stay out of scope.

## Context

Part of splitting `ptp learns how the user answers (learning-mode, lessons, /ptp:learn)` into slices 0101_01_learn-skill-core, 0101_02_prompt-fix-lesson-recording, 0101_03_learnings-size-line, 0101_04_learnings-read-back, 0101_05_learning-mode-config-entry, 0101_06_learn-command. This slice depends on: 0101_01_learn-skill-core.

## Build state

GREEN
