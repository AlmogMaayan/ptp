> Depends on `0067_03_review-fix-dispatch-codex` (role-aware inline fix) and transitively
> `0067_02_review-loop-phase-naming` (the `reviewer` input names the dispatch). Do not re-edit their
> surfaces. The epic version bump is `0067_06`'s; none here.

## 1. Role-resolution check (author first — RED)

- [x] 1.1 Add `scripts/ptp-single-pass-role-tests.js` (plain Node, no deps) asserting each of the six surfaces named in the spec requirement carries `ptp-agent-roles` resolution and the resolved-main dispatch, one named case per surface, non-zero exit on any miss; verify: `node scripts/ptp-single-pass-role-tests.js` exits non-zero against current surfaces (RED; cases `review-code` `review-plan` `review-loop` `review-plan-loop` `brainstorm` `prd`)

## 2. Single-pass read-only reviewers

- [x] 2.1 In `commands/review.md`, resolve `{main,reviewer}` via `ptp-agent-roles`; run the resolved main agent's code pass (in-session at `main=claude`; `codex exec -s read-only` per `ptp-codex-mode` at `main=codex`), stay read-only, STOP if `codex` absent under `main=codex`; verify: `node scripts/ptp-single-pass-role-tests.js` case `review-code` passes [prose-exempt: readers of /ptp:review]
- [x] 2.2 Make the same edit in `commands/review-plan.md` for the artifact pass; verify: `node scripts/ptp-single-pass-role-tests.js` case `review-plan` passes [prose-exempt: readers of /ptp:review-plan]
- [x] 2.3 In `skills/ptp-review-brainstorm/SKILL.md` and `skills/ptp-review-prd/SKILL.md`, resolve the role and run the resolved main agent's pass (`codex exec -s read-only` at `main=codex`), keeping read-only and the no-`openspec validate` rule; verify: `node scripts/ptp-single-pass-role-tests.js` cases `brainstorm` `prd` pass [prose-exempt: the thin review-brainstorm/review-prd commands]

## 3. Single-reviewer main-phase loops

- [x] 3.1 In `commands/review-loop.md` and `commands/review-plan-loop.md`, resolve `{main,reviewer}` and pass `reviewer = <the main agent's dispatch>` (`ptp`/`codex`) instead of hardcoding `ptp`, verifying `codex` on PATH when the dispatch is `codex`; the inline fix stays `0067_03`'s; verify: `node scripts/ptp-single-pass-role-tests.js` cases `review-loop` `review-plan-loop` pass [prose-exempt: callers of ptp-review-loop]

## 4. Verify

- [x] 4.1 Confirm the change validates and the coverage is green; verify: `npx -y openspec validate 0067_05_single-pass-role-resolution --strict` exits 0, `node scripts/ptp-single-pass-role-tests.js` exits 0 (GREEN), and `node scripts/ptp-test.js 0067_05_single-pass-role-resolution` exits 0
