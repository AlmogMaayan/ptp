# TLDR — 0008_01_version-command-and-shared-skill

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add a read-only `/ptp:version` command backed by a new shared `ptp-version`
skill that resolves the installed vs latest ptp plugin version and reports an up-to-date /
update-available verdict.

## What changes

- New shared skill `skills/ptp-version/SKILL.md` owning installed + latest version resolution and
  comparison (the single source of truth slice 02's `/ptp:update` will reuse).
- New thin, read-only `/ptp:version` command delegating to that skill.
- README documents `/ptp:version`.
- Plugin version bumped `0.1.16 → 0.1.17` in both manifests.

## Surface area

- **Files:**
  - `skills/ptp-version/SKILL.md` — added — owns version resolution + comparison.
  - `commands/version.md` — added — thin read-only front door delegating to the skill.
  - `README.md` — modified — document `/ptp:version`.
  - `.claude-plugin/plugin.json` — modified — `.version` 0.1.16 → 0.1.17.
  - `.claude-plugin/marketplace.json` — modified — `.plugins[0].version` 0.1.16 → 0.1.17.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** Plugin version string in both manifests (0.1.16 → 0.1.17).
