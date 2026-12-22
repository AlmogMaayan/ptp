## Why

The shared review loop can only review files in a change folder.  The planned `/ptp:prompt-full` commands need it to review and fix a restatement that lives only in the conversation.

## What Changes

- `ptp-review-loop` accepts a fourth kind, `kind = prompt`.  The caller passes the text, the request context and the review rubric.  No change folder or change id is needed.
- Both reviewers can run the review pass: `ptp` in session, `codex` closed-book through `codex exec -s read-only`.
- The fix step edits only the passed text, in both `roles.main` directions, and touches no file.
- The kind has an `N/A` verify, a finding key that needs no file, and no artifact size check.
- Both `DONE` and `ITERATION CAP REACHED` return the latest text, the terminal state and `reviewTally`.  No marker is written, and the caller names the next command.
- `ptp-codex-mode` maps the kind `prompt` to the existing `prompt` family.
- Texts that list three loop kinds, or say every kind writes a marker, are corrected.
- Version 0.52.0 becomes 0.52.1, with one README changelog row.

The kinds `code`, `artifact` and `brainstorm` behave as before.  No command, skill, config key or rubric is added.

## Capabilities

### Modified Capabilities

- `review-loop`: adds the prompt kind, and corrects the marker, fix-dispatch, fix-target and final fix check requirements.
- `codex-mode`: the kind `prompt` uses the `prompt` family.
- `review-cycle-tally`: the prompt kind returns a tally too.
- `review-tally-format`: the caption names `prompt` for a `kind = prompt` run.
- `prompt-compaction`: fixes the Codex payload for the prompt kind.
- `effort-rubric`: the fix rubric also scores prompt findings, and a Codex prompt fix uses the `prompt` family.

## Impact

- Files: `skills/ptp-review-loop/`, `skills/ptp-codex-mode/SKILL.md`, `commands/effort.md`, the two version files and `README.md`.
- Nothing calls the new kind yet.  Slice `0112_02_prompt-full-commands` is its first caller.

## Context

Part of splitting "add /ptp:prompt-full and /ptp:prompt-fix-full with a Codex review loop" into slices 0112_01_review-loop-prompt-kind, 0112_02_prompt-full-commands. This slice depends on nothing.

## Build state

GREEN
