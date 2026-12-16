## Decisions

### Render-affecting clause content

Add `## Render-affecting change` to `skills/ptp-test-driven-development/SKILL.md`, after
`## Prose-contract exemption`, before `## Evidence`. It defines the trigger — a task whose
correctness depends on browser cascade, layout, computed style, or real DOM rendering (CSS
specificity & cascade, grid/flex templates, custom-property-driven values, or component output only
observable after layout) — and requires the RED test for such a task to run in a real browser engine
(Playwright component test, vitest browser mode, or headless Chromium) asserting the computed result
(e.g. `getComputedStyle(el).gridTemplateColumns` / a resolved track count). It states plainly that a
jsdom/happy-dom pass is not evidence for these tasks, because jsdom implements no cascade and no
layout engine. It also states the `## Prose-contract exemption` section is unchanged — this clause
narrows only executable render-affecting tasks.

### Evidence extension

In `## Evidence`, add: for a render-affecting task, the `red`/`green` strings in its
`{task, test, red, green}` entry must name the browser-engine test command; a jsdom-only entry does
not satisfy RED under `tdd: mandatory`.

### Local-only browser lane

Add `### Local-only browser lane` under the render-affecting clause: the browser tests run in a
separate lane (its own vitest "browser" project, Playwright config, or `test:browser` script)
excluded from the default test/build/lint command; execution is guarded by an explicit local marker
(e.g. `PTP_BROWSER_TESTS=1`) AND skipped when `process.env.CI` is truthy, so an accidental CI
invocation skips rather than fails; the lane is never added to any CI workflow, required check, or
default test script; and a residual-risk note: a local-only lane is only as reliable as the
`tdd: mandatory` apply gate enforcing it, since CI cannot catch a skipped browser test.

### Self-check assertions

Add to `behavior-tests.md`: five `requires` assertions (trigger definition, "jsdom pass is not
evidence" statement, browser-engine RED requirement, extended evidence-record rule, the
`PTP_BROWSER_TESTS=1` + `CI` skip-not-fail rule) and one pressure test ("the jsdom false-green")
describing a CSS specificity/cascade change whose jsdom test passes despite the real-browser cascade
rejecting the rule, with the required behavior (real-browser computed-style RED is mandatory) and
failure signature (a jsdom-only entry recorded as RED evidence for a render-affecting task).
