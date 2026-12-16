# TLDR — 0032_04_telemetry-report

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add `/ptp:telemetry report`, the analysis layer that turns the telemetry store into
the epic's actual answer — where time goes across the ptp pipeline — while making it impossible to
report the plausible-looking wrong number.

## What changes

- New `/ptp:telemetry report [selector]`, reusing the existing change-selector grammar with no
  additions.
- Two headline numbers that are never conflated: aggregate work time and elapsed wall time (a union of
  span intervals plus every closed ledger run's window — deliberately *not* claimed to be a critical
  path, which these records cannot support), plus `concurrency_factor`, which reports how much counted
  work overlapped on average and is explicitly not a count of agents.
- `wall − llm − tool` is banned as a stated invariant — under fan-out it can go negative and means
  nothing. Wall time is measured directly from the recorded span start times and durations instead; the
  trace/span/parent ids feed only the secondary nested-chain diagnostic.
- Breakdowns by phase × role × span kind, and by `tool_class` so repo search and builds/tests are
  separately readable.
- Top-N time sinks (N = 10), including the *costliest repeated* identical tool call — repetition filters,
  total time ranks — ptp's characteristic waste pattern, since each review iteration starts cold.
- Per-review-iteration cost as two labelled numbers (work time and wall time), plausibly the epic's
  single most actionable output; iterations are derived from ledger grouping, since nothing records an
  iteration number.
- A mandatory data-quality footer, so the report can never quietly hide a broken join — including which
  of the two possible sources produced the wall figure, plus a Codex line resolved from two independent
  inputs
  (configuration state and ledger evidence) rather than guessed from an empty span set.
- Optional `report.md` write, requested by a literal `write` keyword stripped before selector
  resolution; otherwise the run creates and modifies nothing, its only filesystem effect being
  retention's deletion of aged raw files.
- Reads the derived files only (`spans.csv`, `runs.ndjson`), never `raw/`; `_unattributed/spans.csv` is
  read for the footer count alone and never enters a body figure.
- New `telemetry.retentionDays` (default 30) pruning the reported epic's `raw/` only, during `report`
  only — never the shared `_unattributed/` store.
- Composes with Codex data without requiring it, so it is shippable before or after
  `0032_06_codex-telemetry`, and stays correct even if that slice ships coarse ledger-only attribution
  and never emits a Codex span.

## Surface area

**Files**
- `skills/ptp-telemetry/SKILL.md` — modified — the report methodology, the banned-subtraction invariant,
  the footer contract, and retention.
- `commands/telemetry.md` — modified — exposes the `report` subcommand.
- `skills/ptp-change-selector/SKILL.md` — modified — one line adding the report to the set-capable
  consumer list; the grammar is untouched.
- `skills/ptp-config/SKILL.md`, `commands/config.md` — modified — register `telemetry.retentionDays`.
- `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — report
  walkthrough, worked `concurrency_factor` reading, retention note, lockstep version bump.
- `openspec/changes/0032_04_telemetry-report/specs/{telemetry,change-selector,config,plugin-docs}/spec.md`
  — added — four spec deltas.

**Classes / components**
- Report renderer — new — headline figures, breakdowns, top-N sinks, per-iteration view, footer.
- Wall-time resolver — new — one interval union over span extents **and** every closed ledger run's
  window, so partly instrumented and coarse-Codex runs contribute their uncovered remainder; sources and
  uncovered share both labelled.
- Nested-chain diagnostic — new, secondary — walks the parent graph with explicit handling for dangling
  edges, duplicate ids, and cycles; never feeds `concurrency_factor`.
- Review-iteration deriver — new — ledger grouping, ordering, numbering, and overlap flagging.
- Retention pruner — new — bounded to aged files under `raw/`, invoked only from `report`.

**Methods / functions**
- Aggregation passes over the store: work-time summation by `span_kind`, per-trace longest-chain walk,
  cross-trace interval union, `concurrency_factor` derivation, `tool_class` grouping, repeated-call
  ranking by count × mean duration, review-iteration grouping, and footer assembly.

**Models / data**
- `report.md` — added — optional rendered report inside the epic's telemetry folder.
- `telemetry.retentionDays` — added — integer config key, default 30.
- Span record and `spans.csv` — unchanged. This slice reads only; it collects nothing.
