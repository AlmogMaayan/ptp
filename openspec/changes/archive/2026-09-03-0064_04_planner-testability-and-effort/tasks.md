# Tasks — 0064_04_planner-testability-and-effort

> Prose edits get a grep-assertion RED (fails before the edit, passes after); the fixture gets a real
> RED→GREEN via `node scripts/ptp-skill-behavior-tests.js`. Shares no file with `0064_02`; only the
> epic's slice order is relied on, for the `tdd` key `0064_01` landed.

## 1. Fixture + the two checkbox shapes (Change 4, RED→GREEN)

- [x] 1.1 Create `skills/ptp-writing-plans/behavior-tests.md` (new) to the shape
      `skills/ptp-test-driven-development/behavior-tests.md` uses: one `json` fence declaring
      `skill: ptp-writing-plans` with one `requires` assertion `prose-exempt-marker` (pattern matches the
      `[prose-exempt: …]` marker bound to a reader) plus one pressure-test section carrying all four
      labels — **before** 1.2. verify (RED): `node scripts/ptp-skill-behavior-tests.js` exits non-zero on
      the unmatched `prose-exempt-marker` assertion.
- [x] 1.2 In `skills/ptp-writing-plans/SKILL.md`, add the two checkbox shapes to the `## Every checkbox`
      section: a behavior-changing checkbox ends its `verify:` clause naming the specific test file and
      test case; a prose-only checkbox carries `[prose-exempt: <reader it binds>]` naming its reader.
      `[prose-exempt: plan authors of ptp-writing-plans]`. verify (GREEN):
      `node scripts/ptp-skill-behavior-tests.js` passes.

## 2. tasks-authoring spec delta (Change 4)

- [x] 2.1 `specs/tasks-authoring/spec.md` MODIFIED requirement *tasks.md checkboxes are concise and carry
      their own automated verification* adds the two shapes (SHALL/MUST) and their scenarios, reproducing
      the base body verbatim. `[prose-exempt: openspec strict validator + review-plan rubric]`. verify:
      `npx -y openspec validate 0064_04_planner-testability-and-effort --strict` passes.

## 3. review-plan enforcement (Change 4)

- [x] 3.1 In `commands/review-plan.md`, resolve `tdd` once per pass (forgiving layered read, default
      `advisory`) and, inside block-condition 5 beside the banned-manual-task sub-check, flag a
      behavior-changing checkbox carrying neither shape: High under `mandatory`, Medium under `advisory`;
      block list stays eight. `[prose-exempt: ptp-review-plan rubric run]`. verify:
      `grep -c '\[prose-exempt' commands/review-plan.md` >= 1 and `grep -ci 'tdd' commands/review-plan.md` >= 1.

## 4. effort round-down signal refresh (Change 7)

- [x] 4.1 In `commands/effort.md`, replace the step-2 note (~line 38) and the step-3 signal row (~line 58)
      so the EFFORT round-down keys on every behavior-changing checkbox already naming its test case;
      leave the governed step-4 round-down trigger unchanged. `[prose-exempt: /ptp:effort scorer]`.
      verify: `grep -c 'names its' commands/effort.md` >= 1 and `grep -c 'check/run/expect' commands/effort.md`
      equals 0.

## 5. Whole-slice verification

- [x] 5.1 verify: `npx -y openspec validate 0064_04_planner-testability-and-effort --strict` passes and
      `node scripts/ptp-skill-behavior-tests.js` passes (the `ptp-writing-plans` fixture GREEN and every
      other fixture still clean).
