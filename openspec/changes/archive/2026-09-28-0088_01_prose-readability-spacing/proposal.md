# 0088_01_prose-readability-spacing

## Why

`skills/ptp-artifact-contract/SKILL.md` §4 rule 3 asks for a blank line between prose *lines*, so a hard-wrapped sentence gets split mid-sentence instead of ending in a clean paragraph break.

No writer points at §4, and its scope misses `prompt.md` and `openspec/brainstorms/*.md`.

## Context

This story is planned from the epic container `0088_00_prose-readability-spacing`, whose `brainstorm.md` is the decision, read in place.

## What Changes

- §4 rule 3 becomes "blank line between sentences".  Each sentence, or a small group where a later sentence only makes sense right after the one before, ends with a paragraph break.  A sentence is never split at a hard wrap.

- §4's scope sentence names `prompt.md` and the change-agnostic `openspec/brainstorms/*.md`.

- One verbatim pointer sentence to §4 lands in eight writer sites: `ptp-brainstorming`, `ptp-writing-plans`, `ptp-analyze`, `ptp-prompt-write`, `commands/brainstorm.md` step 7, `commands/brainstorm-only.md` step 6, `ptp-brainstorm-full` Phase A item 5, and `commands/plan.md` step 3.

- Release 0.23.0: both manifests move from `0.22.2`, and the README gains one changelog row.

## Capabilities

- `compact-artifact-contract` — MODIFIED *The contract states a prose-readability rule for change-folder markdown* for the sentence-boundary wording and the wider scope.

- `plugin-docs` — ADDED the 0.23.0 lockstep bump.

## Impact

- Rules 1, 2 and 4 and the list, code and table exemptions are unchanged.

- Existing and archived files are not reformatted.  No linter enforces the rule.

## Build state

GREEN
