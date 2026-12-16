# 0101_05_learning-mode-config-entry

## Why

`learning-mode` already resolves from the config layers, but `/ptp:config` cannot set it.  The user has to hand-edit a JSON file to opt in to learning.

## What Changes

- `skills/ptp-config/SKILL.md`: a new registry entry 34, `learning-mode`.  It is a top-level `enum` at `["learning-mode"]`, labelled "Learning mode", with values in the order `off`, `learn-only`, `learn-and-suggest`, `learn-and-use` and `default: "off"`.

- Same file: the entry count says thirty-four.  The step-2 menu gains line 34.  Step 4 gains a `learning-mode` enum subsection.  The step-5 top-level-key list, the error table and the hard rules each gain a `learning-mode` line.

- The step-4 subsection says `ptp-learn` reads the key.  It says `off` is the default and learning is opt-in.  It recommends the User target (the global layer) for learning across all repos, and says a repo can opt out by setting `off` at its own layer.

- `README.md`: a `learning-mode` row in the *Key reference* table that says the same things.

- The plugin and marketplace versions move to the next minor version after the one current when this slice is applied.  The README changelog gains one row for it.

## Capabilities

### Modified Capabilities

- `config`: one new requirement for the `learning-mode` registry entry.

- `plugin-docs`: one new requirement for the README key row.

## Impact

- No script counts registry entries, so no script changes.

- `scripts/check-prompt-budgets.js` must report no new violation.  Its existing violations are out of scope.

- `/ptp:learn` and its `prompt` family row are not part of this slice.

## Context

Part of splitting `ptp learns how the user answers (learning-mode, lessons, /ptp:learn)` into slices 0101_01_learn-skill-core, 0101_02_prompt-fix-lesson-recording, 0101_03_learnings-size-line, 0101_04_learnings-read-back, 0101_05_learning-mode-config-entry, 0101_06_learn-command. This slice depends on: 0101_01_learn-skill-core, 0101_02_prompt-fix-lesson-recording, 0101_03_learnings-size-line, 0101_04_learnings-read-back.

## Build state

GREEN
