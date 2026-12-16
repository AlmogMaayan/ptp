# TLDR — 0008_02_update-command

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add a thin `/ptp:update` command that delegates installed-vs-latest resolution
to slice 01's shared `ptp-version` skill, runs `claude plugin update ptp@ptp`, and always surfaces
that a Claude Code restart is required to apply the update.

## What changes

- New `commands/update.md`: a thin front door that reports the installed-vs-latest verdict via the
  `ptp-version` skill, updates the plugin with `claude plugin update ptp@ptp`, and **always** prints
  the restart caveat (on the update-applied, already-up-to-date, partial/unknown, and failure
  paths).
- `/ptp:update` is branch-guard-exempt and read-only with respect to git: no git operations, no
  change selector, writes no repo file — it mutates only the installed plugin cache via the CLI.
- README documents `/ptp:update` near the Updating section and command list.
- Plugin version bumped `0.1.17 → 0.1.18` in both `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json`.
- No new skill; slice 01's `skills/ptp-version/SKILL.md` and `commands/version.md` are untouched.
- Depends on `0008_01_version-command-and-shared-skill` (reuses its shared `ptp-version` skill).

## Surface area

- **Files:** Create `commands/update.md`; modify `README.md`, `.claude-plugin/plugin.json`,
  `.claude-plugin/marketplace.json`. New spec capability `update-command`
  (`specs/update-command/spec.md`).
- **Classes-components:** None
- **Methods-functions:** None
- **Models-data:** None
