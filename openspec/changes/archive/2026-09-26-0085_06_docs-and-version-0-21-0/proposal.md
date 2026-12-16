# 0085_06_docs-and-version-0-21-0

## Why

After slices 0085_01 to 0085_05, ptp has no telemetry commands, skills, scripts or config keys.  `README.md` still documents all of them, and the version still reads 0.20.0.  This slice makes the docs match the removal and cuts the epic's one release.

## Context

Part of splitting `0085_00_remove-telemetry` into slices `0085_01_token-baseline-drop-telemetry`, `0085_02_unwire-claude-run-telemetry`, `0085_03_unwire-codex-and-fanout-telemetry`, `0085_04_remove-telemetry-config-and-workspace-exception`, `0085_05_delete-telemetry-commands-skills-scripts`, `0085_06_docs-and-version-0-21-0`. This slice depends on `0085_05_delete-telemetry-commands-skills-scripts`.

Apply it last, after 0085_01 to 0085_05, because its changelog row describes all of them.

## What Changes

- `README.md` loses its telemetry text above `## Changelog`.
  - The Prerequisites "**Node** is needed only for the bundled telemetry receiver." line.
  - The `"telemetry"` line of the configuration example.
  - The four `telemetry.*` rows of the key reference.
  - The whole `## Telemetry` section and its trailing `---` rule.
  - The eight `ptp-telemetry*` names in the Skills list.
  - The `Telemetry (telemetry.mode = on)` group of the Quick-reference card.

- Historical changelog rows that mention telemetry stay unchanged.

- Release: 0.20.0 becomes 0.21.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.  One README changelog row covers the whole epic.  It is a minor bump because a public command surface is removed, as 0.19.0 was for `/ptp:prd*`.

- The repo CLAUDE.md per-change bump is met once for the epic, because the epic ships as one PR and one release.  Only this slice bumps.

- Out of scope: every code, skill, command, script and config edit.  Those belong to 0085_01 to 0085_05.

## Capabilities

- `plugin-docs` — REMOVED the five telemetry README requirements.  ADDED "README documents no telemetry surface" and the 0.21.0 lockstep bump.

## Impact

- Readers no longer see `/ptp:telemetry*` commands or `telemetry.*` keys in the README.

## Build state

GREEN
