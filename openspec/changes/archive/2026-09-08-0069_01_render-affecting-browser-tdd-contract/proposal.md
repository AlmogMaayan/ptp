## Why

A change added `.block-projects-grid--directory { grid-template-columns:
repeat(var(--smw-dir-grid-cols), ...) }` at equal specificity to the base `.block-projects-grid`
rule. Its jsdom unit test passed and ptp's closed-book review passed — but in a real browser the
base rule won the cascade, so the configured column count had no visual effect. jsdom implements no
CSS cascade and no layout engine, so the passing test proved nothing, and no static review could see
the bug either. Only a real-browser computed-style assertion would have caught it. `ptp-test-driven-development`
is where the RED-step engine requirement and the evidence-record shape live, so this is where the
gap must close.

## What Changes

Modified capability: `test-driven-development` (the browser RED, evidence, and local-lane
requirements below).

- Add a `## Render-affecting change` clause to `skills/ptp-test-driven-development/SKILL.md`
  defining the trigger (CSS specificity/cascade, grid/flex templates, custom-property-driven values,
  post-layout-only output) and requiring the RED test to run in a real browser engine asserting
  computed output, stating plainly that a jsdom/happy-dom pass is not evidence for such a task.
- Extend the `## Evidence` section so a render-affecting task's `{task, test, red, green}` entry
  names the browser-engine command in `red`/`green`, and a jsdom-only entry does not satisfy RED
  under `tdd: mandatory`.
- Add a local-only browser-lane subsection: a separate `test:browser`-style lane excluded from the
  default test/build/lint command, guarded by an explicit local marker (`PTP_BROWSER_TESTS=1`) AND
  skipped when `process.env.CI` is truthy — never wired into CI — with a residual-risk note.
- Extend `skills/ptp-test-driven-development/behavior-tests.md` with assertions and a pressure test
  for the new clause.

## Build state

GREEN

## Context

Part of splitting "Refactor ptp's TDD approach so that changes affecting rendered browser output are
test-driven against a REAL browser engine, run ONLY in local dev" into slices `0069_01_render-affecting-browser-tdd-contract`,
`0069_02_plans-name-browser-render-test`, `0069_03_completion-gate-browser-green`. This slice has no
dependencies.

## Out of Scope

The deployment-config / consumer-enumeration gap from the same incident (how the deployed CSS rule
reached production without another rule winning at build time) is a design-review concern, not a
TDD concern, and is explicitly out of scope for this whole epic. Plan-checkbox wording for
render-affecting tasks is slice `0069_02`; the completion-gate requirement is slice `0069_03`.
