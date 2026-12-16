# 0085_04_remove-telemetry-config-and-workspace-exception

## Why

After 0085_01–03 no pipeline step reads a `telemetry.*` key.  `/ptp:config` still offers four of them, and `ptp-workspace` still names `openspec/telemetry` as a repo-root exception.  This slice removes that dead configuration surface.

## Context

Part of splitting `0085_00_remove-telemetry` into slices `0085_01_token-baseline-drop-telemetry`, `0085_02_unwire-claude-run-telemetry`, `0085_03_unwire-codex-and-fanout-telemetry`, `0085_04_remove-telemetry-config-and-workspace-exception`, `0085_05_delete-telemetry-commands-skills-scripts`, `0085_06_docs-and-version-0-21-0`. This slice depends on `0085_01_token-baseline-drop-telemetry`, `0085_02_unwire-claude-run-telemetry`, `0085_03_unwire-codex-and-fanout-telemetry`.

## What Changes

- `skills/ptp-config/SKILL.md`: remove the four `telemetry.*` registry entries, their menu items (menu renumbered to 32), the count sentence's `thirty-six`, the parent-shape and parent-creation clauses, the enum, string and integer paragraphs, the error-table rows, the hard rules, and every example citing a telemetry key.

- `.claude/ptp/config.json`: remove the `telemetry` block.

- `scripts/ptp-resolve-workspace.js`: re-key the self-test fixtures from `telemetry.*` to surviving keys.  Resolver code is unchanged.

- `skills/ptp-workspace/SKILL.md`: the anchoring rule names no exception, and the `telemetry.*` key-owner entry goes.  The `behavior-tests.md` pattern is re-pointed to the no-exception sentence.

- `skills/ptp-github-projects-gh/SKILL.md`: drop `telemetry.*` from the layered-contract key list.

- No file deletion, no README edit, no version bump.

## Capabilities

- `config`: three telemetry requirements removed; six requirements lose their telemetry mentions.

- `workspace`: two telemetry requirements removed; the exception list closes to zero.

## Impact

- A user's existing `telemetry` block stays in their file untouched, because the editor never removes keys.  Nothing reads it.

## Success criteria

- `node scripts/ptp-resolve-workspace.js --self-test` exits 0 once 0085_05 restores GREEN.  It is not run here because this change is RED.

## Build state

RED — the still-present `ptp-telemetry*` skills cite the removed `/ptp:config` registry entries, the `telemetry.root` validation and the `openspec/telemetry` workspace exception until `0085_05_delete-telemetry-commands-skills-scripts`
