# 0101_06_learn-command

## Context

Part of splitting `ptp learns how the user answers (learning-mode, lessons, /ptp:learn)` into slices 0101_01_learn-skill-core, 0101_02_prompt-fix-lesson-recording, 0101_03_learnings-size-line, 0101_04_learnings-read-back, 0101_05_learning-mode-config-entry, 0101_06_learn-command. This slice depends on: 0101_01_learn-skill-core, 0101_02_prompt-fix-lesson-recording, 0101_03_learnings-size-line, 0101_05_learning-mode-config-entry.

## Why

Today ptp can only learn a lesson inside a `/ptp:prompt-fix` correction.  A user who wants ptp to learn from any other exchange has no way to hand it what the model said and how they answered.

## What Changes

- New ordinary command `commands/learn.md`, holding only `## Arguments`, `## Owner` and `## Report`.  Its `## Report` ends with 0101_03's size-line sentence, verbatim.

- `skills/ptp-learn/SKILL.md` declares `Owns command: /ptp:learn` and gains a `/ptp:learn` section.

- Under `off` it starts no run and writes nothing.  It reports that learning is off, says to set `learning-mode` via `/ptp:config`, names the three opt-in values and recommends the global layer.

- Otherwise one `prompt`-family main run splits the paste into Reference and Response and returns both insights.  It writes no file.

- The outer session checks both texts appear word for word in the paste.  It then appends the lesson with source `learn` through 0101_02's append operation and relays its git report.

- An empty paste, or one the run cannot split, writes nothing.

- No branch guard.  `skills/ptp-branch-guard/SKILL.md` names `/ptp:learn` with its exemption reason.

- Registration: the router row in `skills/ptp/SKILL.md` and the `prompt` family row in `skills/ptp-config/SKILL.md`.  `/ptp:learn` also joins the family summary and the `model:` and `codex-model:` caller lists and audit row in `skills/ptp-run-at-model/`.

- `README.md`: the Prompt table, the quick-reference card, the two switch rows and the Skills list.

- Version bump to the next minor version after the one current when this slice is applied, in both manifests, with a changelog row.

## Capabilities

### New Capabilities

- `learn-command`: the `/ptp:learn` command, its off case, its main run, its write and its guard exemption.

### Modified Capabilities

- `config`: the `prompt` family gains `/ptp:learn`.

- `plugin-docs`: the README entries and the release bump.

## Impact

- No existing command changes behavior.  How `/ptp:prompt-fix` records and how read-back works stay as they are.

- `scripts/check-prompt-budgets.js` must report no new violation.  Its 8 existing violations stay out of scope.

## Build state

GREEN
