# prd-location Specification — delta for 0022_01_prd-output-path-fix

## ADDED Requirements

### Requirement: PRD artifacts are co-located in the change folder

The system SHALL store every ptp PRD artifact inside the designated change folder under
`openspec/changes/`, NOT in a standalone `openspec/prds/` folder, so PRDs are co-located with the other
ptp artifacts for that change (`brainstorm.md`, `proposal.md`, `design.md`, `tasks.md`, the
`reviews/brainstorm.json` and `reviews/plan.json` markers). The designated change SHALL be the epic's
**lowest-numbered story**, resolved by the existing lowest-story rule (scanning both active
`openspec/changes/<id>/` and archived `openspec/changes/archive/<date>-<id>/` changes, stripping any
archive date prefix). One PRD per epic, anchored to that change, SHALL be preserved.

Concretely:

- The PRD file SHALL be written to `openspec/changes/<id>/prd.md` (the constant basename `prd.md`; the
  change folder disambiguates, so no slug is encoded in the filename), where `<id>` is the epic's
  lowest-numbered story.
- The PRD review-convergence marker SHALL be written to `openspec/changes/<id>/reviews/prd.json` — a
  sibling of `reviews/brainstorm.json` and `reviews/plan.json` in the same change-folder `reviews/`
  subfolder (created on demand) — using the same atomic write-temp-then-rename protocol as the other
  review markers, with its `kind` field recorded as `"prd"`. The `kind = prd` review loop SHALL NOT use a
  separate epic-scoped marker location.
- The standalone `openspec/prds/` folder SHALL NOT be created at runtime and SHALL NOT be referenced by
  any PRD-family skill or command.

Because the lowest-story resolver scans active and archived changes, a reader or writer SHALL resolve the
change folder via that scan (it may be the active `openspec/changes/<id>/` or the archived
`openspec/changes/archive/<date>-<id>/` path) rather than assuming the active path, so PRD resolution
survives archival of the anchor change.

This relocation SHALL NOT change PRD authoring logic, the PRD review rubric, the dual-reviewer
convergence loop, `codex.mode` gating, the prd-gate, or the marker JSON schema — only the on-disk
location of the PRD and its marker.

#### Scenario: PRD authored into the change folder

- **WHEN** `/ptp:prd` (or its inline fallback) authors a PRD for an epic
- **THEN** it writes the PRD to `openspec/changes/<id>/prd.md` (the epic's lowest-numbered story) and does
  NOT create or write to any `openspec/prds/` folder

#### Scenario: PRD review marker is a change-folder sibling

- **WHEN** a `kind = prd` review loop reaches a terminal state and writes its marker
- **THEN** it writes `openspec/changes/<id>/reviews/prd.json` (alongside `reviews/brainstorm.json` and
  `reviews/plan.json`) with `kind: "prd"`, via the atomic write-temp-then-rename protocol, and writes NO
  marker under `openspec/prds/reviews/`

#### Scenario: PRD readers resolve the change-folder path

- **WHEN** any PRD reader (`/ptp:review-prd`, `/ptp:review-prd-full`, `/ptp:codex-review-prd`,
  `/ptp:codex-review-prd-loop`, `/ptp:prd-full`) locates an epic's PRD
- **THEN** it resolves `openspec/changes/<id>/prd.md` via the active-or-archived lowest-story scan, and a
  missing file there is the Critical "no PRD to review" finding (NOT a lookup under `openspec/prds/`)

#### Scenario: No standalone prds folder remains referenced

- **WHEN** the PRD-family skills, commands, README, and active delta specs are inspected
- **THEN** none of them reference `openspec/prds/<epic>-<slug>.md` or
  `openspec/prds/reviews/<epic>-<slug>.json`; the canonical paths are `openspec/changes/<id>/prd.md` and
  `openspec/changes/<id>/reviews/prd.json`

#### Scenario: Co-located PRD survives archival of its anchor change

- **WHEN** the epic's lowest-numbered story change is archived to
  `openspec/changes/archive/<date>-<id>/`
- **THEN** `prd.md` and `reviews/prd.json` are carried into the archive folder with it, and the
  lowest-story resolver (which scans archived changes) still resolves the same `<id>` and locates the PRD
  at the archived path
