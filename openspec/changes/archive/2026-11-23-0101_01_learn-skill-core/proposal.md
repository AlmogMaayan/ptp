# 0101_01_learn-skill-core

## Why

ptp will learn how the user answers, but first the learning setting and the places lessons are stored need one owner and one code path.  This change adds that owner and a resolver script, and nothing calls them yet.

## What Changes

- New skill `skills/ptp-learn/SKILL.md`.  It owns the top-level `learning-mode` key: `off` (default), `learn-only`, `learn-and-suggest`, `learn-and-use`.  Values match exactly, and a bad value skips only that layer.  It also owns the two learnings file paths and the same-file rule.

- New script `scripts/ptp-learn.js`, run as `node scripts/ptp-learn.js [--workspace <root>]`.  It prints one JSON object with the resolved mode, its layer, both file paths, the named fallback, and whether both paths are the same file.  It never fails on a config typo.  It reserves `--append`, `--size` and `--list-insights` for slices 0101_02 to 0101_04, and any unknown argument exits 2.

- The script's `--self-test` becomes a new step, `learn-self-test`, of `scripts/ptp-test.js`.

- `scripts/ptp-resolve-workspace.js` exports `findGitRoot`, `findWorkspaceRoot` and `homeDir`.  Its behavior does not change.

- `skills/ptp-workspace/SKILL.md`: the key-owner list gains `learning-mode` with `ptp-learn`.

- `README.md` names the new skill and the new self-test.  Both manifests move to the next minor version after the one current when this change is applied, with a changelog row.

## Capabilities

### New Capabilities

- `ptp-learn`: the `learning-mode` key, the learnings file paths, the same-file rule, and the resolver script with its reserved operation selectors.

### Modified Capabilities

- `plugin-docs`: the README skill list, the self-test sentence, and the version bump.

## Impact

- No command file changes.  No command reads the key yet, so every command behaves as it does today.

- `scripts/check-prompt-budgets.js` must report no new violation.  Its 8 existing violations stay out of scope.

## Context

Part of splitting `ptp learns how the user answers (learning-mode, lessons, /ptp:learn)` into slices 0101_01_learn-skill-core, 0101_02_prompt-fix-lesson-recording, 0101_03_learnings-size-line, 0101_04_learnings-read-back, 0101_05_learning-mode-config-entry, 0101_06_learn-command. This slice depends on: none.

## Build state

GREEN
