# Proposal — 0022_01_prd-output-path-fix

## Why

Every ptp artifact for a change lives inside `openspec/changes/<id>/` except the PRD, which sits in a
standalone top-level `openspec/prds/` folder — an inconsistency the user wants removed so PRDs are
co-located "like all other ptp commands and skills."

## What Changes

- **BREAKING** (artifact location): the canonical PRD moves from `openspec/prds/<epic>-<slug>.md` to
  `openspec/changes/<id>/prd.md`, where `<id>` is the epic's lowest-numbered story.
- **BREAKING** (artifact location): the PRD review-convergence marker moves from
  `openspec/prds/reviews/<epic>-<slug>.json` to `openspec/changes/<id>/reviews/prd.json` — a sibling of
  `reviews/brainstorm.json` and `reviews/plan.json`, eliminating the `kind = prd` epic-scoped special case
  in `ptp-review-loop`.
- The standalone `openspec/prds/` folder is eliminated (no longer created at runtime).
- All PRD-family skills and commands are updated to the new paths: `ptp-prd`, `ptp-review-prd`,
  `ptp-review-prd-full`, `ptp-prd-full`, `ptp-review-loop`, and `commands/prd.md`, `prd-full.md`,
  `review-prd.md`, `review-prd-full.md`, `codex-review-prd.md`, `codex-review-prd-loop.md`.
- The three still-active PRD change deltas (`0019_01`, `0021_01`, `0021_02`) are corrected in place so
  they describe the new path before they archive.
- README PRD-family descriptions / skill table / changelog updated; plugin version bumped
  `0.1.31 → 0.1.32` in `plugin.json` and `marketplace.json`.

## Context

The PRD path is a shared constant. The writer `skills/ptp-prd/SKILL.md` produces the PRD; the readers
`skills/ptp-review-prd/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md`,
`skills/ptp-prd-full/SKILL.md`, and `skills/ptp-review-loop/SKILL.md` (`kind = prd`) — plus the six
`commands/*prd*.md` front doors — all reference `openspec/prds/<epic>-<slug>.md` and the marker
`openspec/prds/reviews/<epic>-<slug>.json`. The PRD capabilities are **not** yet in `openspec/specs/`;
they exist only as deltas in active changes `0019_01_prd-command-and-skill`,
`0021_01_prd-review-and-loop`, and `0021_02_prd-full-orchestrators`, which describe the old path and
must be corrected in place.

Part of `/ptp:plan-multiple` evaluating "the `ptp:prd*` should not create the files in `openspec/prds`
but in the designated change under `/openspec/changes` like all other ptp commands and skills; also bump
versions": the decomposition fell back to a **single** change because the writer and all readers share
one path constant and no subset is independently shippable (a writer-only or reader-only change leaves a
reader looking at the wrong path and falsely reporting "no PRD"). No sibling slices.

## Goals

- `/ptp:prd` (and the inline fallback) writes the PRD to `openspec/changes/<id>/prd.md` and creates no
  `openspec/prds/` folder.
- Every PRD reader (`/ptp:review-prd`, `/ptp:review-prd-full`, `/ptp:codex-review-prd`,
  `/ptp:codex-review-prd-loop`, `/ptp:prd-full`, and `ptp-review-loop` `kind = prd`) resolves the PRD at
  `openspec/changes/<id>/prd.md`.
- The `kind = prd` review marker is written to `openspec/changes/<id>/reviews/prd.json` via the same
  atomic write-temp-then-rename protocol used by the brainstorm/plan markers.
- The three active delta specs describe the new paths; a repo-wide search for `openspec/prds` returns no
  live references (only archived/historical text, if any).
- Plugin version reads `0.1.32` in both `plugin.json` and `marketplace.json`, with a matching README
  changelog row.

## Non-goals

- No change to PRD authoring logic, the rubric, the dual-reviewer convergence loop, `codex.mode` gating,
  the prd-gate, or the marker JSON schema — **only** the on-disk location of the PRD and its marker.
- No change to the lowest-story resolution itself (still scans active + archived changes); only the path
  it feeds changes.
- No edits to historical `brainstorm.md` / `proposal.md` / `tasks.md` / `TLDR.md` in old changes — only
  the active delta `spec.md` files listed above.
- No migration of any pre-existing `openspec/prds/*.md` file on disk (there are none — the folder is
  empty/absent in this repo).

## Alternatives considered

- **Keep the slug in the relocated filename (`openspec/changes/<id>/prd-<slug>.md`).** Rejected — the
  change folder already names the slice; a constant `prd.md` matches `brainstorm.md`/`proposal.md` and
  avoids a redundant slug. *(risk: low; effort: equal; reversibility: easy; blast radius: same.)*
- **Keep the PRD marker epic-scoped under the change folder but slug-named.** Rejected — keeps a needless
  divergence from `reviews/brainstorm.json` / `reviews/plan.json`; the constant `reviews/prd.json`
  removes the special case entirely. *(risk: low; effort: lower; reversibility: easy; blast radius:
  smaller — deletes code paths.)*
- **No spec delta for `0022_01` (pure doc/artifact correction).** Rejected — the artifact location genuinely
  changes; a small `prd-location` convention requirement is the honest durable record and validates
  cleanly. *(risk: low; effort: minimal; reversibility: easy.)*
- **Split into writer / reader / version slices.** Rejected by `/ptp:plan-multiple` — the shared path
  constant makes any partial application a broken intermediate (a reader pointed at the wrong path); not
  independently shippable.

## Design

The change is a co-ordinated find-and-correct of one path constant plus a version bump. There is no
executable code — every artifact is a Markdown skill/command/spec or a JSON manifest.

- **Anchor + filename.** `<id>` = the epic's lowest-numbered story, resolved by the existing
  active-or-archived scan (`skills/ptp-prd/SKILL.md` "Output naming" rule). Filename is the constant
  `prd.md`. Because the resolver scans archived changes too, readers MUST resolve the change folder via
  that scan (it may be `openspec/changes/<id>/` or `openspec/changes/archive/<date>-<id>/`) rather than
  assuming the active path.
- **Marker.** `ptp-review-loop` `kind = prd` now writes `openspec/changes/<id>/reviews/prd.json` exactly
  like `kind = brainstorm` writes `reviews/brainstorm.json` and `kind = artifact` writes
  `reviews/plan.json` — same `reviews/` subfolder (created on demand), same atomic
  write-temp-then-rename protocol, same `deferMarker` contract. The marker `kind` field stays `"prd"`.
  The epic-scoped special-case prose in `ptp-review-loop` (Location section, per-kind file naming,
  stable-key basename) collapses into the shared change-folder path; the stable-key `artifact_filename`
  becomes the constant `"prd.md"`.
- **Edit surface (per the file list in What Changes).** Five skills, six commands, three active delta
  specs, README, and the two version manifests. Each `openspec/prds/<epic>-<slug>.md` →
  `openspec/changes/<id>/prd.md` and each `openspec/prds/reviews/<epic>-<slug>.json` →
  `openspec/changes/<id>/reviews/prd.json`; each "create `openspec/prds/` at runtime" note is removed or
  retargeted to the change folder's `reviews/` mkdir-if-absent.
- **`0022_01` own spec delta.** Adds a new `prd-location` capability with one requirement recording the
  co-location convention, so `openspec validate 0022_01 --strict` passes without needing a main-spec
  requirement that does not exist yet.

## Risks & edge cases

- **Shared-constant inconsistency (primary risk).** A missed reference leaves a reader on the old path →
  false "no PRD" Critical. Mitigated by the explicit per-file task list and a final repo-wide
  `grep -r "openspec/prds"` gate that must show no live references.
- **Archive interaction.** Co-location means archiving the lowest-story change carries `prd.md` and
  `reviews/prd.json` into the archive folder. The active-or-archived lowest-story scan still resolves the
  same `<id>`, so resolution survives archival; documented as an accepted trade-off in `design.md`.
- **`openspec validate`/`archive` tolerance.** `prd.md` and `reviews/prd.json` are non-spec siblings just
  like `brainstorm.md` and `reviews/brainstorm.json`, which `validate --strict` and `archive` already
  tolerate — no new tolerance needed.
- **Empty/boundary.** No `openspec/prds/*` files exist on disk, so there is nothing to migrate; the
  change is purely textual + version metadata.
- **Validation failure.** If `openspec validate 0022_01 --strict` rejects the new `prd-location`
  capability shape, fix the delta format (not the direction).

## Impact

- **Affected spec capabilities:** new `openspec/changes/0022_01_prd-output-path-fix/specs/prd-location/spec.md`
  (ADDED). In-place corrections to the active deltas
  `openspec/changes/0019_01_prd-command-and-skill/specs/prd-authoring/spec.md`,
  `openspec/changes/0021_01_prd-review-and-loop/specs/review-loop/spec.md`,
  `openspec/changes/0021_01_prd-review-and-loop/specs/review-prd/spec.md`,
  `openspec/changes/0021_02_prd-full-orchestrators/specs/review-prd/spec.md`.
- **Backwards-compatibility:** N/A — pre-production; no `openspec/prds/*` artifacts exist to migrate.
- **Docs / migration:** README PRD-family text + changelog updated; version bumped in `plugin.json` and
  `marketplace.json`.

## Success criteria

- `grep -r "openspec/prds"` over the repo returns no live references in skills, commands, README, or
  active delta specs (archived/historical text excluded).
- `skills/ptp-prd/SKILL.md` documents writing to `openspec/changes/<id>/prd.md` and no longer creates
  `openspec/prds/`.
- `skills/ptp-review-loop/SKILL.md` documents the `kind = prd` marker at
  `openspec/changes/<id>/reviews/prd.json` with `artifact_filename = "prd.md"`, with no epic-scoped
  special case remaining.
- All six `commands/*prd*.md` and the four reader/author skills reference the new PRD + marker paths.
- `plugin.json` and `marketplace.json` both read `0.1.32`; README has a `0.1.32` changelog row.
- `npx -y openspec validate 0022_01_prd-output-path-fix --strict` passes.

## Source

- Brainstorm: `E:/git/AlmogMaayan/ptp/openspec/changes/0022_01_prd-output-path-fix/brainstorm.md`
- Originating request (via `/ptp:plan-multiple`, fell back to a single plan — no sibling slices): "the
  `ptp:prd*` should not create the files in `openspec/prds` but in the designated change under
  `/openspec/changes` like all other ptp commands and skills. also bump versions."
