# TLDR — 0005_03_plan-commands-run-at-model

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Make `/ptp:plan` and `/ptp:plan-multiple` run their planning work in a single
foreground `opus.high` subagent via the shared `ptp-run-at-model` skill, with no change to what they
produce.

## What changes

- `/ptp:plan` wraps steps 2–6 in an `opus.high` subagent via `ptp-run-at-model`; the branch guard and
  change-id allocation stay in the outer session.
- `/ptp:plan-multiple` wraps its decompose-and-delegate work in an `opus.high` subagent; the branch
  guard and the "implementation already started" STOP stay outer.
- Documents that `plan-multiple`'s per-slice `ptp:plan` delegation inside the subagent is an inline
  Skill call, not a forbidden nested Agent/Workflow spawn.
- Adds a `run-at-model` spec requirement for plan/plan-multiple at `opus.high` (with scenarios).
- Bumps the plugin patch version in both manifests (from whatever is current at apply time).

## Surface area

- **Files:**
  - `commands/plan.md` — modified — wrap steps 2–6 via `ptp-run-at-model` @ `opus.high`.
  - `commands/plan-multiple.md` — modified — wrap decompose + per-slice plan via `ptp-run-at-model` @ `opus.high`.
  - `openspec/changes/0005_03_plan-commands-run-at-model/specs/run-at-model/spec.md` — added — ADDED requirement + 4 scenarios.
  - `.claude-plugin/plugin.json` — modified — patch version bump.
  - `.claude-plugin/marketplace.json` — modified — patch version bump (same value).
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None.
