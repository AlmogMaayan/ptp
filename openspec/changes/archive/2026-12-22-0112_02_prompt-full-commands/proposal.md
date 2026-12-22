# 0112_02_prompt-full-commands

## Why

`/ptp:prompt` and `/ptp:prompt-fix` show a restatement nobody checked, so the user is the first to catch a wrong or missing point.

A `-full` pair lets both reviewers check and fix the restatement before the user reads it.

## Context

Part of splitting "add /ptp:prompt-full and /ptp:prompt-fix-full with a Codex review loop" into slices 0112_01_review-loop-prompt-kind, 0112_02_prompt-full-commands. This slice depends on 0112_01_review-loop-prompt-kind.

## What Changes

- New thin commands `commands/prompt-full.md` and `commands/prompt-fix-full.md`.

- New skill `skills/ptp-prompt-full/SKILL.md`, which owns both commands, the two-run flow and the prompt review rubric.

- The first run is the unchanged `ptp-prompt-draft` restatement work.  The second runs only when the first returns a restatement.  It drives `ptp-review-loop` with `kind=prompt`: main agent, then reviewer agent, gated by `codex.mode`.

- The relay, the lesson append and the ask run once, on the fixed text.  The ask names `/ptp:prompt-fix-full`.  A capped or failed review still relays the latest text with its state and tally.

- The held-understanding definition counts both commands and holds the relayed text.

- The lists that name the prompt commands, the review-loop callers and the Codex-gated commands gain both commands.

- `README.md` and both manifests: new rows and version 0.53.0.

## Capabilities

### New Capabilities

- `ptp-prompt-full`: the two commands, their flow, rubric, gate and report.

### Modified Capabilities

- `ptp-prompt-draft`: the held understanding counts the `-full` turns.

- `ptp-prompt-write`: a `-full` turn counts as something to write.

- `config`: the `prompt` family gains both commands.

- `learnings-read-back`: both commands read insights back for the restatement run only.

- `learnings-size-line`: the line follows the question of every prompt command that asks one.

- `plugin-docs`: the README entries and the release.

## Impact

- Each reviewed `-full` turn costs two main runs and, by default, a Codex review.

- `/ptp:prompt`, `/ptp:prompt-fix` and `/ptp:prompt-new` behave as before.

- Nothing is written to `openspec/`, and no branch is cut.

## Build state

GREEN
