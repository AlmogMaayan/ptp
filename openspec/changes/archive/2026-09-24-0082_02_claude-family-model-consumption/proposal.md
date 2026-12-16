# 0082_02_claude-family-model-consumption

## Why

Five Claude command families hard-code `opus.high` as their default target.  Slice `0082_01` adds a `models.<family>` config entry for each family, but no command reads it yet.  This slice makes each family read its entry.

## What Changes

- A new reference file, `skills/ptp-run-at-model/references/family-default-target.md`, states the one resolution rule.  The order is: a valid `model:` token where a command wires it today, then the `models.<family>` entry, then the built-in `opus.high`.
- The entry is read through the `ptp-workspace` layered, forgiving reader.  A missing or invalid value leaves the earlier value in place.  The read never stops a command.
- These sites stop naming `opus.high` as their fixed default and cite their family instead:
  - `analyze`: `skills/ptp-analyze`.
  - `prompt`: `skills/ptp-prompt-draft`, `skills/ptp-prompt-write`, `skills/ptp-prompt-write-to-backlog`.
  - `brainstorm`: `commands/brainstorm.md`, `commands/brainstorm-only.md`, `skills/ptp-brainstorm-full`, `skills/ptp-review-brainstorm`, `skills/ptp-review-brainstorm-full`, and the beat-3 `/ptp:brainstorm` members in `commands/brainstorm-decompose.md`.
  - `plan-review`: `commands/review-plan.md`, `commands/review-plan-full.md`, `/ptp:review-plan-loop` in `skills/ptp-review-loop`, and the Phase A `review-plan-full` members in `skills/ptp-full`.
  - `apply-review`: `commands/review.md`, `commands/review-full.md`, and `/ptp:review-loop` in `skills/ptp-review-loop`.
- The `ptp-run-at-model` command table splits the family commands out of the `opus.high` row.
- `/ptp:full-apply` and `/ptp:full` Phase B read `models.apply-review` once per run.  A valid entry sets every story's review target.
- The `model:` and `codex-model:` tokens do not change.  The fix-work carve-out keeps its behavior.
- `plan`, `plan-multiple`, `prd*`, `review-prd*`, `backlog-*`, `review-fix`, and the `codex-review*` commands keep `opus.high`.
- Version bump and a README changelog row.

## Capabilities

- `run-at-model` — adds the family default target requirement, which also lifts `0082_01`'s "not read yet" notice from `models.<family>`.
- `full-apply-review-target` — adds the `models.apply-review` review-target requirement.
## Impact

- Skills and commands listed above, plus `skills/ptp-full-apply/SKILL.md`, `skills/ptp-full/SKILL.md` and `skills/ptp-config/SKILL.md`.
- `workflows/ptp-full-apply.js` is not changed.  Its sandbox cannot read config, so the launcher resolves the entry.
- `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`.

## Build state

GREEN

## Context

Part of splitting `per-command model/effort config entries for analyze, prompt, brainstorm, plan-review, apply-review` into slices `0082_01_per-command-config-registry`, `0082_02_claude-family-model-consumption`, `0082_03_codex-family-model-default`. This slice depends on `0082_01_per-command-config-registry`.
