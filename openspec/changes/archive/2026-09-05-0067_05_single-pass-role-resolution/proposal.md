## Why

The single-pass "main-agent" review commands still hardcode the in-session PTP/Claude review pass:
`commands/review-loop.md` and `commands/review-plan-loop.md` pass `reviewer = ptp`, and
`commands/review.md`, `commands/review-plan.md`, `commands/review-brainstorm.md`,
`commands/review-prd.md` always run a Claude review regardless of `roles.main`. Under
`roles.main = codex` that runs a Claude reviewer against a Codex-authored change — the asymmetry
`commands/review-full.md` already avoids by resolving `{main,reviewer}`.

## What Changes

- Make `commands/review.md` (code) and `commands/review-plan.md` (artifact) resolve `{main,reviewer}`
  via `ptp-agent-roles` and run the **resolved main agent's** read-only review pass: at `main=claude`
  the in-session pass, byte-identical; at `main=codex` a `codex exec -s read-only` review assembled per
  `ptp-codex-mode`'s flag-append rule (the `(kind, reviewer=codex)` dispatch), classifying and reporting
  only — never fixing. Under `main=codex` the command STOPs if `codex` is absent from PATH.
- Make `skills/ptp-review-brainstorm/SKILL.md` and `skills/ptp-review-prd/SKILL.md` (behind the thin
  `review-brainstorm.md` / `review-prd.md` commands) resolve the role the same way and run the resolved
  main agent's pass, keeping read-only and the no-`openspec validate` rule.
- Make `commands/review-loop.md` and `commands/review-plan-loop.md` resolve the role and pass
  `reviewer = <the main phase's agent dispatch>` (`ptp` at `main=claude`, `codex` at `main=codex`, per
  `0067_02`'s naming) instead of hardcoding `reviewer = ptp`; the role-aware inline fix is
  `0067_03`'s. When the dispatch is `codex` the command verifies `codex` on PATH first.
- Descriptions stay "main-agent" passes in both directions — not renamed "Claude pass".
- Add a `review-loop` spec ADDED requirement for the single-pass role resolution, and a standalone
  `scripts/ptp-single-pass-role-tests.js` check asserting the resolved-main dispatch under both
  directions.

`roles.main = claude` stays byte-identical throughout. No loop control, convergence, marker, tally,
or fix-dispatch behavior changes; the epic version bump is `0067_06`'s.

## Build state

GREEN

## Context

Part of splitting 'Make roles.main=codex work end to end' into slices `0067_01_apply-stage-codex-role`, `0067_02_review-loop-phase-naming`, `0067_03_review-fix-dispatch-codex`, `0067_04_codex-work-prompt-delivery`, `0067_05_single-pass-role-resolution`, `0067_06_stale-text-and-version-bump`. This slice depends on `0067_03_review-fix-dispatch-codex` (and transitively `0067_02_review-loop-phase-naming`).
