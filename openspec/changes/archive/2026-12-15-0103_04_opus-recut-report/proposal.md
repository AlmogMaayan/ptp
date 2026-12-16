# 0103_04_opus-recut-report

## Why

Slice `0103_03_ptp-full-opus-trigger` adds an opus trigger to `ptp-full`'s auto re-cut, but the terminal report still names only the `NEEDS SPLIT` and budget triggers.

A user cannot see an opus split, the ratings its children got, or an attempt that kept the slice at opus.

## What Changes

- `skills/ptp-full/SKILL.md`, *Terminal report*, the *Auto re-cut slices* bullet only.

- The bullet names `opus` as the trigger of an opus split, beside `NEEDS SPLIT` and the budget halt's state.  It points to `skills/ptp-full/references/opus-recut.md` for the term "opus trigger".

- For an opus split it relays each child's own apply rating from the re-cut's step-6 report.  It marks as kept a successfully planned child rated `opus` or whose `proposal.md` build state is `RED`.

- It names each opus fallback and each failed opus attempt.  A failed attempt reached `/ptp:plan-multiple`, neither split nor fell back, and did not STOP the run.

- No opus decline, fallback or failed attempt is named as a stopped lineage or recommends `/ptp:plan-multiple <id>`.  A decline that never reached `/ptp:plan-multiple` is not named.

## Capabilities

### Modified Capabilities

- `full-plan`: the requirement *Terminal report names every auto re-cut slice*.

## Impact

- `skills/ptp-full/SKILL.md` grows by about 115 body words, from about 8,230 after `0103_03_ptp-full-opus-trigger` (8,061 before it) to about 8,345, under its 10,000 cap.

- `scripts/check-prompt-budgets.js` keeps its 8 existing backlog-command violations and gains none.

- No other section of `skills/ptp-full/SKILL.md` changes, and no version or changelog changes.  Slice `0103_05_opus-recut-docs-release` owns those.

## Context

Part of splitting `if an openspec change gets model opus in effort.md, try to re-cut it into sonnet-sized changes (epic 0103_00_opus-recut-to-sonnet)` into slices `0103_01_plan-multiple-opus-recut-input`, `0103_02_opus-recut-cut-rule`, `0103_03_ptp-full-opus-trigger`, `0103_04_opus-recut-report`, `0103_05_opus-recut-docs-release`. This slice depends on `0103_03_ptp-full-opus-trigger`.

## Build state

GREEN
