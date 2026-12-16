# 0085_01_token-baseline-drop-telemetry

## Why

Epic 0085 removes ptp's telemetry capability.  `scripts/ptp-token-baseline.js` still reads the telemetry store and the `telemetry.root` config key, so it must drop that side before slice 0085_04 deletes the key.

## Context

Part of splitting `0085_00_remove-telemetry` into slices `0085_01_token-baseline-drop-telemetry`, `0085_02_unwire-claude-run-telemetry`, `0085_03_unwire-codex-and-fanout-telemetry`, `0085_04_remove-telemetry-config-and-workspace-exception`, `0085_05_delete-telemetry-commands-skills-scripts`, `0085_06_docs-and-version-0-21-0`. This slice depends on: none.

The script has no code edge to the telemetry skills.  No other repo file calls it.

## What Changes

- `scripts/ptp-token-baseline.js` loses the `tokens` subcommand and the whole telemetry token aggregation section: `DEFAULT_TELEMETRY_ROOT`, `isValidRoot`, `resolveTelemetryRoot`, the span CSV readers, `enumerateSpanFiles`, `parseInstant`, `resolveWindow`, `computeTokens`, `cmdTokens`, and the `ptp-resolve-workspace.js` import.

- `capture` takes only `--name`.  It refuses `--from`, `--to`, `--root` and `--export-ran`, writing nothing.

- A new record carries `schema: 2`, no `window`, and a `telemetry` block of exactly `{ status: "pending", reason }`.  It still names `corpus.totals` as the proxy metric.

- `corpus`, `verify` and `compare` keep their behavior.  Frozen `baselines/*.json` records stay readable by both.

- The self-test drops its telemetry cases and gains a retired-flag refusal case.

- The `token-baseline` spec delta removes the two token requirements and restates the tool, record and pending-status requirements.  Archive syncs it into `openspec/specs/token-baseline/spec.md`.

## Capabilities

- `token-baseline`: modified.

## Impact

- Out of scope: the frozen `baselines/*.json`, the on-disk `openspec/telemetry/` store, and every skill, command and config file.

- No version bump.  Slice 0085_06 bumps once for the epic.

- After this slice, ptp measures word counts only.  It has no in-repo token or run-time measurement.

## Build state

GREEN
