# 0103_05_opus-recut-docs-release

## Why

Epic 0103 adds an always-on opus re-cut to `ptp-full`, but the README and the plugin version do not mention it yet.

Project `CLAUDE.md` requires a version bump and a README update on every change.

## What Changes

- `README.md:210-211`: the `/ptp:full` and `/ptp:full-plan` cells say an explicitly `opus`-rated slice is offered one best-effort re-cut aimed at sonnet-rated children, and a declined attempt is a no-op.

- `README.md:393`: one `0.40.0` changelog row above the `0.39.0` row summarizes the epic, tagged `0103_01–0103_05`.

- `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11` move from `0.39.0` to `0.40.0`.

- No config key, no README config-table row and no `skills/ptp-config/SKILL.md` change.  The exact README text is in `design.md`.

## Context

Part of splitting `if an openspec change gets model opus in effort.md, try to re-cut it into sonnet-sized changes (epic 0103_00_opus-recut-to-sonnet)` into slices `0103_01_plan-multiple-opus-recut-input`, `0103_02_opus-recut-cut-rule`, `0103_03_ptp-full-opus-trigger`, `0103_04_opus-recut-report`, `0103_05_opus-recut-docs-release`. This slice depends on `0103_04_opus-recut-report`.

## Capabilities

### Modified Capabilities

- `plugin-docs`: the README rows, the `0.40.0` changelog row and the lockstep bump.

## Impact

- Docs and manifests only.  No command, skill, script or behavior changes in this slice.

- This is the epic's only version bump and its only changelog row.

## Build state

GREEN
