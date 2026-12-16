## ADDED Requirements

### Requirement: A split parent's stage records are dropped with it

When `/ptp:plan-multiple` step 4 splits a parent that has an `openspec/changes/<id>/` folder, the parent's `stages/` folder SHALL be deleted with that folder.  This SHALL hold on both split paths: a re-cut and a fresh decomposition.

The command SHALL NOT move `stages/`, or any file inside it, into a child, a slice, the epic container, or `openspec/brainstorms/`.  On a fresh decomposition, `stages/` SHALL NOT count as one of the "other files" that move into the first slice's folder.

On a path that moves nothing — container mode, a folderless re-cut, or a `PLAN-MULTIPLE-FALLBACK` under the opus re-cut input — the command SHALL leave `stages/` as it is.

#### Scenario: A re-cut drops the parent's stage records

- **WHEN** `/ptp:plan-multiple` re-cuts `0001_03_bulk-load-seam`, whose folder holds `brainstorm.md`, `analysis.md`, `stages/brainstorm.json` and `stages/plan.json`
- **THEN** `brainstorm.md` and `analysis.md` move as before, no child folder and no `openspec/brainstorms/` path holds a `stages/` file from the parent, and the parent folder is gone

#### Scenario: A fresh decomposition does not move stage records into the first slice

- **WHEN** `/ptp:plan-multiple 0090_01_big` splits in fresh mode under new epic `0092`, and `0090_01_big` holds `prompt.md`, `stages/plan.json` and one other file `notes.txt`
- **THEN** `prompt.md` moves into `0092_00_big/`, `notes.txt` moves into `0092_01_…`, and neither `0092_00_big/` nor any slice holds the parent's `stages/plan.json`

#### Scenario: An opus re-cut fallback keeps the stage records

- **WHEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK` under the opus re-cut input for `0001_03_bulk-load-seam`, whose folder holds `stages/plan.json`
- **THEN** `openspec/changes/0001_03_bulk-load-seam/stages/plan.json` is still there afterward
