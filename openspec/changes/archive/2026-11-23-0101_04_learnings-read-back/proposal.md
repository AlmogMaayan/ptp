# 0101_04_learnings-read-back

## Why

Under `learn-and-suggest` and `learn-and-use`, ptp records lessons but no run reads them back yet.  The runs that state assumptions should see the stored insights and either suggest them or adopt them.

## What Changes

- `scripts/ptp-learn.js` gains a read-only `--list-insights` operation.  It reads both learnings files with no cap, puts project lessons first, and keeps the project copy when both files hold the same lesson id.  It prints one ready-to-inline block, or nothing under `off`, under `learn-only`, or when no insight is stored.

- `ptp-run-at-model` gains an optional part (j), defined in a new `references/learnings-readback.md` beside part (i).  It carries the block plus the suggest-or-use rules, in both the Claude and the Codex branch.  `ptp-brainstorming` is not edited.

- `ptp-learn` gains a `## Read-back` section naming the modes, the callers, the excluded runs, and the failure line.

- These outer sessions run the operation before their main run and pass part (j) when it is non-empty: `/ptp:prompt` and `/ptp:prompt-fix` (`ptp-prompt-draft`), `/ptp:brainstorm`, `/ptp:brainstorm-only`, Phase A of `ptp-brainstorm-full` (which also serves `/ptp:full` Phase 0), and `/ptp:brainstorm-decompose`'s beat-3 members.

- README read-back text, the next minor version after the one current when this slice is applied in both manifests, and a changelog row.

## Capabilities

### New Capabilities

- `learnings-read-back`: the insight listing and which runs receive it.

### Modified Capabilities

- `ptp-learn`: *The learnings resolver script* implements `--list-insights`, so no operation selector stays reserved.  The delta restates the text 0101_03 leaves and is applied after it.

- `run-at-model`: the optional part (j).

- `ptp-prompt-draft`: both commands pass part (j).  The delta is written against the requirement text 0101_02 leaves and is applied after it.

- `plugin-docs`: the README text and the version bump.

## Impact

- Excluded runs: `/ptp:brainstorm-decompose` beat 2, `/ptp:plan-multiple`, `/ptp:plan`'s inline brainstorm, and `ptp-brainstorm-full` Phase B.

- Under `off` and `learn-only`, every main-run prompt stays byte-identical to today's.

## Context

Part of splitting `ptp learns how the user answers (learning-mode, lessons, /ptp:learn)` into slices 0101_01_learn-skill-core, 0101_02_prompt-fix-lesson-recording, 0101_03_learnings-size-line, 0101_04_learnings-read-back, 0101_05_learning-mode-config-entry, 0101_06_learn-command. This slice depends on: 0101_01_learn-skill-core, 0101_02_prompt-fix-lesson-recording, 0101_03_learnings-size-line.

## Build state

GREEN
