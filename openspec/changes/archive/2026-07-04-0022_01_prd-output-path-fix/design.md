# Design — 0022_01_prd-output-path-fix

This change is a co-ordinated relocation of one shared path constant across the PRD-family skills,
commands, and active spec deltas, plus a version bump. No executable code; every edit is Markdown or
JSON.

## The path constant, before and after

| Artifact | Before | After |
|----------|--------|-------|
| PRD file | `openspec/prds/<epic>-<slug>.md` | `openspec/changes/<id>/prd.md` |
| PRD review marker | `openspec/prds/reviews/<epic>-<slug>.json` | `openspec/changes/<id>/reviews/prd.json` |
| Runtime folder creation | `openspec/prds/` created on first use | none — write into the existing change folder (mkdir `reviews/` on demand) |

`<id>` = the epic's lowest-numbered story id, resolved by the **existing** rule in
`skills/ptp-prd/SKILL.md` ("Output naming"): scan both `openspec/changes/<id>/` and
`openspec/changes/archive/<date>-<id>/`, strip any archive date prefix, pick the lowest story. That rule
is unchanged; only the path it feeds changes (from an `openspec/prds/` basename to a change-folder path).

## Why co-location collapses a special case

`ptp-review-loop` today branches on `kind`:

- `kind ∈ {brainstorm, artifact}` → marker under `openspec/changes/<change-id>/reviews/`
  (`brainstorm.json` / `plan.json`).
- `kind = prd` → marker under the **epic-scoped** `openspec/prds/reviews/<epic>-<slug>.json` (the special
  case).

After this change, `kind = prd` writes `openspec/changes/<id>/reviews/prd.json` — the same change-folder
`reviews/` directory as the other two kinds. The special-case prose (the separate "Location" paragraph,
the epic-scoped per-kind file-naming row, and the slug-based stable-key) is replaced by the shared
change-folder path with the constant basename `prd.md`. The marker **schema** is untouched: `kind` stays
`"prd"`, and the atomic write-temp-then-rename protocol and `deferMarker` contract are unchanged.

## Component touch list

- **`skills/ptp-prd/SKILL.md`** — the writer. Update Purpose, the `openspec/prds/` runtime-folder note,
  the "Relocate output" step (move `.taskmaster/docs/prd.md` → `openspec/changes/<id>/prd.md`), the
  "Output naming" rule (constant `prd.md` under the resolved change folder), the inline-fallback write
  target, and the Hard rules "Output directory" line.
- **`skills/ptp-review-prd/SKILL.md`** — reader/gate. Update "Locating the PRD" and every
  `openspec/prds/<epic>-<slug>.md` mention to the change-folder path.
- **`skills/ptp-review-prd-full/SKILL.md`** — dual-reviewer orchestrator. Update PRD path mentions and the
  combined marker write target to `openspec/changes/<id>/reviews/prd.json`.
- **`skills/ptp-prd-full/SKILL.md`** — author→gate→review. Update the prd-gate read path and PRD mentions.
- **`skills/ptp-review-loop/SKILL.md`** — shared loop. Update the description frontmatter, the
  `kind = prd` epic-scoped marker Location/naming, the per-kind file-naming row, the `kind = prd` review
  pass / fix pass path mentions, the stable-key `artifact_filename` (→ `"prd.md"`), and the terminal-state
  marker-write paths.
- **`commands/prd.md`, `prd-full.md`, `review-prd.md`, `review-prd-full.md`, `codex-review-prd.md`,
  `codex-review-prd-loop.md`** — front doors. Update every `openspec/prds/...` mention.
- **Active delta specs** (corrected in place, NOT new deltas):
  `0019_01_.../specs/prd-authoring/spec.md`, `0021_01_.../specs/review-loop/spec.md`,
  `0021_01_.../specs/review-prd/spec.md`, `0021_02_.../specs/review-prd/spec.md`.
- **`README.md`** — PRD-family command descriptions, the `ptp-prd` / `ptp-review-loop` skill-table rows,
  and a new `0.1.32` changelog row.
- **`.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`** — `0.1.31 → 0.1.32`.

## Archive-interaction trade-off (accepted)

Previously the epic-scoped marker lived **outside** any change folder, so archiving an individual change
did not move it. With co-location, archiving the lowest-story change moves `prd.md` and
`reviews/prd.json` into `openspec/changes/archive/<date>-<id>/`. This is acceptable because:

1. The lowest-story resolver already scans archived changes, so it still resolves the same `<id>` and can
   locate the PRD at the archived path.
2. Co-locating is exactly the requested behavior ("like all other ptp artifacts"); `brainstorm.md` and
   `reviews/brainstorm.json` already archive with their change for the same reason.

Implication captured in the spec/skill prose: a reader resolves the change folder via the
active-or-archived scan, not by assuming `openspec/changes/<id>/`.

## OpenSpec validation strategy

`0022_01`'s own delta adds a new `prd-location` capability with a single ADDED requirement (the
co-location convention) plus scenarios. ADDED requirements need no pre-existing main-spec requirement, so
`openspec validate 0022_01 --strict` passes even though the PRD capabilities are still only in active
deltas. The corrections to the three active deltas are implementation tasks (they keep `0019`/`0021`
internally consistent for when they archive), not part of `0022_01`'s own delta.

`prd.md` and `reviews/prd.json` are non-spec siblings in the change folder, exactly like `brainstorm.md`
and `reviews/brainstorm.json`, which `openspec validate --strict` and `openspec archive` already tolerate
— so no new tolerance is needed.

## Test / verification plan

No unit tests (no executable code). Verification is:

1. `npx -y openspec validate 0022_01_prd-output-path-fix --strict` passes.
2. Repo-wide `grep -r "openspec/prds"` shows no live references in skills/commands/README/active deltas.
3. Spot-read each touched skill/command for the new paths and the removed `openspec/prds/` folder note.
4. `plugin.json` and `marketplace.json` both read `0.1.32`.

## Rollback

Pure textual/metadata change on a feature branch — revert the branch (or the commit) to restore the
`openspec/prds/` paths and `0.1.31`. No data migration, so rollback is unconditional.
