# 0084_04_01_scout-gate-and-single-run-sites

## Why

0084_03 ships the brainstorm scout pre-step inert: no caller runs it. This slice adds a default-off gate, made of a per-invocation `scout:on|off` token and the config key `brainstorm.scout`. It also wires the three single-run brainstorm sites to that gate, so an operator can turn the scout on and the gate is proven end to end.

## Context

Part of splitting `0084_00_brainstorm-decision-quality` into slices; child 1 of the re-cut of `0084_04_brainstorm-scout-gate-and-sites`. This slice depends on `0084_03_brainstorm-scout-core-handdown`.

- The gate section goes in 0084_03's `skills/ptp-run-at-model/references/scout-prestep.md` and its `behavior-tests.md`. `SKILL.md` stays untouched, because it is at its word cap.
- `0084_04_02_scout-multi-phase-sites` wires the `/ptp:brainstorm-full`, `/ptp:plan-multiple` and `/ptp:brainstorm-decompose` sites to the § *The scout gate* section added here.

## What Changes

- `scout-prestep.md` gains `## The scout gate`:
  - The token is defined by reference to the `fast:` switch, with deltas.
  - With no token, `brainstorm.scout` decides.
  - Only the commands that name this section parse the token.
  - The gate does not depend on `tdd-plugin`.
  - A "gate off adds nothing" clause.
- New derived-surface resolver `scripts/ptp-resolve-scout-gate.js` with `--self-test`, graded by the new `tests/cli/scout-gate.json`.
- `/ptp:brainstorm`, `/ptp:brainstorm-only` and `/ptp:plan` each gain one added line. The line parses the gate in the outer session and requests the pre-step when the gate is on. `/ptp:plan` requests it only when step (a) will brainstorm inline. Three in-place edits correct exclusive "only outer" claims in `/ptp:brainstorm-only` and `/ptp:plan`. Dispatch lines are unchanged.
- `ptp-config`: a `brainstorm.scout` enum entry (`off`/`on`, default `off`) under a new `brainstorm` parent.
- `README.md`: a config row, a per-invocation switch row and a changelog entry. The manifest versions follow `design.md` § Release, a release shared with 0084_03.

## Capabilities

- `run-at-model`: the scout gate and the single-run sites.
- `config`: the `brainstorm.scout` entry.

## Impact

- With the gate off (the default), every command behaves as it does today and every spawned prompt is byte-identical.
- The resolver is not a runtime dependency: commands follow the reference prose.

## Build state

GREEN
