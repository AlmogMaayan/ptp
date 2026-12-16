# 0084_03_brainstorm-scout-core-handdown

## Why

Today every brainstorm main run and reviewer rebuilds the impact picture at opus prices. A cheap, read-only scout can build that map once and hand it down as an index, not as evidence. That cuts opus tokens and keeps the rule that every capsule fact is cited from code.

## Context

Part of splitting `0084_00_brainstorm-decision-quality` (brainstorm decision quality + scout) into slices. This slice depends on `0084_01_brainstorm-generation-discipline`.

- The scout restates 0084_01's bounded-search and index-only rules and names `ptp-brainstorming` as their owner. This is a by-reference dependency.
- 0084_04_01 and 0084_04_02 add the gate and the call sites, which run this slice's pre-step. 0084_05 adds `references/scout-map-cache.md` and one pointer sentence in the pre-step.
- `skills/ptp-run-at-model/SKILL.md` is at 9968 of its 10000-word hard cap. The new rules therefore go in a reference file.

## What Changes

- New `agents/ptp-brainstorm-scout.md`. It is limited to `tools: Read, Glob, Grep` and returns a capped `path:line` impact map with no conclusions. It is not a reviewer.
- New `scripts/ptp-scout-map-check.js`, which enforces the cap and is graded by `tests/cli/scout-map-check.json`.
- New `skills/ptp-run-at-model/references/scout-prestep.md`, which carries:
  - part (i), the INDEX, NOT EVIDENCE hand-down;
  - its `main=codex` inline carriage;
  - the outer-session-only pre-step;
  - the spawn-site audit verdict;
  - telemetry.
- `skills/ptp-run-at-model/SKILL.md`: one pointer bullet for part (i), after part (h). The body stays at 9980 words or fewer.
- `scripts/ptp-skill-behavior-tests.js`: a `behavior-tests.md` assertion may name a `references/*.md` file of its own skill.
- New `skills/ptp-run-at-model/behavior-tests.md`, which pins the pointer and the reference rules and includes pressure cases for uncited map claims.
- `scripts/check-prompt-budgets.js`: the agent-shape entry for the new agent.
- `skills/ptp-config/SKILL.md` and the `README.md` config table: `models.brainstorm-scout`, default `sonnet.medium`, with no `codex.*` twin.
- `skills/ptp-telemetry/references/3-the-ledger-record.md`: one write-point row and two outcome rows.
- A version bump and a README changelog entry.

## Capabilities

- `brainstorm-scout` (new): the agent and the map check.
- `run-at-model`: the hand-down and the pre-step.
- `skill-behavior-tests`: assertions that target a reference file.
- `config`: the scout model entry.
- `telemetry`: the scout write point.

## Impact

- The slice ships inert: no caller runs the pre-step. With part (i) absent, every prompt is byte-identical to today's.
- `ptp-brainstorming`, `ptp-review-loop` and the orchestrators are unchanged.

## Build state

GREEN
