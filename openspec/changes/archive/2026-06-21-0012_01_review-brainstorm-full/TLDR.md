# TLDR — 0012_01_review-brainstorm-full

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add a read-only `/ptp:review-brainstorm-full` command backed by a new
`ptp-review-brainstorm-full` skill — the dual-reviewer (Superpowers + Codex) **report-only** variant
of `/ptp:review-brainstorm` that audits a change's `brainstorm.md` with two independent reviewers and
emits a combined verdict (`BOTH REVIEWERS PASS` / `PHASE 1 DONE — CODEX SKIPPED (mode=…)` / `REVIEW
FINDINGS — REVISE BRAINSTORM`), with no inline fix loop and no `openspec validate`.

## What changes

- New skill `skills/ptp-review-brainstorm-full/SKILL.md` owning the dual-reviewer report-only
  brainstorm-review contract: Phase 1 Superpowers (composing the existing `ptp-review-brainstorm`
  rubric), a gate (Phase 2 runs only when a brainstorm was located; a missing brainstorm skips Phase 2
  and reports `REVIEW FINDINGS`), Phase 2 Codex closed-book read-only (no `openspec validate`), and a
  combined verdict where `REVIEW FINDINGS — REVISE BRAINSTORM` takes precedence over the green
  mode-skip state — runs each reviewer once, no iteration cap, never hand-edits the brainstorm.
- New thin, read-only `/ptp:review-brainstorm-full` command running its dual-reviewer work at
  `opus.high` via `ptp-run-at-model`; outer preconditions resolve `codex.mode` per `ptp-codex-mode`
  (only `required`+missing-codex STOPs); no branch guard; triggers no other ptp command.
- README documents `/ptp:review-brainstorm-full` and the `ptp-review-brainstorm-full` skill in four
  places, and bumps the Step 4 review-family `-full`-orchestrator count `two` → `three` with the
  read-only nuance.
- Plugin version bumped `0.1.22 → 0.1.23` in both manifests.
- Spec delta: ADDED requirements in the existing `review-brainstorm` capability (additive; the
  shipped report-only requirements are unchanged).

## Surface area

- **Files:**
  - `skills/ptp-review-brainstorm-full/SKILL.md` — added — owns the dual-reviewer report-only
    brainstorm-review contract.
  - `commands/review-brainstorm-full.md` — added — thin read-only front door delegating to the skill.
  - `README.md` — modified — document the command (Step 1 area + Quick-reference card) and the skill
    (Skills table), and bump the Step 4 review-family `-full`-orchestrator count `two` → `three` with
    the read-only nuance.
  - `.claude-plugin/plugin.json` — modified — `.version` 0.1.22 → 0.1.23.
  - `.claude-plugin/marketplace.json` — modified — `.plugins[0].version` 0.1.22 → 0.1.23.
  - `openspec/changes/0012_01_review-brainstorm-full/specs/review-brainstorm/spec.md` — added —
    ADDED requirements extending the existing `review-brainstorm` capability.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** Plugin version string in both manifests (0.1.22 → 0.1.23).
