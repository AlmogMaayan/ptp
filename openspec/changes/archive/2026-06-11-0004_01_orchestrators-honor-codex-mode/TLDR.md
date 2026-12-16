# TLDR — 0004_01_orchestrators-honor-codex-mode

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Make the dual-reviewer orchestrators actually read `codex.mode` from config and
honor `auto`/`required`/`off` (instead of always hard-requiring Codex), via one shared
`ptp-codex-mode` skill that every orchestrator references.

## What changes

- New `ptp-codex-mode` skill — the single source of truth for resolving `codex.mode` (layered
  global+project, default `auto`, never fail on a typo) and deciding whether a dual-reviewer step
  runs its Codex phase, plus the `/ptp:codex-*` override and the non-silent-skip rule.
- Six orchestrator files rewired to reference the skill instead of hard-requiring Codex.
- A new mode-skip terminal state for `review-full`/`review-plan-full` that the `/ptp:full` and
  `ptp-full-run` convergence gates accept as success (not a halt).
- Behavior change (pre-production): default `auto` + missing Codex now degrades to Superpowers-only
  with a reported skip, instead of stopping. `required` still hard-stops.

## Surface area

- **Files:**
  - `skills/ptp-codex-mode/SKILL.md` — added — canonical `codex.mode` reader + decision contract.
  - `commands/review-full.md` — modified — mode-aware precondition + mode-skip terminal state.
  - `commands/review-plan-full.md` — modified — same, for artifact phases.
  - `commands/full.md` — modified — mode-aware up-front precondition + reworded hard rule.
  - `skills/ptp-full/SKILL.md` — modified — mode-aware precondition + plan-convergence gate accepts mode-skip.
  - `commands/full-run.md` — modified — mode-aware pre-launch precondition + reworded hard rule.
  - `skills/ptp-full-run/SKILL.md` — modified — mode-aware precondition + review-convergence gate accepts mode-skip.
  - `openspec/changes/0004_01_orchestrators-honor-codex-mode/specs/codex-mode/spec.md` — added — new `codex-mode` capability spec delta.
- **Classes / components:** None (markdown commands + skills; no code).
- **Methods / functions:** None.
- **Models / data:** None — `codex.mode` is *read*; the schema/enum is unchanged. The
  `workflows/ptp-full-run.js` script needs no logic change (the `ptp-review` agent reports a
  gate-success terminalState for a mode-skipped review).
