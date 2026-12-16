# TLDR — 0021_02_prd-full-orchestrators

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add the PRD orchestrator layer — `/ptp:review-prd-full` (dual-reviewer inline-fix
PRD loop, Superpowers then Codex per `codex.mode`, one combined epic-scoped marker, no `openspec
validate`) and `/ptp:prd-full` (seam-free author-then-review pipeline with a prd-gate) — on top of slice
`0021_01`.

## What changes

- New `/ptp:review-prd-full` command + `ptp-review-prd-full` skill: two-phase PRD-review convergence loop
  driving slice 1's `kind = prd` `ptp-review-loop`, with the single combined marker write and the green
  `PHASE 1 DONE — CODEX SKIPPED (mode=…)` state.
- New `/ptp:prd-full` command + `ptp-prd-full` skill: `/ptp:prd` → prd-gate → `/ptp:review-prd-full` in
  one flow (analog of `/ptp:brainstorm-full`).
- README + plugin version updated.
- Slice 2 of 2 — **depends on `0021_01_prd-review-and-loop`**; apply/archive after it.

## Surface area

- **Files:**
  - `commands/review-prd-full.md` — added — thin dual-reviewer PRD-review loop command.
  - `commands/prd-full.md` — added — thin PRD author→review pipeline command.
  - `skills/ptp-review-prd-full/SKILL.md` — added — two-phase PRD-review orchestration.
  - `skills/ptp-prd-full/SKILL.md` — added — author→gate→review orchestration.
  - `openspec/changes/0021_02_prd-full-orchestrators/specs/review-prd/spec.md` — added — four ADDED
    requirements to the `review-prd` capability.
  - `README.md` — modified — orchestrator docs, Skills table, version-history row.
  - `.claude-plugin/plugin.json` — modified — version bump.
  - `.claude-plugin/marketplace.json` — modified — version bump (in lockstep with `plugin.json`).
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** Combined PRD review-convergence marker JSON at
  `openspec/prds/reviews/<epic>-<slug>.json` (reused from slice 1; written once by the orchestrator).
