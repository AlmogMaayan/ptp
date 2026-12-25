# 0117_01_check-script

## Why

Every plan and review step runs OpenSpec validation and the compactness linter as two separate calls, and then counts words by itself.

One script that does all three gives the same answers in one short output.

## Context

Part of splitting `0117_00_one-check-command` into slices `0117_01_check-script`, `0117_02_steps-call-check-script`. This slice depends on nothing.

## What Changes

- A new script, `scripts/ptp-check.js`, takes a workspace root and a change id.  It validates the change, lints it and prints one size row per file.

- The exit code reports only validation: passed, failed, or could not run.  Lint findings and sizes never change it.

- A sizes-only mode prints only the size rows.  It works on a story folder, an epic container and one general brainstorm file.

- `scripts/ptp-compact-lint.js` can be loaded as a module, so the new script uses its counting instead of a copy.  Its own command line behaves as before.

- The workspace rules now say how a ptp script may start the OpenSpec CLI itself.

- The version goes from 0.62.0 to 0.63.0, with a README changelog row.

Not changed: no command, skill step or `scripts/ptp-test.js` calls the new script.  There is no new budget and no new finding code.

## Capabilities

### Modified Capabilities

- `compactness-linter`: gains the check script, its output, its exit codes and its sizes-only mode, and lets the linter be loaded as a module.

- `workspace`: a ptp script may start the OpenSpec CLI itself in the root it was given.

## Impact

- New files: `scripts/ptp-check.js` and `tests/cli/ptp-check.json`.

- Edited: `scripts/ptp-compact-lint.js`, `tests/cli/compact-lint.json`, `skills/ptp-workspace/SKILL.md`, both version files and `README.md`.

## Build state

GREEN
