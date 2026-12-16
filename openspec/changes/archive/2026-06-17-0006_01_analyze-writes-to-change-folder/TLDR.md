# TLDR — 0006_01_analyze-writes-to-change-folder

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Redirect `/ptp:analyze`'s analysis doc from the sidecar `openspec/analysis/`
folder into the appropriate `openspec/changes/<change-id>/` folder (allocating a minimal change to
house it when none is relevant), and relax the now-inaccurate hard rules across the command, its
skill, and the shared change-selector so all three stay consistent.

## What changes

- `/ptp:analyze` writes `YYYY-MM-DD-<subject>-analysis.md` into `openspec/changes/<change-id>/`
  instead of `openspec/analysis/`.
- The skill resolves a relevant active change to house the doc, or allocates a fresh epic
  (via `ptp-change-selector` §4) and creates a minimal change folder holding only the doc.
- The "no `openspec/changes/` artifacts" and "no epic allocation" hard rules are narrowed (not
  removed) in both the command and the skill, kept mutually consistent.
- `/ptp:analyze` is added to `ptp-change-selector` as a limited (analysis-doc-only) producer.

## Surface area

- **Files:**
  - `skills/ptp-analyze/SKILL.md` — modified — new target path, resolve/allocate logic, relaxed rules, updated description/Purpose.
  - `commands/analyze.md` — modified — updated description/intro and mirrored relaxed hard rules.
  - `skills/ptp-change-selector/SKILL.md` — modified — list `/ptp:analyze` as a producer in §4 and §5.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** None
