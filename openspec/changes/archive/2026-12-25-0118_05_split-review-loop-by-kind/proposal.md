# 0118_05_split-review-loop-by-kind

## Why

A review run handles one kind of review but loads the rules of all four.  Loading only its own kind makes every review run cheaper.

## What Changes

- Three new files hold the rules of one review kind each: `references/code-kind.md`, `references/artifact-kind.md` and `references/brainstorm-kind.md`.  They follow the shape of `references/prompt-kind.md`.

- Each kind file also holds that kind's finding key.  `references/stable-finding-key.md` is deleted.

- `SKILL.md` keeps the shared steps.  Its section index tells a run to load exactly one kind file.

- Repeated text is removed on the way.  The findings, filters, exits, reports and bans stay the same.

- Commands, skills and the review agent that cite moved text name its new file.

- The version goes to 0.69.0.  The README changelog row states the words one run loads before and after, for each kind.

Not changed: `scripts/ptp-stage-record.js`, record shapes, tally rules, review rubrics, and the path and trigger of every other reference file.

## Capabilities

### Modified Capabilities

- `prompt-compaction`: allows a split by kind that rewords and removes repeats, and names the files of the review loop.

- `skill-contract`: the finding key is computed per the kind file.

- `review-loop`: the artifact review pass is in the artifact file.

- `manual-task-rubric`: the same new location.

## Impact

- `skills/ptp-review-loop/`: `SKILL.md`, the kind files, `behavior-tests.md`.

- Citing files: `agents/ptp-review.md`, `commands/review-plan.md`, the four loop commands, `commands/review-full.md`, `commands/review-plan-full.md`, `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-skill-contract/SKILL.md`.

- Tests and release: `scripts/ptp-apply-role-tests.js`, both version files, `README.md`.

## Success criteria

- In the transcript of a later review run, the run reads `SKILL.md` and the file of its own kind, and no other kind file.

## Context

Part of splitting `0118_00_review-loop-slimming` into slices `0118_01_script-lifecycle-stage-records`, `0118_02_script-code-marker-fingerprint`, `0118_03_script-review-stage-records`, `0118_04_script-review-tally`, `0118_05_split-review-loop-by-kind`. This slice depends on `0118_03_script-review-stage-records` and `0118_04_script-review-tally`.

## Build state

GREEN
