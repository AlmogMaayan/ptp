## Why

`0069_01` requires a real-browser RED test for render-affecting work, but the motivating incident's
review also passed — the completion claim itself never demanded to see the browser evidence.
`ptp-verification-before-completion` is where every completion claim's evidence requirement lives, so
this is where the browser-GREEN gate must be added.

## What Changes

Modified capability: `code-review-skills` (the completion-evidence extension below).

- Add `VBC-9` to `skills/ptp-verification-before-completion/SKILL.md`: for render-affecting work, a
  completion claim's evidence MUST include the browser assertion's GREEN output — a LOCAL completion
  gate, never a CI one.
- Extend `code-review-skills`'s "A completion claim requires fresh, risk-proportional evidence"
  requirement with the matching MODIFIED delta and scenario.
- Add a matching self-check assertion or pressure test if the skill's self-check machinery exists for
  it; otherwise note that none exists.

## Build state

GREEN

## Context

Part of splitting "Refactor ptp's TDD approach so that changes affecting rendered browser output are
test-driven against a REAL browser engine, run ONLY in local dev" into slices `0069_01_render-affecting-browser-tdd-contract`,
`0069_02_plans-name-browser-render-test`, `0069_03_completion-gate-browser-green`. This slice depends
on `0069_01_render-affecting-browser-tdd-contract`.

## Out of Scope

The render-affecting trigger definition and evidence-record shape are owned by `0069_01`, on which
this slice depends. The `tasks.md`-authoring rule is `0069_02`.
