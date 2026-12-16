# TLDR — 0005_04_review-family-run-at-model

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** The 12-command ptp review family adopts the shared `ptp-run-at-model` skill so
each command's review work runs in one foreground `opus.high` subagent, preserving every command's
existing behavior, gating, and loop semantics.

## What changes

- All 12 review-family commands run their work via `ptp-run-at-model` at `opus.high`.
- The 7 write-capable commands keep the outer `ptp-branch-guard` preamble; the 5 read-only commands
  run no branch guard but still wrap at `opus.high`.
- The two `-full` dual-reviewer orchestrators wrap whole (both phases + gate + summary) in ONE
  subagent — not split per phase, no nesting guards.
- The `run-at-model` spec capability gains requirements documenting the wrap; `ptp-codex-mode` is
  referenced, not duplicated.
- Patch version bumped in both manifests (from then-current); README gets a review-family note.
- Only the execution model changes — no behavior, output, gating, or loop-semantics change.

## Surface area

- **Files:**
  - `commands/review.md`, `commands/review-loop.md`, `commands/review-full.md`,
    `commands/review-plan.md`, `commands/review-plan-loop.md`, `commands/review-plan-full.md`,
    `commands/review-fix.md`, `commands/codex-review.md`, `commands/codex-review-loop.md`,
    `commands/codex-review-plan.md`, `commands/codex-review-plan-loop.md`,
    `commands/codex-review-uncommitted.md` — modified — wrap work via `ptp-run-at-model` @ opus.high.
  - `openspec/changes/0005_04_review-family-run-at-model/specs/run-at-model/spec.md` — added — spec
    delta (ADDED Requirements) for the review-family wrap.
  - `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — patch version bump.
  - `README.md` — modified — note the review family runs at opus.high via ptp-run-at-model.
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None.
