# TLDR — 0005_05_apply-run-at-effort

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md / design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Make `/ptp:apply` run its implementation work at the model + effort from the change's own `effort.md` (per change for a multi-change selector) by adopting the shared `ptp-run-at-model` skill, instead of running at the session's incidental model/effort.

## What changes

- `/ptp:apply` now reads each change's `effort.md` and runs the apply work in a foreground subagent at that model/effort, via `ptp-run-at-model`'s read-from-`effort.md` target.
- A multi-change selector (`epic:XXXX`) gets **one subagent per change**, sequentially in ascending story order — each at its own `effort.md` model.
- Missing/unparseable `effort.md` defaults to `opus.high` (noted), exactly like `/ptp:full-run`.
- Selector resolution + branch guard stay in the outer session; the TDD per-task loop, re-validation, final verification, and never-archive rule are preserved (now in the subagent), and the never-commit discipline is carried into the subagent alongside them (apply defers commit to deploy).
- Spec delta extends the `run-at-model` capability; patch version bumped in both manifests; README Step-3 line updated.

## Surface area

- **Files:**
  - `commands/apply.md` — modified — rewire execution to `ptp-run-at-model` (read-from-effort), per change.
  - `openspec/changes/0005_05_apply-run-at-effort/specs/run-at-model/spec.md` — added — apply-at-effort requirement (3 scenarios).
  - `README.md` — modified — Step 3 — Apply line notes the effort.md-driven model.
  - `.claude-plugin/plugin.json` — modified — patch version bump (current + 1).
  - `.claude-plugin/marketplace.json` — modified — same patch version bump.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** None
