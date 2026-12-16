# TLDR — 0010_01_configurable-review-iteration-cap

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Make the review/codex loop iteration cap configurable via the same layered ptp
config mechanism `codex.mode` uses — new key `review.maxIterations`, default 5, forgiving reader.

## What changes

- `ptp-review-loop` resolves `MAX_ITERATIONS` from `review.maxIterations` (global config overridden
  by project config, key-by-key) at the start of a loop run, replacing the hardcoded `5`.
- Default 5 (preserves today's behavior); valid value = positive integer `>= 1`; an invalid layer is
  ignored (retaining the prior valid layer), falling back to 5 only when no layer is valid; never
  throws or STOPs.
- The four `/ptp:*-loop` command files' verbiage changes from "iteration cap (5) / not configurable"
  to "the configured iteration cap (default 5)".
- New `review-loop` spec capability documents the configurable cap and its resolution.
- Slice 01 of 2 — does NOT touch the `/ptp:config` editor or `skills/ptp-config` (that is slice 02).

## Surface area

- **Files:**
  - `skills/ptp-review-loop/SKILL.md` — modified — add Resolution subsection, update state-table row
    + hard rule + frontmatter description.
  - `commands/review-loop.md` — modified — verbiage (configurable cap, default 5).
  - `commands/codex-review-loop.md` — modified — verbiage + frontmatter description.
  - `commands/review-plan-loop.md` — modified — verbiage.
  - `commands/codex-review-plan-loop.md` — modified — verbiage + frontmatter description.
  - `openspec/changes/0010_01_.../specs/review-loop/spec.md` — added — new spec capability.
- **Config key:** `review.maxIterations` (shape `{ "review": { "maxIterations": <int> } }`,
  default 5).
- **Classes / components:** None (markdown-only plugin; no compiled code).
- **Out of scope:** `skills/ptp-config/SKILL.md`, `commands/config.md` (slice 02).
