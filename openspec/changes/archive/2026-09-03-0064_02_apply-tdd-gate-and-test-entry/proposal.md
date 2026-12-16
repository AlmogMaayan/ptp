# Consume the `tdd` key in apply: conditional TDD, a test-evidence record, and a project suite

## Why

`0064_01` landed the `tdd` key resolve-only. This slice makes the apply stage its first consumer:
under `tdd: mandatory` TDD becomes enforceable for executable-code tasks, and every apply run gains a
durable, auditable record of the test evidence behind each checked task. It also gives ptp's own repo
a single dogfooding suite.

## What Changes

- **`agents/ptp-apply.md` and `commands/apply.md`** resolve `tdd` via `ptp-workspace`'s forgiving
  layered read (default `advisory`): under `mandatory` the executor MUST load
  `ptp-test-driven-development` for any task touching executable code (never a prose-only task); under
  `advisory` the existing MAY is unchanged.
  `ptp-verification-before-completion` stays MAY. The test-first sentence in `agents/ptp-apply.md`
  step 3 is mirrored into `commands/apply.md` step 3 with the same conditional, so both paths state one protocol.
- **The apply stage record** gains an optional `tests` array — one entry per task, either
  `{ task, test, red, green }` or `{ task, exempt: "prose contract", reader }`. Under `mandatory`, a
  task touching executable code with neither a `red` nor a valid `exempt` entry may not be checked
  `[x]`; the executor returns `stageReached: "blocked"` naming it in `notes`. Under `advisory`, entries
  are recorded when tests ran but never gate on their absence. The return contract
  `{ stageReached, tasksChecked, tasksTotal, validationPassed, notes }` stays byte-identical — evidence
  lives only in `stages/apply.json` — and `ptp-full-apply`'s halt gate keeps reading the returned value.
- **`scripts/ptp-test.js`** (new) runs `ptp-skill-behavior-tests.js`, `check-prompt-budgets.js`,
  `sync-openspec-skills.js --check`, and `ptp-compact-lint.js --assume-contract=ptp-compact` in order,
  one pass/fail line per step, non-zero on any failure. The apply files point final verification at it
  **only when the workspace root is the ptp repo itself**; a consuming project's generic path is
  unchanged. A README line documents it.
- **`skills/ptp-test-driven-development/behavior-tests.md`** gains a `red-green-record-shape` `requires`
  assertion and an "advisory is not silence" pressure test, made RED→GREEN by a short `## Evidence`
  section in `ptp-test-driven-development/SKILL.md`.

## Build state

GREEN

## Context

The `mandatory` gate is enforced from the executor's own per-task knowledge at check-off, never by
reading `stages/apply.json` — the `tests` array only records the decision — so the "stage entries
other than the code record are strictly non-deciding" invariant holds.

Part of splitting `Strengthen ptp's TDD discipline and add a tdd config key that makes it enforceable`
into slices `0064_01_tdd-config-key`, `0064_02_apply-tdd-gate-and-test-entry`,
`0064_03_review-tdd-enforcement`, `0064_04_planner-testability-and-effort`, `0064_05_version-bump`.
This slice depends on `0064_01_tdd-config-key`.
