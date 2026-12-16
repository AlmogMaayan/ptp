## Decision

Make the single-pass "main-agent" review commands **resolve the role pair and run the RESOLVED main
agent's pass** (the consistency direction), rather than merely relabelling their descriptions. The
four read-only single-pass reviewers — `commands/review.md`, `commands/review-plan.md`, and the
thin `commands/review-brainstorm.md` / `commands/review-prd.md` (backed by
`skills/ptp-review-brainstorm/SKILL.md` / `skills/ptp-review-prd/SKILL.md`) — resolve `{main,reviewer}`
via `ptp-agent-roles` and run the resolved main agent's review pass: at `main=claude` the in-session
PTP/Claude review, byte-identical to today; at `main=codex` a **read-only** `codex exec -s read-only`
review assembled per `ptp-codex-mode`'s flag-append rule (the same closed-book dispatch the
`(kind, reviewer=codex)` branch of `ptp-review-loop` step (b) already defines), classifying and
reporting only — never fixing. The two single-reviewer main-phase loops — `commands/review-loop.md`,
`commands/review-plan-loop.md` — resolve the role and pass `reviewer = <the main phase's agent
dispatch>` (`ptp` at `main=claude`, `codex` at `main=codex`, per `0067_02`'s dispatch-naming rule at
`skills/ptp-review-loop/SKILL.md:56`) instead of hardcoding `reviewer = ptp`; the role-aware inline
fix comes for free from `0067_03`. `main=claude` stays byte-identical throughout.

## Alternatives

- Rename the pass descriptions to "Claude pass" and leave dispatch hardcoded — rejected: it makes the
  prose honest but leaves `main=codex` running a Claude reviewer against a Codex-authored change, the
  exact asymmetry `commands/review-full.md:50-76` already avoids by resolving roles; the epic's goal
  is `roles.main=codex` working end to end, not accurate labels on a broken direction.
- Route the `main=codex` review through `ptp-run-at-model`'s write-capable `codex exec -s workspace-write`
  main mechanism — rejected: these commands are read-only (`commands/review.md:102-108`,
  `review-severity` spec "remain read-only"); a review must use the read-only reviewer dispatch
  (`ptp-codex-mode` flag-append rule), never the write-capable main-implementer invocation.

## Assumptions

- Under `main=codex` a single-pass reviewer needs `codex` on PATH; when it is absent the command
  STOPs with an install-or-set-`roles.main=claude` message — mirroring `ptp-codex-mode`'s
  `required`+missing STOP and the `/ptp:codex-*` overrides. Basis: `skills/ptp-codex-mode/SKILL.md`
  reviewer-gate table; there is no `codex.mode` gate on a *main* phase, so the command owns this check.
- The `opus.high` hosting via `ptp-run-at-model` is retained in both directions: the hosting Claude
  subagent shells out to `codex exec -s read-only` at `main=codex` (read-only, no nesting spend),
  exactly as `commands/review-full.md:76` Phase 1 does. Basis: `review-full.md`, `ptp-review-loop` step (b).
- Spec home is a single `review-loop` ADDED requirement (not MODIFIED): `0067_02`'s dispatch-naming
  requirement is not yet in the main spec, so a MODIFIED delta referencing it would fail
  `validate --strict`. Basis: OpenSpec MODIFIED requires the target to exist in current specs.
- Coverage is a standalone Node check over the six command/skill surfaces (command prose has no
  `behavior-tests.md` home — that mechanism reads only `skills/<name>/SKILL.md` and `tests/cli/*.json`).
  Basis: `scripts/ptp-skill-behavior-tests.js` discovery (skills + `tests/cli` only).
