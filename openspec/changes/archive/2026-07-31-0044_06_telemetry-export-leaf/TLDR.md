# TLDR — 0044_06_telemetry-export-leaf

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Move `export`'s contract out of the 3459-line `ptp-telemetry` skill into its own
skill and command, leaving a pointer behind so every existing `§12.x` citation still resolves, and
changing no behavior.

## What changes

- New `skills/ptp-telemetry-export/SKILL.md` — the single source of truth for `export` (today's
  §12.2–§12.6, at those same numbers), citing the substrate by anchor id for the
  raw-store/span-record/mapping-table contracts and delegating the derivation to
  `scripts/ptp-otel-sink.js`.
- New `/ptp:telemetry-export` command; `/ptp:telemetry export` keeps working and behaves identically.
- `## 12. export` in the monolith is retained as a substrate stub — §12.1 (the raw store's mutability
  contract, which the substrate slice classifies `substrate`) stays put verbatim, joined by a single
  pointer line. No provenance map is needed: the new skill keeps the section numbers `§12.2`–`§12.6`,
  as the substrate slice requires, so a `§12.4` citation still finds the same content. The monolith's
  frontmatter is left alone for `0044_09`. Two substrate pointers (§14.7→§12.5, §12.1→§12.3) are
  converted to anchor citations of the new skill, and the anchor registries in both files are kept in
  bijection with their sentinels.
- Three new `telemetry` spec requirements covering the new home, the two equivalent entry points, and
  citation resolvability.
- Nothing behavioral moves: no flag, no selector, no change to the raw store, and no change to the
  executable, the analysis script, or the README.

## Surface area

- **Files:**
  - `skills/ptp-telemetry-export/SKILL.md` — added — the extracted `export` contract.
  - `commands/telemetry-export.md` — added — the `/ptp:telemetry-export` front door.
  - `commands/telemetry.md` — modified — the `export` arm routes to the new skill.
  - `skills/ptp-telemetry/SKILL.md` — modified — §12.2–§12.6 replaced by a one-line stub, §12.1 retained in place, two substrate pointers converted, three `## 0` registry rows updated; frontmatter unchanged.
  - `openspec/changes/0044_06_telemetry-export-leaf/specs/telemetry/spec.md` — added — three ADDED requirements.
- **Classes / components:** None.
- **Methods / functions:** None — `scripts/ptp-otel-sink.js` is untouched.
- **Models / data:** None — the store layout, the raw NDJSON records, and the 26-column `spans.csv` are unchanged.
