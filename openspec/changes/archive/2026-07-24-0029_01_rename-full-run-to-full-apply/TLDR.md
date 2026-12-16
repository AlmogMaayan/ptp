# TLDR — 0029_01_rename-full-run-to-full-apply

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Rename **every place the word "run" denotes the apply/implementation phase**
across the whole repo — the `full-run` identifier family (`/ptp:full-run`, the `ptp-full-run` skill,
`workflows/ptp-full-run.js`) **and** all apply-phase prose ("run phase", "plan-then-run",
"Phase B — run", "run-convergence gate") — to "full-apply" / "apply phase", and bump the plugin to
`0.2.0`.

## Scope note (widened by explicit user decision)

Originally scoped to only the `full-run` cluster; the user widened it to **every apply-phase "run"
repo-wide**. A fresh re-grep confirms that surface is the union of the identifier family (16 active
files) and apply-phase prose (README, `commands/full.md`, `skills/ptp-full/SKILL.md`,
`skills/ptp-archive-and-deploy/SKILL.md`, and the `codex-mode` canonical spec via delta) — the same
enumerated files, now treated as first-class targets. The "run phase" concept lives only in
`/ptp:full`'s plan-then-run vocabulary, so nothing new outside that cluster needed renaming.

## What changes

- `/ptp:full-run` → `/ptp:full-apply` (command).
- `ptp-full-run` skill → `ptp-full-apply`.
- `workflows/ptp-full-run.js` → `workflows/ptp-full-apply.js` (+ `meta.name` and the
  `Workflow({ name: 'ptp:ptp-full-run' })` registry name → `ptp:ptp-full-apply`).
- All identifier cross-references + **all apply-phase prose** → "apply phase" / "plan-then-apply" /
  "Phase B — apply" / "apply-convergence gate".
- Four canonical specs updated by MODIFIED deltas (workflow-packaging, codex-mode, review-loop,
  run-at-model) — references + the codex-mode "run phase" → "apply phase" prose; no capability renamed.
- Version `0.1.38` → `0.2.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.
- **Out of scope (unchanged):** `run-at-model` / `ptp-run-at-model` (generic execute-at-a-model),
  `ptp-branch-prep`, `ptp-archive-force`'s "Dry-run phase", the execution-instance "the whole run" /
  "run workflow" phrasing inside `ptp-full-apply`, and the 813 generic uses of the verb "run".

## Surface area

- **Files:**
  - `commands/full-run.md` — removed (renamed) → `commands/full-apply.md` — added.
  - `skills/ptp-full-run/SKILL.md` — removed (renamed) → `skills/ptp-full-apply/SKILL.md` — added.
  - `workflows/ptp-full-run.js` — removed (renamed) → `workflows/ptp-full-apply.js` — added.
  - `README.md`, `agents/ptp-apply.md`, `agents/ptp-review.md`, `commands/apply.md`,
    `commands/full.md`, `commands/full-plan.md`, `skills/ptp/SKILL.md`,
    `skills/ptp-branch-guard/SKILL.md`, `skills/ptp-change-selector/SKILL.md`,
    `skills/ptp-codex-mode/SKILL.md`, `skills/ptp-full/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`,
    `skills/ptp-workflow-cache-heal/SKILL.md`, `skills/ptp-archive-and-deploy/SKILL.md` — modified
    (identifier and/or apply-phase-prose updates).
  - `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified (version bump).
  - `openspec/specs/{workflow-packaging,codex-mode,review-loop,run-at-model}/spec.md` — modified at
    archive time via this change's deltas.
- **Classes / components:** None.
- **Methods / functions:** None (the workflow's `effortDirective` and schemas are unchanged).
- **Models / data:** None (machine enums `stageReached` / `terminalState` unchanged).
