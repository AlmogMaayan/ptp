# 0089_01_brainstorm-always-ptp-brainstorming

## Why

Under `tdd-plugin=superpowers`, `superpowers:brainstorming` replaces `ptp-brainstorming`, so the intent-first capsule rules of 0084_01 never apply.

Brainstorming must always run `ptp-brainstorming`, while planning, TDD, debugging, verification and review keep switching.

## Context

This story is planned from the epic container `0089_00_brainstorm-always-ptp-brainstorming`, whose `brainstorm.md` is the decision, read in place.

## What Changes

- The `superpowers` skill-set directive in `skills/ptp-run-at-model/SKILL.md` keeps `ptp-brainstorming` in force, forbids `superpowers:brainstorming`, and names the six other replacement skills.  Each copy sits on one physical line so the invocation gate admits it.  `workflows/ptp-full-apply.js` carries the same text.

- The Codex closure map delivers no Superpowers text for brainstorm and only `writing-plans` for plan.

- Every brainstorm swap clause and brainstorm `superpowers-output-override` paragraph is removed from `commands/brainstorm.md`, `brainstorm-full.md`, `brainstorm-only.md`, `plan.md`, `plan-multiple.md` and `skills/ptp-brainstorm-full/SKILL.md`.  The writing-plans and analyze overrides stay.

- `skills/ptp-skill-contract/SKILL.md`'s environment section gains the brainstorming clause and records that the presence hard stop still covers every wrapped command.

- Behavior tests pin the new directive and closure map, and the plain brainstorm step.  `scripts/ptp-apply-role-tests.js` pins the workflow directive to the skill's text.

- README migration note and `tdd-plugin` row gain the brainstorming exception.  Release 0.24.0 adds one changelog row.

## Capabilities

- `run-at-model` — MODIFIED the brainstorm-commands, skill-set directive, Codex Superpowers delivery and scout-gate site requirements.

- `superpowers-migration` — MODIFIED the call-site, writing-arm override, operating-environment and coexistence requirements.

- `review-brainstorm` — MODIFIED *brainstorm-full holds one scout map across its phases*.

- `plugin-docs` — ADDED the README brainstorming exception and the 0.24.0 lockstep bump.

## Impact

- No config key is added.  `ptp-review-brainstorm*`, the gate script and the contract's "seven" count are unchanged.

- Existing capsules are not migrated.

## Build state

GREEN
