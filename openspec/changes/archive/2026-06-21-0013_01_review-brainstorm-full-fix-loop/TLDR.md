# TLDR — 0013_01_review-brainstorm-full-fix-loop

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md / design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Convert `/ptp:review-brainstorm-full` from a report-only dual review into an inline-fix convergence loop (like `/ptp:review-plan-full`), adding the prerequisite `brainstorm` kind to the shared `ptp-review-loop` skill.

## What changes

- `ptp-review-loop` gains a `brainstorm` kind (alongside `code` and `artifact`): dispatch for Superpowers + Codex brainstorm review, fix by editing `brainstorm.md` (never regenerate), verify = N/A (no `openspec validate`), stable key on `brainstorm.md`.
- `ptp-review-brainstorm-full` skill is rewritten from report-only to a two-phase fix loop (Superpowers loop → Codex loop, Phase 2 gated on Phase 1 convergence) that edits `brainstorm.md` inline.
- `review-brainstorm-full` command becomes write-capable: adds the `ptp-branch-guard` preamble, drops the read-only constraint, updates description + hard rules to fix-loop semantics.
- The single-reviewer `/ptp:review-brainstorm` stays report-only and unchanged.

## Surface area

- **Files:**
  - `skills/ptp-review-loop/SKILL.md` — modified — add the `brainstorm` kind (additive across the kind enumerations).
  - `skills/ptp-review-brainstorm-full/SKILL.md` — modified — rewrite report-only → dual-phase fix loop.
  - `commands/review-brainstorm-full.md` — modified — add branch guard, remove read-only, fix-loop semantics.
  - `openspec/changes/0013_01_review-brainstorm-full-fix-loop/specs/review-brainstorm/spec.md` — added (delta) — MODIFY the two `-full` requirements.
  - `openspec/changes/0013_01_review-brainstorm-full-fix-loop/specs/review-loop/spec.md` — added (delta) — ADD the `brainstorm`-kind requirement.
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None.
