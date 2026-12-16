"Selftest" means `node scripts/ptp-token-baseline.js --selftest`.  All edits are in `scripts/ptp-token-baseline.js`.

## 1. Self-tests first

- [x] 1.1 In `captureRefusalsAndDegradation` and `verifyComparesRecordedState`, drop `telemetryRoot`, `fromMs`, `toMs` and `exportRan` from the capture contexts.  Assert the pending record has `schema` 2, no `window`, and telemetry keys exactly `["reason","status"]`.  Delete the `store-capture-zero` block.  verify: Selftest prints a `FAIL` line (RED).

- [x] 1.2 Replace `captureRefusesARootOverride` with a case calling `cmdCapture` once per retired flag (`from`, `to`, `root`, `export-ran`), each with a valid `name` over a fixture holding five representative changes, so the flag is the only refusal cause.  Assert exit 1 and an unchanged `fileInventory`.  verify: Selftest still reports a failure (RED).

- [x] 1.3 Delete `tokensOverFixtureStore`, `tokensDegradeHonestly`, `tornRowsAreDroppedNotPadded`, `instantsMustStateUtc`, `FIXTURE_CSV_COLUMNS` and `writeFixtureSpans`.  verify: `grep -cE "writeFixtureSpans|FIXTURE_CSV_COLUMNS|tokensOverFixtureStore|instantsMustStateUtc" scripts/ptp-token-baseline.js` prints 0.

## 2. Trim the tool

- [x] 2.1 Delete the whole "telemetry token aggregation" section (from `DEFAULT_TELEMETRY_ROOT` through `cmdTokens`), the `ptp-resolve-workspace.js` require and its comment, the `tokens` dispatch in `main`, the `tokens` lines in the header comment and `USAGE`, and the retired flags from their `capture` lines.  verify: `node scripts/ptp-token-baseline.js tokens` prints `Usage:` and exits 1.

- [x] 2.2 Rework capture: `RECORD_SCHEMA` 2; `buildRecord` writes `telemetry: { status: 'pending', reason: PENDING_REASON }` and no `window`; `PENDING_REASON` says ptp no longer records telemetry and names the word proxy; `cmdCapture` requires only `--name` and refuses each retired flag by name.  verify: Selftest ends `assertion(s) passed`, exit 0.

- [x] 2.3 Reword the header, selftest-harness and `readJsonRecordFile` comments so none mentions a telemetry store, `telemetry.root` or `resolveTelemetryRoot`.  verify: `grep -cE "resolveTelemetryRoot|DEFAULT_TELEMETRY_ROOT|enumerateSpanFiles|computeTokens|resolveConfigKey|telemetry\.root|telemetry store" scripts/ptp-token-baseline.js` prints 0.

## 3. Verification

- [x] 3.1 Final gate.  verify:
  - Selftest exits 0;
  - `node scripts/ptp-token-baseline.js capture --name zz-probe --from 2026-01-01T00:00:00Z` exits 1 and `baselines/zz-probe.json` does not exist;
  - `node scripts/ptp-token-baseline.js corpus` exits 0;
  - `git status --porcelain -- baselines` prints nothing;
  - `npx -y openspec validate 0085_01_token-baseline-drop-telemetry --strict` passes.
