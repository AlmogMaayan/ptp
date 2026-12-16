# 0093_01_epic-allocate-generator-gate

## Why

The epic allocator always claims numbers on the git remote, so every workspace pushes a claim ref and STOPs wherever the remote refuses it.  This slice makes the script read the `epic-id-generator` key first, and the default `self` keeps the old local scan.

## Context

Part of splitting `epic-id-generator config key (self|github, default self)` into slices `0093_01_epic-allocate-generator-gate`, `0093_02_epic-id-generator-config-docs`. This slice depends on no other slice in the epic (it builds on unarchived epic 0092).

## What Changes

- `scripts/ptp-allocate-epic.js` resolves the top-level layered key `epic-id-generator` after its `openspec/` check and before any git call.  It uses `configLayers({ cwd: root, workspaceRoot: root })` and `resolveConfigKey`.  The values are `self` (default) and `github`, matched exactly.  A missing or invalid value is skipped for that layer only.

- Under `self` the script spawns no git process.  It prints the local scan's max + 1 with an empty stderr.  `--seed` STOPs with `--seed needs epic-id-generator set to github, and it resolves to self (<layer>)`.

- Under `github` today's 0092 claim runs unchanged, including the no-remote fallback and its notice.

- The script exports `resolveGenerator(root)`.  The self-test writes `epic-id-generator: github` into each fixture workspace and points `PTP_HOME_DIR` at an empty home.  New cases cover the default, an invalid value over a valid earlier layer, layering, a non-git root under `self`, and `--seed` under `self`.

## Capabilities

### Modified Capabilities

- `epic-allocation`: a new key requirement, plus the read, claim, remote-choice, seed and self-test requirements scoped to `github`.

## Impact

- Only `scripts/ptp-allocate-epic.js` changes.  No producer call changes, since producers still run the script as §4 says.

- The §4 prose, the `/ptp:config` registry entry, the `ptp-workspace` owner row, the never-push carve-outs, the README and the 0.27.0 bump belong to `0093_02_epic-id-generator-config-docs`.  Until it lands, §4 still describes an unconditional claim, so the two slices ship together.

- The delta modifies requirements that exist only in unarchived `0092_01_epic-allocate-script`, so this change archives after it.

## Build state

GREEN
