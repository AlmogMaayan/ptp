# 0082_01_per-command-config-registry

## Why

Five command families hard-code `opus.high`, and Codex runs have no per-family setting at all.  This slice adds the config entries that let a user choose a model and effort per family.  Consumption comes in later slices.

## Context

Part of splitting `per-command model/effort config entries for analyze, prompt, brainstorm, plan-review, apply-review` into slices `0082_01_per-command-config-registry`, `0082_02_claude-family-model-consumption`, `0082_03_codex-family-model-default`. This slice depends on none.

## What Changes

- `skills/ptp-config/SKILL.md` gains ten `string`-kind registry rows and ten menu lines, which takes the count from 24 to 34:
  - `models.analyze`, `models.prompt`, `models.brainstorm`, `models.plan-review`, `models.apply-review` (Claude, value `<model>.<effort>`, default `opus.high`).
  - `codex.analyze`, `codex.prompt`, `codex.brainstorm`, `codex.plan-review`, `codex.apply-review` (Codex, value `<model>--<effort>`, default `gpt-6-astra--high`).
- Value validation reuses existing token rules **by reference**:
  - `models.*` values use the `model:` grammar in `skills/ptp-run-at-model/SKILL.md`.
  - `codex.<family>` values use the grammar in `skills/ptp-run-at-model/references/codex-model-token.md`.
  - Both source files stay unchanged.
- A new `models` parent gets not-an-object STOP and create-if-absent rows.  The `codex.<family>` strings sit beside `codex.mode`, `codex.model`, `codex.reasoningEffort` and the `codex.judgment`/`codex.mechanical` objects, and never touch them.
- A family-to-command membership table is defined in the skill.  The editor states that no command reads these keys yet.
- The target label "global" becomes "User" (wording only).
- Release: `plugin.json` and `marketplace.json` go to `0.18.0`.  The README gains a changelog row and key-reference rows.

## Capabilities

- `config` — ADDED requirement for the per-family model entries.

## Impact

- The `model:` and `codex-model:` tokens are not modified.  No command behavior changes.

## Build state

GREEN
