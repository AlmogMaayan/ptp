# TLDR — 0007_01_brainstorm-run-at-model

*"Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md / design.md / tasks.md / specs for the authoritative detail."*

**In one sentence:** Make `/ptp:brainstorm` and `/ptp:brainstorm-only` run their brainstorm work in a single foreground `opus.high` subagent via the shared `ptp-run-at-model` skill, rewriting their interactive clarifying-question step to autonomous-assumption mode (no change to what they produce).

## What changes

- `/ptp:brainstorm` wraps steps 2–8 in an `opus.high` subagent via `ptp-run-at-model`; the branch guard and step-1 change-id allocation stay in the outer session.
- `/ptp:brainstorm-only` wraps steps 1–7 in an `opus.high` subagent via `ptp-run-at-model`; it is epic-less, so only the branch guard stays outer.
- Both commands' interactive clarifying-question step (AskUserQuestion) is rewritten to autonomous-assumption mode: the subagent documents reasonable assumptions inline instead of pausing to ask, mirroring `/ptp:plan`.
- Adds `brainstorm` / `brainstorm-only` rows at `opus.high` (slice `0007_01`) to the `ptp-run-at-model` SKILL "Which commands use this skill" table.
- Adds a `run-at-model` spec requirement for brainstorm/brainstorm-only at `opus.high` (with scenarios).
- Bumps the plugin version in both manifests from `0.1.14` to `0.1.15`.

## Surface area

- **Files:**
  - `commands/brainstorm.md` — modified — wrap steps 2–8 via `ptp-run-at-model` @ `opus.high`; rewrite step 4 to autonomous mode.
  - `commands/brainstorm-only.md` — modified — wrap steps 1–7 via `ptp-run-at-model` @ `opus.high`; rewrite step 3 to autonomous mode.
  - `skills/ptp-run-at-model/SKILL.md` — modified — add brainstorm / brainstorm-only rows to the "Which commands use this skill" table.
  - `openspec/changes/0007_01_brainstorm-run-at-model/specs/run-at-model/spec.md` — added — ADDED requirement + 4 scenarios.
  - `.claude-plugin/plugin.json` — modified — version `0.1.14` → `0.1.15`.
  - `.claude-plugin/marketplace.json` — modified — version `0.1.14` → `0.1.15` (same value).
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None.
