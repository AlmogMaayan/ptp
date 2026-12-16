## Why

The review-loop `fixDispatch = inline` mode is defined as "fix in the running context", but under
`roles.main = codex` the running context is a Claude **reviewer**, which must never edit code or
artifacts. The fix must be routed to the Codex main instead, and today's inline contract has no
role-aware branch for it.

## What Changes

- Make `skills/ptp-review-loop/SKILL.md`'s `inline` fix dispatch **role-aware**: under
  `roles.main = codex`, step (g2)'s edits are performed by the **Codex main** via a write-capable
  `codex exec` shell-out (a Bash shell-out — not an Agent-nesting spawn, so it never throws and
  consumes no nesting budget, reusing `ptp-run-at-model`'s `main=codex` mechanism), the Claude
  reviewer editing nothing; `fixTarget` is advisory there (model/effort from `codex.model` /
  `codex.reasoningEffort`) and reported **not fully honored** via the step (h) divergence line,
  exactly as the existing `dispatched` + codex clause. Edits land in the § Fix dispatch mode table +
  `inline` paragraph, step (g2), the step (h) divergence rule, and the Hard rules.
- `roles.main = claude` stays **byte-identical** (inline = fix in-session).
- Update `agents/ptp-review.md` so both phases' fix passes route the same way — under `main = codex`
  the agent never edits and delegates the fix to the Codex main; under `main = claude` it applies
  fixes in-session as today.
- Add coverage in `skills/ptp-review-loop/behavior-tests.md` (run by `scripts/ptp-test.js` →
  `scripts/ptp-skill-behavior-tests.js`) asserting the role-aware inline rule under `main = codex`
  and its byte-identical `main = claude` behavior.
- Add a `review-loop` spec `MODIFIED` requirement extending the fix-dispatch requirement; no
  `run-at-model` spec change — the write-capable mechanism is referenced, not re-owned.

No loop control state, convergence, marker, tally, or `dispatched`-mode behavior changes; the
read-only Codex reviewer rule (`ptp-codex-mode`) is untouched.

## Build state

GREEN

## Context

Part of splitting 'Make roles.main=codex work end to end' into slices `0067_01_apply-stage-codex-role`, `0067_02_review-loop-phase-naming`, `0067_03_review-fix-dispatch-codex`, `0067_04_codex-work-prompt-delivery`, `0067_05_single-pass-role-resolution`, `0067_06_stale-text-and-version-bump`. This slice depends on `0067_02_review-loop-phase-naming`.
