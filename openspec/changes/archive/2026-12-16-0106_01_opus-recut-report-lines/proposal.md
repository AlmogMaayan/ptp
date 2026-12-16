# 0106_01_opus-recut-report-lines

## Why

The `ptp-full` terminal report says nothing when the opus re-cut declines a slice (`skills/ptp-full/SKILL.md:215`, `:303-304`).  So a user cannot tell a skipped re-cut from one that never ran.

## What Changes

- `skills/ptp-full/SKILL.md` *Terminal report*: a new **Opus re-cut** bullet after *Auto re-cut slices*, whose own render rule is unchanged.  It renders on every report once Phase A has started, with one line per relevant slice and one summary line.

- An opus-rated slice, or one with a missing or unparseable `effort.md` line 1, reads `split into …` or `not split, because <reason>`.  A slice a STOP left unwalked reads `did not run`.  A slice added after the pass reads `not checked`.  With no slice ids the section is the "did not run" summary alone.  The Phase 0 STOP and the Codex-missing report render none.

- `skills/ptp-full/SKILL.md:215` and `:303-304`: the two silence rules go.

- `skills/ptp-full/references/opus-recut.md`: a new *Report outcomes* section.  It names the outcome the pass keeps in session for each walked slice, and every reason, including separate ones for sonnet, haiku and an unreadable line 1.

- `README.md` `/ptp:full` and `/ptp:full-plan` rows, a `0.42.0` changelog row, and version `0.42.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.

## Capabilities

### Modified Capabilities

- `full-plan`: a new requirement for the *Opus re-cut* section, and changes to *Terminal report names every auto re-cut slice* and *Phase A offers an explicitly opus-rated slice an optional re-cut*.

## Impact

- `skills/ptp-full/SKILL.md` grows by about 200 words, from about 8,356 toward its 10,000 cap.

- `scripts/check-prompt-budgets.js` keeps its 8 existing backlog-command violations and gains none.

- The pass writes no file, and `stages/`, `/ptp:status` and `commands/review-plan-full.md` do not change.

- Slice `0106_04_opus-recut-record-writer` also modifies *Phase A offers an explicitly opus-rated slice an optional re-cut*, so its `MODIFIED` block must start from this slice's text.

## Context

Part of splitting epic 0106 (report and record the opus re-cut) into slices 0106_01_opus-recut-report-lines, 0106_02_opus-recut-stage-record-kind, 0106_03_drop-split-parent-stages, 0106_04_opus-recut-record-writer. This slice depends on nothing.

## Build state

GREEN
