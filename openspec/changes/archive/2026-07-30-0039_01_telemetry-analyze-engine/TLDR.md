# TLDR — 0039_01_telemetry-analyze-engine

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Ship a dependency-free `scripts/ptp-telemetry-analyze.js` that renders a
de-nested LLM-vs-tools work breakdown in one call — excluding wrapper spans whose duration is the
*gross* wall time of a whole subagent — plus the `ptp-telemetry` skill section that owns the
methodology.

## What changes

- New helper `scripts/ptp-telemetry-analyze.js`, invoked
  `node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root> [--format=json]`.
- Six outputs from one call: leaf-work split, inside-subagent vs main-agent (with per-tool and
  per-model rows), token burn by model, tool work by `tool_name`, bash-by-command, and a mandatory
  data-quality footer.
- Bash rows group on the leading **segment head** (`cd repo && npm test` → `npm`), reusing the
  `tool_class` table's split-and-normalise rule — a plain first-word key would file 53.8% of
  command-bearing Bash rows, and 93.6% of their duration, under `cd`.
- **New invariant:** rows with `tool_name` `Agent`/`Workflow`, or `raw_span_name`
  `claude_code.subagent_completed`, are excluded from every leaf total and reported separately — the
  work inside an `Agent` span measures 96–102% of the span's own duration, so counting the span too
  roughly doubles that work.
  Keyed on `tool_name`/`raw_span_name`, **never** `tool_class` (that bucket also holds `Skill`).
- Nesting detected by timestamp containment (the store populates no parent links, and subagent rows
  carry the parent's session id); parent links preferred if a future store supplies them; the method
  used is always named in the footer. Known limit: a **background** dispatch runs concurrently with its
  parent, so main-agent work overlapping it is counted inside-subagent — disclosed, with the count of
  uncovered `subagent_completed` windows (not a count of background dispatches, and no bound on one in
  either direction — it can both over- and under-count), in the footer.
- Prefers the raw NDJSON superset over `spans.csv`; on a CSV-only store the bash table is omitted with
  a stated reason instead of being faked. Because retention prunes a reported epic's `raw/` but never
  `spans.csv`, that preference bounds the scope to the raw-retained window for a pruned epic directory
  — stated in the footer, with every excluded CSV-only directory named, rather than merged in.
  `_unattributed/` is never pruned, so its raw history is complete and the store is not
  retention-bounded in general.
- New `skills/ptp-telemetry/SKILL.md` §23, plus reconciling edits to §16–§21 and the Hard rules so
  every existing `report` statement stays literally true: cross-reference additions in §16–§21, and in
  the Hard rules both a qualification of the report-scoped bullets **and** new analyze-specific bullets
  (the wrapper-exclusion invariant, the footer's nesting method, the permitted and banned arithmetic,
  the raw-preferred source rule, and the create/modify/delete-nothing posture).
- analyze creates nothing, modifies nothing, and deletes nothing. No `report` figure changes.

## Surface area

**Files**
- `scripts/ptp-telemetry-analyze.js` — added — the analysis engine, Node core only.
- `skills/ptp-telemetry/SKILL.md` — modified — new §23 plus reconciling cross-references in §16–§21
  and the Hard rules.
- `openspec/changes/0039_01_telemetry-analyze-engine/specs/telemetry/spec.md` — added — 7 ADDED and
  2 MODIFIED requirements on the `telemetry` capability.

**Classes / components**
- None. The script is a flat module: pure parsing, classification, interval, and aggregation helpers,
  plus `resolveConfig` and `loadRecords`, which read config files and the store and so are not pure,
  plus a `main()`.

**Methods / functions**
- `parseArgv`, `resolveConfig`, `loadRecords`, `num`, `ts` — argument, config, and total parsing.
- `isWrapper`, `isLLM`, `isTool`, `isLeaf`, `wrapperCounts` — the exclusion invariant.
- `toInterval`, `mergeIntervals`, `coveredExtent`, `intersectUnions` — the interval algebra.
- `classifyNesting` — the inside/outside split, reporting the method it used.
- `analyze`, `renderText`, `renderJson` — the six outputs and the two renderers.

**Models / data**
- No new persisted shape. No new CSV column, no new raw field, no new write point — analyze is a
  pure reader over the existing §10.5 raw record and the existing 26-column `spans.csv`.
