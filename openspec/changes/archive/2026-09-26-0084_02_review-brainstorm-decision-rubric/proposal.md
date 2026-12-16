# 0084_02_review-brainstorm-decision-rubric

## Why

The brainstorm review rubric checks only sufficiency: whether a decision, alternatives, assumptions and a handoff are present. It never asks whether the decision is right. It misses:
- a missed consumer or path,
- a parallel mechanism where an existing one fits,
- a flow that breaks on reload or on an alternate path,
- an approach that is consistent and still misses the outcome.

Nothing requires findings to be concrete, and nothing stops reviewers churning between equivalent designs. `skills/ptp-review-loop/SKILL.md:476` also restates the old rubric, so it goes stale.

## Context

Part of splitting `0084_00_brainstorm-decision-quality` (brainstorm decision quality + scout) into slices. This slice has no dependencies.

## What Changes

- `skills/ptp-review-brainstorm/SKILL.md`:
  - The sufficiency checks stay.
  - Adds checks A (missed impact), B (unnecessary complexity), C (flow correctness) and D (wrong-approach counterexample). Each joins the exhaustive blocking list with a severity.
  - Adds the concrete-finding rule. Defects are kept apart from preferences, and a preference between equivalent designs is dropped.
  - PASS/WARN/FAIL and `review.minSeverity` are unchanged. The rubric has no tdd-plugin swap, and it reaches Codex reviewers through `ptp-review-loop`'s existing inlining.
- `skills/ptp-review-loop/SKILL.md:476`: the stale parenthetical becomes a pointer. The loop logic is untouched.
- Behavior-test fixtures run by `scripts/ptp-skill-behavior-tests.js`:
  - New, beside `ptp-review-brainstorm`: four scenarios (missed impact, flow flaw, over-engineered design revised to an existing mechanism, reviewer counterexample).
  - New, beside `ptp-brainstorm-full` and `ptp-review-brainstorm-full`: they pin the orchestration as unchanged (Phase A, gate, Phase 1 main loop, Phase 2 reviewer loop, role reversal, limits, terminal states, Codex mode).
  - Extended `ptp-review-loop` fixture: it guards the pointer.
- Release: version bump in both manifests and a README changelog entry.

## Capabilities

- `review-brainstorm`
  - MODIFIED: Shared ptp-review-brainstorm methodology skill.
  - ADDED: Brainstorm review and orchestration carry behavior-test fixtures.

## Impact

- Every brainstorm review, standalone or looped, in either tdd-plugin mode and with either reviewer, can block on A-C, and on D when D is High.
- The `brainstorm` case of `scripts/ptp-single-pass-role-tests.js` still passes.

## Build state

GREEN
