# TLDR — 0027_01_agent-role-config-foundation

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add a configurable `roles.main` (`claude`|`codex`, default `claude`) plus a
new `ptp-agent-roles` resolution skill that names the main and (derived) reviewer agents, laying
the foundation for role-swapping without changing any current behavior.

## What changes
- New config key `roles.main` resolved with the same layered/forgiving rule as `codex.mode`.
- New single-source skill `ptp-agent-roles` exposing `{ main, reviewer }` (reviewer derived).
- README `## Configuration` documents the key; `/ptp:config` can set it safely.
- Zero orchestrator/reviewer/implementer change — inert at the default.

## Surface area
- **Files:**
  - `skills/ptp-agent-roles/SKILL.md` — added — new role-resolution contract.
  - `README.md` — modified — document `roles.main`.
  - `skills/ptp-config/SKILL.md` — modified — add `roles.main` selectable parameter.
  - `commands/config.md` — modified — list `roles.main` in the menu.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** `roles.main` config key (string enum `claude|codex`, default `claude`);
  derived `reviewer` (not stored).
