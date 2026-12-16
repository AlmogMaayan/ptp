# TLDR — 0044_08_telemetry-report-leaf

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Move the roughly 600 `report`-owned lines of the 723-line `/ptp:telemetry report` layer
out of the 3,459-line
`ptp-telemetry` monolith into its own skill with its own `/ptp:telemetry-report` command — keeping
every section number and leaving the substrate invariants behind — so every existing reference still
resolves, with zero behaviour change.

## What changes

- **New skill** `skills/ptp-telemetry-report/SKILL.md` holds §16, §17.3–§17.7, §18, §19.1–§19.5, §20
  and §21 **at those numbers**: the selector delegation and the `write`-keyword strip,
  `concurrency_factor` and the derived figures, the breakdowns and top-N sinks
  and the per-iteration review view, the five data-quality footer items, the write posture and the two
  empty cases, and retention pruning.
- **The invariants `analyze` shares stay put.** `0044_01` classifies §17.0's banned
  `wall − Σllm − Σtool` subtraction, §17.1/§17.2's two never-conflated headline figures, and §19's
  footer obligation as **substrate**; this slice cites them by anchor and moves none of them.
- **New command** `commands/telemetry-report.md` exposes `/ptp:telemetry-report`.
- **`/ptp:telemetry report` keeps working**, rewired to the same skill. Two front doors, one
  methodology — and **neither parses the `write` keyword**, so they cannot drift.
- **All six `## 16.`–`## 21.` headings stay** in the monolith — §16, §18, §20 and §21 as redirect
  stubs, §17 as a retained substrate stub around §17.0–§17.2, and §19 as the substrate section it
  already is. **Nothing is renumbered anywhere**, so a pre-split `§17.4` reference resolves to the
  same content under the same number.
- **Anchors move with their sections**, the stubs get substrate anchors of their own, five substrate
  subsections that this slice is the first to cite cross-file get anchors added, the monolith's
  registry is kept in bijection, and the three external citations of moved anchors (two in
  `ptp-config`, one in `ptp-change-selector`) have their skill name corrected — one line each.
- **The monolith's `## Hard rules` is left alone** — `0044_01` reserves that section for `0044_09`, so
  the new skill states its own rather than excising the old ones.
- **The footer is instantiated from the substrate's footer obligation** (cited, not copied), and
  `telemetry.retentionDays` stays a substrate config key — only the pruning behaviour moves.
- **Six ADDED spec requirements** in the `telemetry` capability. No behaviour changes, so nothing is
  MODIFIED.
- Docs, README, version history, and both manifests are deliberately left to
  `0044_09_telemetry-router-and-docs`.

## Surface area

**Files**

- `skills/ptp-telemetry-report/SKILL.md` — added — the `report`-owned methodology, moved verbatim at
  its existing numbers.
- `commands/telemetry-report.md` — added — the standalone `/ptp:telemetry-report` front door.
- `skills/ptp-telemetry/SKILL.md` — modified — the report leaves removed, all six headings retained
  (§17 as a substrate stub, §19 unchanged as substrate); five anchor sentinels added and the `## 0`
  registry updated; `## Hard rules` untouched.
- `commands/telemetry.md` — modified — the `report` arm rewired; no step added, removed, or
  renumbered.
- `skills/ptp-config/SKILL.md`, `skills/ptp-change-selector/SKILL.md` — modified — one skill name per
  anchor citation, nothing else.
- `openspec/changes/0044_08_telemetry-report-leaf/specs/telemetry/spec.md` — added — six ADDED
  requirements.

**Classes / components**

None. This repository's ptp surface is markdown; the change adds no executable component.

**Methods / functions**

None. No code is written or modified; nothing under `scripts/` is touched.

**Models / data**

None. No record shape, no CSV column, and no store path changes, and no telemetry data is read,
written, moved, or deleted by this change.
