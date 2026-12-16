# 0084_05_brainstorm-scout-map-cache

## Why

Repeated brainstorms in the same epic make the scout rebuild the same impact map from scratch. A persistent per-epic cache lets the scout start from its prior map. The cache is invalidated when the content hash of any cited file changes. It is never trusted as evidence: the scout always re-runs, and only its fresh, checked map reaches a main run.

## Context

Part of splitting `0084_00_brainstorm-decision-quality` into slices. This slice depends on `0084_03_brainstorm-scout-core-handdown` and `0084_04_02_scout-multi-phase-sites`.

These dependencies are by reference; the siblings are not yet applied.
- 0084_03 owns the scout agent, `scripts/ptp-scout-map-check.js`, part (i), the *Brainstorm scout pre-step* in `skills/ptp-run-at-model/references/scout-prestep.md`, and `skills/ptp-run-at-model/behavior-tests.md`.
- 0084_04_01 owns the gate that governs the pre-step.
- 0084_04_02 runs the pre-step once per multi-run flow.
- `skills/ptp-run-at-model/SKILL.md` sits at about 9979 of its 10000-word cap after 0084_03, so this slice adds no words to it.

## What Changes

- New `scripts/ptp-scout-map-cache.js`, zero-dependency, with two subcommands:
  - `lookup` returns `hit`, `miss` or `invalidated`, using a sha256 per cited file.
  - `store` persists the checked map and reports a line diff against the prior map.
- New `tests/cli/scout-map-cache.json` covering the cache hit, invalidation on a hash change, the re-run/diff path, the change-folder drop and usage errors.
- New `skills/ptp-run-at-model/references/scout-map-cache.md`, which owns the cache procedure. `scout-prestep.md` gains one pointer line to it before the scout spawn.
- `skills/ptp-run-at-model/behavior-tests.md` gains assertions and pressure cases for the new file.
- `agents/ptp-brainstorm-scout.md` `## Inputs` gains an optional prior map, which the scout re-verifies line by line.
- Cache location: `<workspace>/openspec/scout-cache/<epic>.{md,json}`, plus a writer-maintained `.gitignore`. It is not a change artifact.
- A version bump and a README changelog entry.

## Capabilities

- `brainstorm-scout`: the map cache script, and the scout's handling of a prior map.
- `run-at-model`: the pre-step consults the cache.

## Impact

- The cache is consulted only inside the pre-step. With the gate off (the default), no cache call is made and every prompt stays byte-identical.
- No config key, telemetry row, command edit or `SKILL.md` edit.

## Build state

GREEN
