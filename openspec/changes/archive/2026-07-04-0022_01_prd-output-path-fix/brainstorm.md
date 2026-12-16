# Brainstorm — 0022_01_prd-output-path-fix

> Autonomous-mode brainstorm (no clarifying questions; assumptions documented inline). Produced by
> `/ptp:plan` after `/ptp:plan-multiple` decided this is one coherent unit (no split).

## Context / problem

Every ptp PRD artifact is written to a standalone, top-level `openspec/prds/` folder:

- the PRD itself → `openspec/prds/<epic>-<slug>.md`
- the PRD review-convergence marker → `openspec/prds/reviews/<epic>-<slug>.json`

Every other ptp artifact for a change — `brainstorm.md`, `proposal.md`, `design.md`, `tasks.md`,
`effort.md`, `TLDR.md`, spec deltas, and the brainstorm/plan review markers
(`reviews/brainstorm.json`, `reviews/plan.json`) — lives **inside the change folder**
`openspec/changes/<id>/`. PRDs are the one exception, sitting in their own keyed folder. The user wants
PRDs co-located with everything else "like all other ptp commands and skills," and a version bump.

The PRD path is a **shared constant** referenced by one writer (`ptp-prd`) and many readers
(`ptp-review-prd`, `ptp-review-prd-full`, `codex-review-prd`, `codex-review-prd-loop`,
`ptp-review-loop` `kind = prd`, `ptp-prd-full`). The capabilities exist only as deltas in still-active
(unarchived) changes `0019_01`, `0021_01`, `0021_02` — `openspec/specs/` has no PRD capability yet.

## Goal

Move the canonical PRD location from the standalone `openspec/prds/` folder into the designated change
folder, eliminating `openspec/prds/` entirely, and bump the plugin version `0.1.31 → 0.1.32`.

- PRD file: `openspec/changes/<id>/prd.md` where `<id>` = the epic's lowest-numbered story (the same
  lowest-story resolution that derives `<slug>` today, scanning active + archived changes).
- PRD marker: `openspec/changes/<id>/reviews/prd.json` — a third sibling beside `reviews/brainstorm.json`
  and `reviews/plan.json`.

## Options considered

### Anchor + filename for the relocated PRD

1. **`openspec/changes/<id>/prd.md`, `<id>` = epic's lowest-numbered story (CHOSEN).** Reuses the
   existing lowest-story resolution (already used for `<slug>` and already scanning active + archived),
   so no new resolver. Constant filename `prd.md` — the change folder disambiguates, no slug needed.
   Co-locates with every other artifact and with the brainstorm/plan markers. One PRD per epic semantics
   preserved (anchored to the lowest story).
   - *Tradeoff:* the PRD now archives with its anchor change (see Risks). Acceptable — it is exactly the
     "co-locate like all other ptp artifacts" intent.

2. **`openspec/changes/<id>/prd-<slug>.md` (keep the slug in the filename).** Rejected — redundant: the
   change folder already names the slice; a slug in the filename duplicates that and breaks the constant
   "all markers/files have stable basenames" pattern (`brainstorm.md`, `proposal.md`, `prd.md`).

3. **Anchor to a different story (e.g. highest, or a synthetic epic folder).** Rejected — the
   lowest-story anchor is already the established convention for the `<slug>` and the epic scan; any other
   anchor invents a second resolution rule.

### PRD review-marker location

1. **`openspec/changes/<id>/reviews/prd.json` (CHOSEN).** Makes `kind = prd` write its marker exactly
   like `kind = brainstorm` (`reviews/brainstorm.json`) and `kind = artifact` (`reviews/plan.json`) —
   **eliminating the epic-scoped special case** in `ptp-review-loop`. The marker `kind` field stays
   `"prd"`. Same atomic write-temp-then-rename protocol.

2. **Keep the marker epic-scoped under `openspec/changes/<id>/` but with the slug basename.** Rejected —
   keeps a needless naming divergence from the other two markers.

### OpenSpec spec-delta strategy for THIS change

The PRD path requirements live only in active-change deltas, not main specs, so `0022_01` cannot
`MODIFY` a main-spec requirement that does not exist yet.

1. **Correct the three active deltas in place (tasks) + add a small new `prd-location` capability spec
   for `0022_01`'s own delta (CHOSEN).** The in-place corrections keep `0019_01`/`0021_01`/`0021_02`
   internally consistent so that when they archive, main specs already carry the new path. `0022_01`'s
   own `prd-location` ADDED requirement durably records the co-location convention and lets
   `openspec validate 0022_01 --strict` pass cleanly (ADDED needs no pre-existing main-spec requirement).

2. **No spec delta for `0022_01` (pure artifact/doc correction).** Rejected — the behavior (where files
   are written) genuinely changes; a durable convention requirement is the honest record and matches the
   ptp "spec deltas when behavior changes" norm.

## Assumptions

- "the designated change under /openspec/changes" = the epic's **lowest-numbered story** change folder
  (the natural anchor; already how the slug + epic scan work). One PRD per epic is preserved.
- Constant filename `prd.md` (no slug) is desired — consistent with `brainstorm.md`/`proposal.md`.
- Editing the three **active** (unarchived) delta specs in place is in-scope and correct: they are
  in-flight artifacts describing the very behavior being changed; correcting them now keeps them
  consistent before they archive. Historical `brainstorm.md`/`proposal.md`/`tasks.md`/`TLDR.md` in those
  old changes are **not** touched.
- Version bump `0.1.31 → 0.1.32` in both `plugin.json` and `marketplace.json`, plus a README changelog
  row.

## Risks / edge cases

- **Archiving now carries the PRD + marker.** Previously the epic-scoped marker lived outside any change
  folder and was unaffected by archiving an individual change. With co-location, archiving the
  lowest-story change moves `prd.md` and `reviews/prd.json` into `openspec/changes/archive/<date>-<id>/`.
  The lowest-story resolver already scans active **and** archived changes, so it still resolves the same
  `<id>` and can find the PRD at the archived path. Readers/writers MUST therefore resolve the change
  folder via that active-or-archived scan (not assume `openspec/changes/<id>/`). This trade-off is
  acceptable and is the point of co-location.
- **Shared-constant consistency (the main risk).** Writer and all readers reference the same path; they
  must change atomically or a reader looks at the old path and falsely reports "no PRD" (Critical). This
  is why `/ptp:plan-multiple` did not split — there is no independently-shippable subset.
- **`openspec validate --strict` placement.** `prd.md` and `reviews/prd.json` are non-spec files in the
  change folder, exactly like `brainstorm.md` and `reviews/brainstorm.json` — `validate`/`archive`
  already tolerate those siblings, so `prd.md`/`reviews/prd.json` are tolerated identically.
- **Stale references.** Any missed `openspec/prds` reference leaves a dangling path. Mitigation: a final
  repo-wide `grep -r "openspec/prds"` task that must return zero hits outside historical/ archived files.

## Recommended direction

Option 1 across the board: co-locate at `openspec/changes/<id>/prd.md` + `reviews/prd.json`, eliminate
`openspec/prds/`, correct the three active deltas in place, add a `prd-location` convention spec for
`0022_01`, bump version. One coherent change; no split.
