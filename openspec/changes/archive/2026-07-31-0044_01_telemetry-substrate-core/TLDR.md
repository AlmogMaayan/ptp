# TLDR — 0044_01_telemetry-substrate-core

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Draw an explicit, machine-checkable substrate/leaf boundary through the
3,459-line `ptp-telemetry` skill and give every citable section a stable anchor, so the eight
following slices can extract one subcommand each without breaking any of the ~670 section citations —
changing no behavior at all.

## What changes

- A new `## 0. The substrate map and the leaf reference contract` section holds the classification
  rule, the sentinel syntax, a 71-row anchor registry, the frozen-numbering rule, and a five-rule
  leaf reference contract.
- 71 invisible HTML-comment sentinels mark every section as `substrate` or `leaf owner=<subcommand>`
  and give it a number-independent anchor id.
- Several sections are carved at sub-section granularity: §17.0–§17.2 and §19's footer obligation are
  substrate inside `report`; §12.1 and §13.2 are substrate inside `export` and `setup`; and §14.1
  (`start`) / §14.5 (`stop`) are leaves inside the substrate sink-lifecycle section, so all seven
  subcommands have a cut line.
- Four new `## Hard rules` bullets pin frozen numbering, the anchor citation form, the leaf reference
  contract, and the non-normative substrate→leaf direction rule.
- 21 citation sites across five sibling skills and `commands/telemetry.md` now cite anchors instead
  of (or in addition to) section numbers (15 repoints + 6 additions).
- Nothing is deleted, moved, or reworded — `/ptp:telemetry`'s seven subcommands behave identically,
  and both bundled scripts are untouched by this slice.

## Surface area

**Files**
- `skills/ptp-telemetry/SKILL.md` — modified — gains `## 0`, 71 anchor sentinels, 4 Hard-rules bullets.
- `skills/ptp-run-at-model/SKILL.md` — modified — 5 citations repointed at anchors.
- `skills/ptp-codex-mode/SKILL.md` — modified — 6 citations repointed at anchors.
- `skills/ptp-config/SKILL.md` — modified — 3 repointed, 1 anchor citation added.
- `skills/ptp-full-apply/SKILL.md` — modified — 4 prose-only references gain anchor citations.
- `skills/ptp-change-selector/SKILL.md` — modified — 1 prose reference gains an anchor citation.
- `commands/telemetry.md` — modified — 1 citation repointed at an anchor.
- `openspec/changes/0044_01_telemetry-substrate-core/specs/telemetry/spec.md` — added — 5 new requirements.

**Classes / components** — None.

**Methods / functions** — None.

**Models / data** — None. (The anchor registry is documentation, not a runtime structure; no config
key, ledger field, CSV column, or mapping table changes.)
