# 0084_01_brainstorm-generation-discipline

## Why

`ptp-brainstorming` tells the agent to read "the files, specs, and commands the request names" and to compare material alternatives. It is silent on several things:
- establishing intent before adopting an implementation idea,
- preferring the existing architecture,
- walking the flow,
- when to stop inspecting.

It also treats specs as evidence. The result is decisions that miss impact or add parallel mechanisms, and opus tokens spent on unbounded reading.

## Context

Part of splitting `0084_00_brainstorm-decision-quality` (brainstorm decision quality + scout) into slices. This slice has no dependencies.

Slice 0084_03 later hands the scout the same bounded-search rule.

## What Changes

- `skills/ptp-brainstorming/SKILL.md`, which is generation text only under `tdd-plugin=ptp`:
  - Intent first.
  - Inspection phrased as a bounded search, carrying the stopping rule and outline reads.
  - Specs, prior brainstorms and `analysis.md` used as an index only, with a spec/code mismatch recorded as an Assumption.
  - A Decide section: the existing-architecture preference, the deliberate "materially simpler or more native" question, material alternatives only, and a mental flow walk before choosing.
  - Interactive-only question limits.
  - These replace "Inspect before deciding" and "Alternatives", keeping the body under 500 words with no budget exception.
- The capsule stays `## Decision` / `## Alternatives` / `## Assumptions`. Impact or flow context appears only as a clause inside them.
- `skills/ptp-brainstorming/pressure-tests.md` gains PT-B6 to PT-B9: intent vs implementation, reuse vs a parallel abstraction, no false complexity on a small change, and a compact capsule.
- New `skills/ptp-brainstorming/behavior-tests.md`, run by the existing `scripts/ptp-skill-behavior-tests.js`.
- Release: bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a README changelog entry.
- Unchanged:
  - the `tdd-plugin=superpowers` dispatch lines,
  - the `ptp-run-at-model` skill-set directive,
  - `ptp-review-brainstorm`, which 0084_02 owns,
  - every orchestrator.

## Capabilities

- `ptp-brainstorming`
  - ADDED: behavior-test fixture.
  - MODIFIED: mode, inspection and decision, capsule, and pressure-test requirements.

## Impact

- Every `tdd-plugin=ptp` brainstorm decides under the new discipline. Callers and capsule consumers still see the same three headings.

## Build state

GREEN
