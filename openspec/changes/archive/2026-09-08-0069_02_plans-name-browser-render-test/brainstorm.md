## Decision

Extend `skills/ptp-writing-plans/SKILL.md`'s testability-shape rule — "Every checkbox additionally
declares its testability through exactly one of two shapes, chosen by whether it changes executable
behavior" — so that when a checkbox is **render-affecting** (per the trigger `0069_01` defines in
`ptp-test-driven-development`), the executable-behavior shape's `verify:` clause must name the
**browser-engine** test file and case (not a jsdom/happy-dom one), and must reflect its RED→GREEN,
consistent with the existing "names the specific test file and test case" rule
(`skills/ptp-writing-plans/SKILL.md`, testability-shape section). This is additive: it narrows which
test file a render-affecting checkbox may name, it does not add a third shape. The existing
prose-exempt shape and the manual-task ban (owned by `tasks-authoring`) are unchanged — an automated
browser test is an allowed, and now required, substitute for a render-affecting task; "check in the
browser" remains banned. Add a matching spec delta to the `tasks-authoring` capability (which owns
the testability-shape requirement per `openspec/specs/tasks-authoring/spec.md`) and extend
`skills/ptp-writing-plans/behavior-tests.md` with a self-check assertion.

## Alternatives

- Add a third testability shape ("render-affecting") alongside the existing two — rejected: a
  render-affecting checkbox still changes executable behavior, so it already falls under the
  existing "names the specific test file and case" shape; a third shape would duplicate that
  branch rather than narrow it.
- Enforce the browser-engine-naming rule only at apply time (in the evidence array), leaving
  `tasks.md` authoring unconstrained — rejected: the request explicitly asks for the checkbox itself
  to name the automated browser test "consistent with the existing 'each checkbox names the
  automated check' rule", and catching the gap at plan time (before any code is written) is cheaper
  than catching it only at apply time.

## Assumptions

- "Render-affecting" is defined once, in `0069_01` (the ptp-test-driven-development slice), and this
  slice only *consumes* that term — it does not redefine the trigger. `0069_02` depends on `0069_01`.
- The existing "no manual tasks / no 'check in the browser'" ban (`tasks-authoring` capability) is
  about a **human** performing the check; an automated Playwright/vitest-browser-mode test that the
  implementing agent runs and reads programmatically is not "checking in the browser" in that banned
  sense, and the request confirms automated browser tests are allowed.
