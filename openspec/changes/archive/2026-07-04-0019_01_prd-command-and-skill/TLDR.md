# TLDR — 0019_01_prd-command-and-skill

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md / design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add a `/ptp:prd` command and `ptp-prd` skill that author an epic-scoped PRD into
a new shared `openspec/prds/` folder by orchestrating the optional `prd-taskmaster` plugin's
`prd:generate` skill — degrading gracefully to inline authoring (and saying so) when it is absent.

## What changes

- New `commands/prd.md` — thin entry point for `/ptp:prd <selector>` (branch guard → invoke skill → STOP)
- New `skills/ptp-prd/SKILL.md` — selector→epic projection, `opus.high` via `ptp-run-at-model`, prd-taskmaster `prd:generate` detect→invoke→relocate, inline auto-degrade fallback
- New `openspec/prds/` shared output folder convention (`<epic>-<slug>.md`, one PRD per epic)
- New `prd-authoring` spec capability
- README: prd-taskmaster prerequisite (optional), Step-0 PRD workflow entry, skills-table row, quick-ref line, version-history bump; plugin.json version bumped to match

## Surface area

**Files**
- `commands/prd.md` — added — thin `/ptp:prd` entry point
- `skills/ptp-prd/SKILL.md` — added — the PRD-authoring protocol (single source of truth)
- `openspec/prds/` — new shared-folder convention for epic-scoped PRDs, created on first use (runtime-created path, not a tracked empty directory)
- `openspec/changes/0019_01_prd-command-and-skill/specs/prd-authoring/spec.md` — added — the spec delta authored by this change (command + skill requirements)
- `openspec/specs/prd-authoring/spec.md` — added (on archive) — the base capability synced from the delta
- `README.md` — modified — five edits (prerequisite, workflow Step 0, skills table, quick-ref, version history)
- `.claude-plugin/plugin.json` — modified — version bump to match the new version-history row

**Classes / components**
- None

**Methods / functions**
- None

**Models / data**
- None
