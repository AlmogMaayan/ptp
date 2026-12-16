## Why

`skills/ptp-review-loop/SKILL.md:56` says the `reviewer` loop input "names the main phase in either
`roles.main` direction," but the `-full` orchestrators pass `reviewer = codex` for the main phase
(Phase 1) when `roles.main=codex` (`commands/review-full.md:53`). The gloss contradicts what callers
do; the value actually names the review dispatch.

## What Changes

- State one rule in `skills/ptp-review-loop/SKILL.md`: the `reviewer` input names the review
  dispatch that runs the pass (`ptp` = in-session PTP/Claude dispatch, `codex` = read-only
  `codex exec` dispatch), not the main-vs-reviewer phase; a `-full` orchestrator derives it from the
  resolved `{main,reviewer}` pair per `ptp-agent-roles`. Re-point the `reviewer` input row and the
  step (b) dispatch prose to that rule.
- Re-point `commands/review-full.md`, `commands/review-plan-full.md`,
  `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md`, and
  `agents/ptp-review.md` to reference the rule instead of restating a "main phase"/"reviewer phase"
  framing for the input value.
- Add a `review-loop` spec requirement fixing the reviewer-input dispatch-naming rule.

Text-consistency only — no loop behavior, convergence, marker, or tally change; the
`roles.main=claude` direction stays byte-identical. The marker `reviewers` field is a separate,
unchanged concern.

## Build state

GREEN

## Context

Part of splitting 'Make roles.main=codex work end to end' into slices `0067_01_apply-stage-codex-role`, `0067_02_review-loop-phase-naming`, `0067_03_review-fix-dispatch-codex`, `0067_04_codex-work-prompt-delivery`, `0067_05_single-pass-role-resolution`, `0067_06_stale-text-and-version-bump`. This slice has no dependencies.
