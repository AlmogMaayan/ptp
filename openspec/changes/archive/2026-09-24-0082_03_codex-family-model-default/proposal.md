# 0082_03_codex-family-model-default

## Why

Today a Codex run with no Codex config sends no `-m` and no `-c model_reasoning_effort`.  The Codex CLI then picks its own model.

The five command families (analyze, prompt, brainstorm, plan-review, apply-review) also have no Codex setting of their own.

This slice gives each family its own Codex entry.  It also makes `gpt-6-astra--high` (`gpt-6-astra` is Codex's GPT-6 model; the bare name `astra` is rejected by the CLI) the named built-in default.

## What Changes

- `ptp-codex-mode` gains a forgiving reader for `codex.<family>` (`<model>--<effort>`, split on the last `--`).

- One per-field lookup chain is added: the family entry, then `codex.judgment.*`, then flat `codex.*`, then the built-in `gpt-6-astra` / `high`.  The chain always yields a value, so both `-m` and `-c model_reasoning_effort` are always sent.

- The read-only flag-append rule uses the chain.  A read-only site takes its family from its review kind.  This covers the reviewer phases, the `main=codex` single-pass reviewers, and the `/ptp:codex-review*` overrides.  **BREAKING:** the "both unset yields bare `codex exec -s read-only -`" contract is removed.

- `ptp-run-at-model`'s `main=codex` run uses the chain for any command in the five families.  The Codex review target resolved by `ptp-full` and `ptp-full-apply` uses the `apply-review` chain.

- Call-site prose that says "when configured" or "both unset yields exactly" is updated.  The role-test scripts assert the new invocation.

- The `codex-model:` token and `workflows/*.js` do not change.

- Version bump and a README changelog row.  The README config table gains the default.

## Build state

GREEN

## Capabilities

- Modified: `codex-mode`, `run-at-model`, `full-apply-review-target`, `config`.

## Impact

- **Skills:** `ptp-codex-mode`, `ptp-run-at-model`, `ptp-review-loop`, `ptp-review-brainstorm`, `ptp-review-prd`, `ptp-review-brainstorm-full`, `ptp-review-prd-full`, `ptp-full`, `ptp-full-apply`, `ptp-config`.

- **Commands:** `review`, `review-plan`, `review-full`, `review-plan-full`, `codex-review`, `codex-review-plan`, `codex-review-prd`, `codex-review-uncommitted`.  **Agents:** `ptp-review`.

- **Scripts:** `scripts/ptp-single-pass-role-tests.js`, `scripts/ptp-apply-role-tests.js`.

- **Docs/manifests:** `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`.

## Context

Part of splitting `per-command model/effort config entries for analyze, prompt, brainstorm, plan-review, apply-review` into slices `0082_01_per-command-config-registry`, `0082_02_claude-family-model-consumption`, `0082_03_codex-family-model-default`. This slice depends on `0082_01_per-command-config-registry`.
