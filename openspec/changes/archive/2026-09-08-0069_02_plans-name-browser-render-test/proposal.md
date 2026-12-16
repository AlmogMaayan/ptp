## Why

`0069_01` defines the render-affecting trigger and requires its RED test to run in a real browser
engine. That requirement is worthless if `tasks.md` authoring lets a render-affecting checkbox name a
jsdom test as its verification — the implementing agent would satisfy the letter of "names a test
file and case" while still writing evidence that proves nothing, repeating the motivating incident at
the planning layer instead of the apply layer.

## What Changes

Modified capability: `tasks-authoring` (the browser-engine testability-shape narrowing below).

- Extend `skills/ptp-writing-plans/SKILL.md`'s testability-shape rule so a render-affecting
  checkbox's `verify:` clause must name a browser-engine test file and case, consistent with the
  existing "names the specific test file and test case" rule, and reflects RED→GREEN. Automated
  browser tests are allowed; the "no manual tasks / no 'check in the browser'" ban is unchanged.
- Add a matching requirement to the `tasks-authoring` spec capability.
- Add a self-check assertion to `skills/ptp-writing-plans/behavior-tests.md`.

## Build state

GREEN

## Context

Part of splitting "Refactor ptp's TDD approach so that changes affecting rendered browser output are
test-driven against a REAL browser engine, run ONLY in local dev" into slices `0069_01_render-affecting-browser-tdd-contract`,
`0069_02_plans-name-browser-render-test`, `0069_03_completion-gate-browser-green`. This slice depends
on `0069_01_render-affecting-browser-tdd-contract`.

## Out of Scope

The render-affecting trigger definition and the evidence-record/environment-gating contract are
owned by `0069_01`, on which this slice depends. The completion-gate requirement is `0069_03`.
