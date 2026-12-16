# Brainstorm: 0085_01_token-baseline-drop-telemetry

## Problem

Epic 0085 removes ptp's telemetry capability.

`scripts/ptp-token-baseline.js` is the one live script outside the telemetry skills that reads the telemetry store.

It also reads the `telemetry.root` config key through `resolveConfigKey` (line 306).

Slice 0085_04 deletes that key, so this script must stop reading it first.

## Decision

Trim the tool to its word-corpus side.

- Delete the `tokens` subcommand and every helper only it and `capture` used: `resolveTelemetryRoot`, `DEFAULT_TELEMETRY_ROOT`, `isValidRoot`, `enumerateSpanFiles`, the CSV readers, `parseInstant`, `resolveWindow`, `computeTokens`, and the now-unused `ptp-resolve-workspace.js` import.

- `capture` takes only `--name`.  It writes a record whose `telemetry` block is `{ status: "pending", reason }`, with a reason that says ptp no longer records telemetry.  The record names `corpus.totals` as the proxy metric, as today.

- `capture` refuses `--from`, `--to`, `--root` and `--export-ran` with a clear message and writes nothing.  Ignoring them silently would let a caller think a window was measured.

- New records drop the `window` key and stamp `schema: 2`, because the record shape changed.  Nothing reads `schema` or `window`, so the frozen `baselines/*.json` files still work with `verify` and `compare`.

- `corpus`, `verify` and `compare` stay byte-for-byte unchanged in behavior.

- Remove the telemetry self-tests (3.1, 3.2, 3.3, P3 torn rows, P3 `--root`).  Rewrite the 4.2 and 4.3 capture fixtures to the new `capture` inputs, and add a test that the retired flags are refused.

- The `token-baseline` spec delta removes the two token requirements and restates the tool, record and pending-status requirements.

## Alternatives

- **Keep `tokens` but point it at nothing.**  Rejected: it would print an empty aggregation forever, a fake zero the spec's never-fabricate rule forbids.

- **Keep `--from`/`--to` on `capture` and record the window.**  Rejected: with no aggregation a window describes nothing.  Requiring it is dead input.

- **Keep `schema: 1` and a `window: null`.**  Rejected: it pretends the old shape still holds.  A schema bump is one constant and costs readers nothing.

## Assumptions

- "Edit the local `token-baseline` spec" is done through this change's spec delta, which archive syncs into `openspec/specs/token-baseline/spec.md`.

- `verify` on the frozen records already reports drift today (source files changed since capture), so it is not a usable regression check.  The self-test is the automated check.

- The dead `notImplemented` helper is unrelated to telemetry and stays.

- No other file in the repo calls the script (grep of `ptp-token-baseline` finds only the script and frozen records).
