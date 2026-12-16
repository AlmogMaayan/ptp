# Proposal — analyze writes to change folder

## Why

`/ptp:analyze` writes its analysis doc to `openspec/analysis/`, a sidecar folder disconnected
from the `openspec/changes/` change it usually precedes — so the evidence that motivates a change
lives apart from the change itself. Co-locating the analysis with the change (creating a minimal
change to house it when none exists yet) keeps the diagnostic trail attached to the work it informs.

## What Changes

- `/ptp:analyze` writes its analysis doc to `openspec/changes/<change-id>/YYYY-MM-DD-<subject>-analysis.md`
  instead of `openspec/analysis/YYYY-MM-DD-<subject>-analysis.md`.
- The `ptp-analyze` skill resolves a relevant active change to house the doc; when none is relevant,
  it allocates a fresh epic via `ptp-change-selector` §4 and creates a **minimal** change folder
  holding **only** the analysis doc.
- The "No `openspec/changes/` artifacts" hard rule is **narrowed** (in both `commands/analyze.md`
  and `skills/ptp-analyze/SKILL.md`): only the analysis doc may be written under the change folder;
  proposal/design/tasks/spec-delta are still forbidden.
- The "No epic allocation" hard rule is **replaced** (both files) with allocation-via-`ptp-change-selector`-§4
  only when no relevant change exists.
- Frontmatter `description` and intro/Purpose lines in both files are updated to state the new path.
- `/ptp:analyze` is added to `ptp-change-selector` §4 (producer usage) and §5 (Role A producers) as a
  limited producer that allocates an epic only to house an analysis doc.

## Context

`/ptp:analyze` is a read-only diagnostic command. `commands/analyze.md` is a thin wrapper that
delegates all methodology to the `ptp-analyze` skill and restates only a short `## Hard rules` list;
`skills/ptp-analyze/SKILL.md` owns the methodology and currently writes to
`openspec/analysis/YYYY-MM-DD-<subject>-analysis.md`. Both files carry mirrored absolute prohibitions:
"no `openspec/changes/` artifacts" and "no epic allocation". `skills/ptp-change-selector/SKILL.md`
§4 owns the epic-allocation algorithm (scans active + archived for the next epic number) and §5 lists
the producers permitted to allocate — currently `/ptp:plan-multiple`, `/ptp:plan`, `/ptp:brainstorm`,
explicitly excluding `/ptp:analyze`.

The gap: the analysis doc lands in a sidecar folder (`openspec/analysis/`) instead of beside the
change it informs. The request is to redirect that output into the appropriate change folder, creating
a minimal one when none is relevant. Because the command's hard rules mirror the skill's, and both
reference the target path, the three files must change together to stay consistent.

## Goals

- Running `/ptp:analyze "<subject>"` writes exactly one analysis doc at
  `openspec/changes/<change-id>/YYYY-MM-DD-<subject>-analysis.md`.
- When an active change's scope overlaps the subject, the doc is written into that change's folder
  (no new epic allocated).
- When no active change is relevant, the skill allocates a fresh epic via `ptp-change-selector` §4
  and creates a minimal `XXXX_01_<subject-slug>` folder containing only the analysis doc.
- The hard rules in `commands/analyze.md` and `skills/ptp-analyze/SKILL.md` are mutually consistent:
  both permit the doc-only change-folder write and §4 allocation, both still forbid
  proposal/design/tasks/spec-delta and any source edit/fix.
- `ptp-change-selector` lists `/ptp:analyze` as a producer (§4 and §5), so the allocation is
  sanctioned by the single-source-of-truth selector skill.

## Non-goals

- `/ptp:analyze` does NOT begin producing proposal/design/tasks/spec-delta artifacts — it still writes
  exactly one file (the analysis doc).
- No change to the investigation methodology (classify → route → investigate), the analysis-doc schema,
  or the stop-and-recommend protocol.
- No change to the read-only-on-source guarantee or the no-fix rule.
- No automated relevance-matching algorithm is introduced; relevance remains a documented judgment call
  with a safe default (allocate fresh when ambiguous).
- `/ptp:analyze` does not run `openspec validate` (a doc-only folder is not a validatable change).

## Alternatives considered

- **Approach A — one coherent change (CHOSEN).** Edit `skills/ptp-analyze/SKILL.md`,
  `commands/analyze.md`, and `skills/ptp-change-selector/SKILL.md` together in a single change.
  *Tradeoffs:* lowest risk of an inconsistent intermediate state; the three files describe one behavior
  from different altitudes and are irreducibly coupled. Effort low (Markdown edits), fully reversible.
  Won because the consistency constraint is a hard coupling — splitting produces a contradictory
  shipped state.
- **Approach B — split skill-then-command.** Ship the skill edit first, the command-mirror second.
  *Rejected:* after the first slice ships, the command's hard rules still forbid `openspec/changes/`
  while the skill writes there — a self-contradictory, non-shippable intermediate. Higher blast radius
  for no benefit.
- **Approach C — split redirect-to-existing then auto-create.** Ship "write into an existing relevant
  change, else fall back to `openspec/analysis/`" first, then add allocation. *Rejected:* the fallback
  is throwaway scaffolding the request never asks for, and both slices relax the identical hard-rule
  lines — the independence is illusory (false decomposition).

Full brainstorm rationale: see `## Source`.

## Design

Three files change in lockstep:

1. **`skills/ptp-analyze/SKILL.md` (methodology owner).** The "Write the analysis doc" section gains a
   resolution step before the path: (a) judge whether any active change under `openspec/changes/`
   (excluding `archive`) has scope overlapping the subject — if so, that change's folder is the target;
   (b) otherwise allocate a fresh epic via `ptp-change-selector` §4 and create a minimal
   `XXXX_01_<subject-slug>` folder. The target path becomes
   `openspec/changes/<change-id>/YYYY-MM-DD-<subject>-analysis.md`. The date computation, kebab-slug,
   and numeric-suffix collision rules are preserved. The two hard rules are rewritten in place
   (narrowed `openspec/changes/` rule; allocation-permitting epic rule). Frontmatter `description` and
   the Purpose paragraph are updated; the "never writes proposal/design/tasks/spec-delta" guarantee is
   retained verbatim in spirit.

2. **`commands/analyze.md` (thin wrapper).** Frontmatter `description` and the intro sentence are
   updated to the new path. The `## Hard rules` block is rewritten so its two affected bullets mirror
   the skill's narrowed rules; the read-only-on-source, no-fix, and recommend-don't-perform bullets are
   unchanged.

3. **`skills/ptp-change-selector/SKILL.md` (selector single-source-of-truth).** §4 per-producer usage
   gains a `/ptp:analyze` bullet (allocates `XXXX_01_<subject>` only to house an analysis doc — no
   proposal/design/tasks). §5 Role A producer list gains `/ptp:analyze` with a note that it is a
   limited producer (analysis-doc-only; allocates only when no relevant active change exists).

Wiring/derivation order: the skill must resolve-or-allocate the change id **before** computing the
target path, since the path embeds `<change-id>`. Relevance is judged first (cheaper, avoids needless
epic allocation); allocation is the fallback.

## Risks & edge cases

- **Mis-filing into an unrelated change.** Relevance is a judgment call. Mitigation: the documented
  default when ambiguous is to allocate a fresh single-story change, so an analysis is never silently
  filed under an unrelated change.
- **Filename collision inside a change folder.** A second analysis on the same subject/date collides.
  Mitigation: the existing numeric-suffix rule (`…-analysis-2.md`) is preserved and now applies within
  the change folder.
- **Allocating an epic but writing no other artifact** could look like an empty/abandoned change to
  other ptp commands. Mitigation: the folder always contains the analysis doc (never empty); the doc is
  a legitimate occupant, and the rule explicitly permits a doc-only change folder.
- **Inconsistency between the three files** if any one is missed. Mitigation: the verification task
  greps all three for residual `openspec/analysis/` references and confirms the producer listing.
- **`openspec validate` on a doc-only folder** would warn (no proposal). Mitigation: the skill still
  does NOT run validate, and the folder is intentionally not a validatable change.

## Impact

- **Affected capability:** introduces a new `analyze` spec capability under
  `openspec/changes/0006_01_analyze-writes-to-change-folder/specs/analyze/spec.md` (no pre-existing
  `openspec/specs/analyze/`). Also touches the behavior described by `ptp-change-selector` (producer
  membership).
- **Backwards compatibility:** N/A — pre-production tooling. Existing docs already in
  `openspec/analysis/` are untouched; only future analyses change location.
- **Docs/migration:** no migration of existing files. The three Markdown definition files are the only
  surface area.
- **Telemetry:** none.

## Success criteria

- `skills/ptp-analyze/SKILL.md` and `commands/analyze.md` contain no `openspec/analysis/` target-path
  or hard-rule references (only intentional historical/contrast mentions, if any, remain — and none are
  required).
- The "Write the analysis doc" section of the skill targets
  `openspec/changes/<change-id>/YYYY-MM-DD-<subject>-analysis.md` and documents resolve-relevant-else-allocate.
- Both files' hard rules permit the doc-only change-folder write and §4 allocation, and still forbid
  proposal/design/tasks/spec-delta and any source fix.
- `skills/ptp-change-selector/SKILL.md` lists `/ptp:analyze` as a producer in §4 and §5 Role A.

## Source

- Brainstorm: `E:/git/AlmogMaayan/ptp/openspec/changes/0006_01_analyze-writes-to-change-folder/brainstorm.md`
