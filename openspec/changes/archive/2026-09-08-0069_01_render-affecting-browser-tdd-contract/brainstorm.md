## Decision

Add a "render-affecting change" clause to `skills/ptp-test-driven-development/SKILL.md`, sitting
beside the existing `## Prose-contract exemption` section. It defines the trigger (correctness
depends on browser cascade/layout/computed style/real DOM rendering: CSS specificity & cascade,
grid/flex templates, custom-property-driven values, post-layout-only output), requires the RED test
for such a task to run in a real browser engine and assert computed output (`getComputedStyle`, a
resolved track count, etc.), and states plainly that a jsdom/happy-dom pass is not evidence for
these tasks (`skills/ptp-test-driven-development/SKILL.md:20-29` — RED/verify-the-failure say
nothing today about *which* engine, which is exactly the gap the motivating incident exposed:
`.block-projects-grid--directory`'s jsdom test passed while the real-browser cascade produced no
visual effect). Extend the `## Evidence` section (`SKILL.md:64-73`) so a render-affecting task's
`{task, test, red, green}` entry names the browser-engine command in `red`/`green`, and a jsdom-only
entry does not satisfy RED under `tdd: mandatory`. Add an environment-gating subsection specifying
the lane is local-dev-only: its own vitest "browser" project / Playwright config / `test:browser`
script, excluded from the default test/build/lint command, guarded by an explicit local marker
(`PTP_BROWSER_TESTS=1`) AND skipped when `process.env.CI` is truthy — an accidental CI invocation
SKIPs, never fails — never added to any CI workflow, required check, or default script. State the
residual risk plainly: a local-only lane is only as reliable as the apply gate (`tdd: mandatory`)
enforcing it, since CI cannot catch a skipped browser test. Extend
`skills/ptp-test-driven-development/behavior-tests.md` with assertions for the new clause, following
the existing per-skill self-check pattern (`scripts/ptp-skill-behavior-tests.js` reads that file).

Leave the `## Prose-contract exemption` section (`SKILL.md:50-62`) unchanged — this clause narrows
only *executable* render-affecting tasks; a documentation-only change is still governed by the
existing exemption.

## Alternatives

- Add render-affecting detection as a new standalone skill rather than a clause inside
  `ptp-test-driven-development` — rejected: TDD already owns the RED/GREEN cycle and the evidence
  record shape (`SKILL.md:64-73`); a separate skill would either duplicate that shape or need every
  TDD-consuming step to additionally load a second skill, which the existing per-skill budget and
  agent-neutrality delivery modes (`ptp-skill-contract`) don't need for one clause.
- Require the browser lane to run in CI too (stronger evidence, no local-only gap) — rejected: the
  request states this explicitly as ONLY local dev, since CI environments would need a headless
  browser installed and this is a TDD-dimension change, not a CI-infrastructure change; the
  residual-risk note documents the trade rather than closing it.
- Silently treat any jsdom pass as sufficient evidence and rely on human review to catch cascade bugs
  — rejected: this is exactly the motivating incident (jsdom passed, closed-book review passed, the
  bug shipped) — a repeatable static-review blind spot that only a real-browser computed-style
  assertion can catch.

## Assumptions

- ptp itself has no `package.json`/vitest/Playwright config (`skills/` is markdown-only) — this
  clause is a *contract* a consuming project's TDD setup must satisfy, not literal config files
  landing in this repo. Verified: no `package.json`, `vitest.config.*`, or `playwright.config.*`
  exists at the repo root.
- The "minimal self-checks ptp uses to verify its own skills" instruction refers to
  `skills/ptp-test-driven-development/behavior-tests.md`, read by `scripts/ptp-skill-behavior-tests.js`
  — the existing self-check pattern already used by this skill (`skills/ptp-test-driven-development/`
  contains exactly `SKILL.md` and `behavior-tests.md`), not a new mechanism.
- The deployment-config / consumer-enumeration gap from the same incident (how the *deployed* CSS
  rule reached production without another rule winning at build time) is a design-review concern,
  not a TDD concern, and is out of scope for this whole epic per the request.
