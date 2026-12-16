# 0091_01_scout-map-strip-uncited

## Why

The scout map check fails a whole map when even one line lacks a `path:line` citation.  The main run then gets no map, and the epic's cache stays cold.

A recent run threw away 60 lines over 5 uncited ones.

## Context

This story is planned from the epic container `0091_00_scout-map-strip-uncited`, whose `prompt.md` is the request.

## What Changes

- `scripts/ptp-scout-map-check.js` drops every non-sentinel line with no `path:line` citation before judging the map.  It reports a `stripped` count.  When lines were stripped and the rest passes, it rewrites the map file in place.  It fails with `no-cited-lines` when nothing cited remains, and with `rewrite-failed` when the rewrite cannot be written.  Every other problem still fails the map.

- The scout pre-step hands down the rewritten map and prints `scout map stripped: <n> uncited lines` when n > 0.  It still omits part (i) on a failed check, a spawn error or an empty result, and never retries.

- The scout agent's Return section says a bare `path` is not a citation.  It forbids a heading, preamble, blank line or closing line.

- The `uncited-line` CLI case becomes stripped, all-uncited and conclusion cases, and `ptp-run-at-model` gains a stripped-map behavior test.

- Release 0.25.1: plugin and marketplace versions and a README changelog row.

## Capabilities

### Modified Capabilities

- `brainstorm-scout`: the agent's citation rule and the map check's strip-and-keep behavior.
- `run-at-model`: the scout pre-step prints the stripped notice.
- `plugin-docs`: ADDED the 0.25.1 lockstep bump.

## Impact

- The cache store and part (i) both read the rewritten temp file, so `skills/ptp-run-at-model/references/scout-map-cache.md` and `scripts/ptp-scout-map-cache.js` are unchanged.

- `skills/ptp-brainstorming/SKILL.md` keeps its `path` or `path:line` rule for the capsule writer.

## Build state

GREEN
