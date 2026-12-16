# 0085_03_unwire-codex-and-fanout-telemetry

## Why

Two contracts carry a relaxation that exists only for telemetry: the `-c otel.*` arguments on `codex exec`, and the fan-out exception for writes into the shared telemetry store.  Epic 0085 removes telemetry, so both relaxations go.  With telemetry off by default, removing them changes no behaviour.

## Context

Part of splitting `0085_00_remove-telemetry` into slices `0085_01_token-baseline-drop-telemetry`, `0085_02_unwire-claude-run-telemetry`, `0085_03_unwire-codex-and-fanout-telemetry`, `0085_04_remove-telemetry-config-and-workspace-exception`, `0085_05_delete-telemetry-commands-skills-scripts`, `0085_06_docs-and-version-0-21-0`. This slice depends on: none.

## What Changes

- `skills/ptp-codex-mode/SKILL.md`: delete the telemetry relaxation paragraph, the "Both `codex exec` call sites, one rule" paragraph, the "Telemetry: bracketing a read-only `codex exec` window" section and the summary bullet on the telemetry relaxation.  The `codex exec` line is always the non-telemetry rendering.  The Orthogonality note now names the canonical rule instead of "This rule".

- `skills/ptp-parallel-fanout/SKILL.md`: delete condition 1's closed exception, its table and its summary bullet.  Drop the `ptp-telemetry` and `telemetry.mode` mentions in the config and batching text.

- `commands/plan-multiple.md` (condition 1 row), `commands/brainstorm-decompose.md` (step 1) and `skills/ptp-full/SKILL.md` (Phase A step 2): drop the exception wording.

- Spec deltas for `codex-mode`, `parallel-fanout`, `plan-multiple`, `full-plan` and `brainstorm-decompose`.

- No version bump.  `0085_06_docs-and-version-0-21-0` owns it.

## Capabilities

- `codex-mode`: the telemetry requirement is removed.
- `parallel-fanout`: condition 1 loses its exception; the ledger-verification requirement is removed.
- `plan-multiple`, `full-plan`, `brainstorm-decompose`: condition 1 wording loses the exception.

## Impact

- No behaviour change while `telemetry.mode` is off, which is the default and this repo's setting.
- `ptp-telemetry` prose that cites these sections stays stale until `0085_05_delete-telemetry-commands-skills-scripts` deletes it.

## Build state

GREEN
