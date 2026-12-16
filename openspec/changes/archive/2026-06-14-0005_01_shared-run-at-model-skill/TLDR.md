# TLDR — 0005_01_shared-run-at-model-skill

> Human-facing summary. NOT a source of truth and NOT an implementation input — see
> proposal.md / design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add the shared `ptp-run-at-model` skill that runs a command's work in a
single foreground subagent at a deterministic model (effort as a prompt directive) and relays the
result, then adopt it in `archive`, `archive-force`, and `master` at sonnet.medium.

## What changes
- New skill `ptp-run-at-model` owning the spawn-and-relay contract (the third single-source-of-truth
  skill, alongside `ptp-branch-guard` and `ptp-codex-mode`).
- `archive`, `archive-force`, `master` now run their work at `sonnet.medium` via the new skill
  instead of asking the user to switch model (`ptp-model-effort-check`).
- `ptp-model-effort-check` is left in place (still used by `deploy`/`merge-to-master` until 0005_02).
- New `run-at-model` spec capability; README Skills-table row; version 0.1.8 → 0.1.9.

## Surface area
- **Files:**
  - `skills/ptp-run-at-model/SKILL.md` — added — the spawn-and-relay contract.
  - `commands/archive.md` — modified — wrap work at sonnet.medium.
  - `commands/archive-force.md` — modified — wrap work at sonnet.medium.
  - `commands/master.md` — modified — wrap work at sonnet.medium.
  - `openspec/specs/run-at-model/spec.md` — added (via delta on archive) — capability contract.
  - `README.md` — modified — Skills-table row.
  - `.claude-plugin/plugin.json` — modified — version 0.1.9.
  - `.claude-plugin/marketplace.json` — modified — version 0.1.9.
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None.
