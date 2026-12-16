# TLDR — 0003_01_config-command

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add an interactive `/ptp:config` command (backed by a `ptp-config` skill) that
guides the user to set `codex.mode` in the user/global or project `config.json`, safely merging
into existing JSON without clobbering the `deploy` block.

## What changes

- New `/ptp:config` slash command — thin entry point, delegates to a new skill.
- New `ptp-config` skill — parameter registry, target/path resolution, current-value display,
  guided target → parameter → value flow (AskUserQuestion), and a safe merge-write that preserves
  other keys, creates the file/dir if absent, and refuses to overwrite malformed JSON.
- README gains a `/ptp:config` entry near the Configuration section.
- Only `codex.mode` (`auto`/`required`/`off`) is editable for now; the registry is built to grow.

## Surface area

- **Files:**
  - `commands/config.md` — added — thin `/ptp:config` slash command.
  - `skills/ptp-config/SKILL.md` — added — interactive config-edit methodology + parameter registry.
  - `README.md` — modified — document `/ptp:config`.
  - `openspec/changes/0003_01_config-command/specs/config/spec.md` — added — new `config` capability spec delta.
- **Classes / components:** None (markdown command + skill; no code).
- **Methods / functions:** None.
- **Models / data:** The `~/.claude/ptp/config.json` / `<repo>/.claude/ptp/config.json` schema is
  read and written but **not** changed — only the `codex.mode` value is set, other keys preserved.
