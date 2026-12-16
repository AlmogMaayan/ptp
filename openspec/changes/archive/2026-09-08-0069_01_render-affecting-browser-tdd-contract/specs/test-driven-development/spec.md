## ADDED Requirements

### Requirement: The skill defines a render-affecting change and requires a real-browser RED test for it

The skill SHALL define a **render-affecting change** as a task whose correctness depends on browser
cascade, layout, computed style, or real DOM rendering — including CSS specificity and cascade,
grid/flex templates, custom-property-driven values, or component output only observable after
layout.

For a render-affecting task, the skill SHALL require the RED step to run in a real browser engine
(for example a Playwright component test, vitest browser mode, or headless Chromium) and to assert
the computed result (for example `getComputedStyle(el).gridTemplateColumns` or a resolved track
count) rather than a jsdom or happy-dom assertion. The skill SHALL state plainly that a jsdom or
happy-dom pass is not evidence for a render-affecting task, because jsdom implements no CSS cascade
and no layout engine.

The skill SHALL state that the `## Prose-contract exemption` section is unchanged by this
requirement, and that this requirement narrows only executable render-affecting tasks.

#### Scenario: A render-affecting task's RED test names a real browser engine

- **WHEN** a task is render-affecting (its correctness depends on browser cascade, layout, computed
  style, or real DOM rendering)
- **THEN** the skill requires its RED test to run in a real browser engine and assert the computed
  result, and states that a jsdom/happy-dom pass is not evidence for it

#### Scenario: The prose-contract exemption is unaffected

- **WHEN** a change alters no executable behavior (documentation-only or a prose contract)
- **THEN** the render-affecting requirement does not apply, and the existing `## Prose-contract
  exemption` section governs the RED step exactly as before

### Requirement: The evidence record names the browser-engine command for a render-affecting task

The skill SHALL require that, for a render-affecting task, the `red` and `green` strings in its
`{task, test, red, green}` evidence entry name the browser-engine test command, and SHALL state that
a jsdom-only entry does not satisfy the RED requirement for that task under `tdd: mandatory`.

#### Scenario: A jsdom-only entry does not satisfy RED under mandatory tdd

- **WHEN** `tdd` resolves to `mandatory` and a render-affecting task's `tests` entry names only a
  jsdom or happy-dom command in `red`
- **THEN** the skill requires that entry to be rejected as insufficient RED evidence for that task

### Requirement: The browser lane runs only in local dev, guarded and excluded from CI

The skill SHALL require the render-affecting browser test(s) to run in a separate lane — its own
vitest "browser" project, a dedicated Playwright config, or a dedicated `test:browser` script —
excluded from the default test, build, and lint command, so CI never needs a headless browser
installed.

The skill SHALL require execution of that lane to be guarded by an explicit local marker (for
example `PTP_BROWSER_TESTS=1`) AND to be skipped when `process.env.CI` is truthy, so that an
accidental CI invocation skips rather than fails. The skill SHALL forbid adding the browser lane to
any CI workflow, required check, or default test script.

The skill SHALL state the residual risk plainly: a local-only lane is only as reliable as the
`tdd: mandatory` apply gate that enforces it, since CI cannot catch a skipped browser test.

#### Scenario: An accidental CI invocation skips rather than fails

- **WHEN** the browser lane's guard is evaluated and `process.env.CI` is truthy
- **THEN** the skill requires the lane to skip rather than fail, regardless of whether the local
  marker is also set

#### Scenario: The browser lane is never wired into CI

- **WHEN** CI workflow files, required checks, or the default test/build/lint script are inspected
- **THEN** none of them invoke the browser lane
