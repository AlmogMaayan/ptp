# TLDR — 0022_01_prd-output-path-fix

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Move every ptp PRD artifact out of the standalone `openspec/prds/` folder and into
the designated change folder (`openspec/changes/<id>/prd.md` + `openspec/changes/<id>/reviews/prd.json`),
co-located with all other ptp artifacts, and bump the plugin version `0.1.31 → 0.1.32`.

## What changes

- PRD file: `openspec/prds/<epic>-<slug>.md` → `openspec/changes/<id>/prd.md` (`<id>` = epic's
  lowest-numbered story; constant filename `prd.md`).
- PRD review marker: `openspec/prds/reviews/<epic>-<slug>.json` →
  `openspec/changes/<id>/reviews/prd.json` (a sibling of `reviews/brainstorm.json` / `reviews/plan.json`
  — the `kind = prd` epic-scoped special case in `ptp-review-loop` is removed).
- The standalone `openspec/prds/` folder is eliminated.
- Five PRD skills + six PRD commands + three active delta specs + README updated to the new paths;
  version bumped in `plugin.json` and `marketplace.json`.
- One coherent change — `/ptp:plan-multiple` fell back to a single plan (shared path constant, no
  independently-shippable subset). No sibling slices.

## Surface area

- **Files:**
  - `skills/ptp-prd/SKILL.md` — modified — writer output path → change folder.
  - `skills/ptp-review-prd/SKILL.md` — modified — PRD lookup path.
  - `skills/ptp-review-prd-full/SKILL.md` — modified — PRD path + combined marker path.
  - `skills/ptp-prd-full/SKILL.md` — modified — prd-gate path.
  - `skills/ptp-review-loop/SKILL.md` — modified — `kind = prd` marker location/naming/stable-key.
  - `commands/prd.md`, `prd-full.md`, `review-prd.md`, `review-prd-full.md`, `codex-review-prd.md`,
    `codex-review-prd-loop.md` — modified — PRD + marker path mentions.
  - `openspec/changes/0019_01_prd-command-and-skill/specs/prd-authoring/spec.md`,
    `openspec/changes/0021_01_prd-review-and-loop/specs/review-loop/spec.md`,
    `openspec/changes/0021_01_prd-review-and-loop/specs/review-prd/spec.md`,
    `openspec/changes/0021_02_prd-full-orchestrators/specs/review-prd/spec.md` — modified — in-place
    correction of active deltas.
  - `README.md` — modified — PRD-family text + `0.1.32` changelog row.
  - `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — `0.1.31 → 0.1.32`.
  - `openspec/changes/0022_01_prd-output-path-fix/specs/prd-location/spec.md` — added — co-location
    convention requirement.
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None (marker JSON schema unchanged; only its on-disk path moves).
