# 0094_01_scout-map-truncate-over-cap

## Why

The scout map check fails a whole map that runs past 60 lines or 900 words.  The main run then gets no map, and the epic's scout map cache never fills.

## Context

This story is planned from the epic container `0094_00_scout-map-truncate-over-cap`, whose `brainstorm.md` holds the decision.

## What Changes

- `scripts/ptp-scout-map-check.js` truncates an over-cap map instead of failing it.  After the uncited-line strip it keeps the first 60 lines, then drops more tail lines until 900 words also holds, never below one line.  It judges the remaining rules on the kept lines, reports a new `truncated` count, and rewrites the file in place when anything was stripped or truncated.  `too-many-lines` is gone, and `too-many-words` fails only when one kept line alone is over 900 words.

- The scout pre-step hands down a truncated map and prints `scout map truncated: <n> lines` when n > 0.  Its failed-map ban spares a map that passed after stripping or truncation.

- The scout agent's `## Return` makes the caps a hard rule: count before returning, and drop the least-connected lines when over 60.

- The `sixty-one-lines` and `over-word-ceiling` CLI cases flip to exit 0, new cases pin the forgiven tail and the lone over-long line, and `ptp-run-at-model` gains a truncated-map behavior test.

- Release 0.27.1: plugin and marketplace versions and a README changelog row.

## Capabilities

### Modified Capabilities

- `brainstorm-scout`: the map check truncates instead of failing, and the agent's Return states the caps as a hard rule.
- `run-at-model`: the scout pre-step prints the truncated notice and hands the map down.

## Impact

- The cache `store` and part (i) both read the rewritten temp file, so `scripts/ptp-scout-map-cache.js`, `skills/ptp-run-at-model/references/scout-map-cache.md`, the scout gate and the brainstorm-full drop rule are unchanged.

## Build state

GREEN
