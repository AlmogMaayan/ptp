# TLDR — 0018_02_runtime-crlf-self-heal

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add a runtime self-heal that strips CRLF from already-installed cached ptp
workflow scripts before any named workflow runs, so machines broken before the `.gitattributes` fix
recover without re-installing.

## What changes

- New shared skill `skills/ptp-workflow-cache-heal/SKILL.md` documenting one idempotent Bash
  detect-and-strip step for `~/.claude/plugins/cache/ptp/*/workflows/*.js`.
- `ptp-branch-guard` runs the heal as its first action (before the branch check, whole-glob) — the
  broad net ahead of every write-capable command.
- The `ptp-full-run` launch sites run the shared heal step (by reference) before launching the workflow
  (covers resume/direct launches).
- Lives in the markdown skill layer because the broken JS can't heal itself (CRLF is rejected before
  its code runs).

## Surface area

- **Files:** `skills/ptp-workflow-cache-heal/SKILL.md` — added — single-source heal step;
  `skills/ptp-branch-guard/SKILL.md` — modified — runs heal first, references skill;
  `skills/ptp-full-run/SKILL.md`, `skills/ptp-full/SKILL.md`, `commands/full-run.md`,
  `commands/full.md` — modified — run the shared heal step before the `ptp-full-run` launch.
- **Classes / components:** None.
- **Methods / functions:** None (documented Bash one-liner, no shipped executable).
- **Models / data:** None.
