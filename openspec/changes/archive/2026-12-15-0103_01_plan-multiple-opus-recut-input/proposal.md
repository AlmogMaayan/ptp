# 0103_01_plan-multiple-opus-recut-input

## Why

The coming opus trigger in `ptp-full` must re-cut a planned change into its own children.  Today `/ptp:plan-multiple` gives a planned change with no size halt a new epic, and a fallback runs `/ptp:plan` again over a plan that already exists.

## What Changes

- `commands/plan-multiple.md` *Inputs*: a new **opus re-cut input**, supplied by an orchestrating command the same way as the pre-resolved parallel posture.  It is never parsed from text and never inferred from `effort.md`.  Beat 1 refuses it, writing nothing, when the argument is not an existing non-container change folder, when the epic has no container `brainstorm.md`, or when `openspec/brainstorms/<id>-brainstorm.md` already exists.

- The three-modes table: the input is a third way to select re-cut mode.  A typed run on a planned id keeps fresh decomposition.

- The beat-2 prompt notes: under the input the prompt carries the marker line `opus re-cut: <id>`.

- Step 4's re-cut bullet: under the marker, `brainstorm.md` moves to `openspec/brainstorms/<parent-id>-brainstorm.md`, and `analysis.md` still moves to the first child.

- The fallback contract: under the input, no `/ptp:plan` runs, the folder stays untouched, and the report says "no split, plan kept".

- The step-6 re-cut report bullet and the re-cut hard rule name the opus re-cut.

- `skills/ptp-change-selector/SKILL.md` §4b: the heading and opening sentence name the opus re-cut beside `NEEDS SPLIT`.

## Capabilities

### Modified Capabilities

- `plan-multiple`: the opus re-cut input, its refusal, its marker, its brainstorm destination and its no-op fallback.

- `change-selector`: the sub-story rule also covers an opus re-cut.

## Impact

- No caller passes the input yet, so every current run behaves as today.

- Steps 2 and 3 of `commands/plan-multiple.md` do not change.  The cut rule is `0103_02_opus-recut-cut-rule`'s.

- A `NEEDS SPLIT` re-cut still moves `brainstorm.md` into the first child, a known drift from the `change-selector` spec's rule 1 that this slice leaves alone.

## Context

Part of splitting `if an openspec change gets model opus in effort.md, try to re-cut it into sonnet-sized changes (epic 0103_00_opus-recut-to-sonnet)` into slices `0103_01_plan-multiple-opus-recut-input`, `0103_02_opus-recut-cut-rule`, `0103_03_ptp-full-opus-trigger`, `0103_04_opus-recut-report`, `0103_05_opus-recut-docs-release`. This slice depends on: none.

## Build state

GREEN
