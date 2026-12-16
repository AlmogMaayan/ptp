# TLDR — 0021_01_prd-review-and-loop

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add the base PRD-review layer — single-pass Superpowers (`/ptp:review-prd`),
single-pass Codex (`/ptp:codex-review-prd`), and Codex loop (`/ptp:codex-review-prd-loop`) — plus the
shared `kind = prd` extension to `ptp-review-loop`, all epic-scoped over `openspec/prds/<epic>-<slug>.md`
and running no `openspec validate`.

## What changes

- New `/ptp:review-prd` command + `ptp-review-prd` skill: read-only PRD-quality gate (PASS/WARN/FAIL).
- New `/ptp:codex-review-prd` command: read-only closed-book Codex PRD audit (never fixes).
- New `/ptp:codex-review-prd-loop` command: Codex PRD-review inline-fix loop to convergence.
- `ptp-review-loop` gains a first-class `kind = prd` (epic-scoped target, N/A verify, epic-scoped marker
  at `openspec/prds/reviews/<epic>-<slug>.json`); `code`/`artifact`/`brainstorm` unchanged.
- README + plugin version updated.
- Slice 1 of 2 — companion `0021_02_prd-full-orchestrators` (the `-full` orchestrator + `/ptp:prd-full`)
  depends on this slice.

## Surface area

- **Files:**
  - `commands/review-prd.md` — added — thin read-only PRD-review command.
  - `commands/codex-review-prd.md` — added — Codex single-pass PRD review.
  - `commands/codex-review-prd-loop.md` — added — Codex PRD-review loop.
  - `skills/ptp-review-prd/SKILL.md` — added — the PRD-review rubric/methodology.
  - `skills/ptp-review-loop/SKILL.md` — modified — add `kind = prd` everywhere kinds are enumerated.
  - `openspec/changes/0021_01_prd-review-and-loop/specs/review-prd/spec.md` — added — new capability.
  - `openspec/changes/0021_01_prd-review-and-loop/specs/review-loop/spec.md` — added — MODIFIED delta.
  - `README.md` — modified — PRD-review docs, Skills table, version-history row.
  - `.claude-plugin/plugin.json` — modified — version bump.
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** PRD review-convergence marker JSON at `openspec/prds/reviews/<epic>-<slug>.json`
  (`kind: "prd"`, `terminalState`, `reviewers`, `iterations`, `timestamp`).
