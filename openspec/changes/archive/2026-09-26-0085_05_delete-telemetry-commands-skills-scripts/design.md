# Design — 0085_05

## Invariants

- **No delta targets `specs/telemetry/`.**  The spec is deleted by hand at apply time.  A later archive of any delta against it would fail, because the file is gone.  This slice has none, and it assumes no sibling has one.

- **The citation sweep has a fixed allow-list.**  After apply, this command prints nothing:

  `git grep -n -i -E "ptp-telemetry|ptp-otel-sink|telemetry-analyze|/ptp:telemetry|commands/telemetry" -- . ":!README.md" ":!baselines" ":!openspec"`

  `README.md` belongs to 0085_06.  `baselines/` are frozen records.  `openspec/` is local and gitignored.

- **A residual left by a dependency is fixed here.**  Example: the `ptp-otel-sink.js` comment in `scripts/ptp-resolve-workspace.js`.  Remove the citation and keep the surrounding meaning.

- **No test suite; one self-test.**  Only `README.md` is RED.  Task 3.2 runs the resolver `--self-test` that 0085_04 defers to this slice, which also covers its comment edit.

## Decisions

- **Pressure-test targets.**  PT-B1 becomes "add a retry to the scout map cache write path", citing `scripts/ptp-scout-map-cache.js`'s `writeAtomic`.  That file states no retry count, so the scenario's premise still holds.  PT-B6 becomes a second status JSON file "so the status report reads faster", citing `commands/status.md`.  Both keep their six labels.

- **Cache-heal wording.**  `ptp-workflow-cache-heal` keeps its `scripts/*.js` glob, because other helper scripts still ship.  Its examples name `scripts/ptp-compact-lint.js`.  The `skills/ptp-telemetry/SKILL.md` call-site bullet is deleted.

- **Linter comment.**  The `--workspace` alias comment in `scripts/ptp-compact-lint.js` gives the reason the `compactness-linter` delta states: the flag matches the root every other ptp caller passes.
