# Brainstorm — 0032_04_telemetry-report

Autonomous brainstorm (run inline from `/ptp:plan-multiple` → `/ptp:plan`; **no clarifying questions
were asked** — assumptions are tagged **[ASSUMPTION]**). Slice-scoped, derived from the epic brainstorm
at `openspec/changes/0032_01_agent-telemetry-tracking/brainstorm.md`, specifically its design question 5
(the reporting layer) and platform-research consequence 3 (the concurrency invariant).

## Scope of this slice

Slice 4 of 4, and the one that answers the question the epic was created to answer: *where is time
wasted across the ptp pipeline?* Slices 1–3 built the store; this slice reads it. Nothing new is
collected here.

## The invariant that shapes the whole report

The epic brief itself raised the concurrency caveat, and it is adopted here as a hard design invariant:

> **Never compute "other time" as `wall − llm − tool`.**

The reason is not stylistic. Parallel tool calls and concurrent agents make the component sums
*overlap*, so subtracting them from wall time produces a number that is not merely imprecise but
meaningless — it can be negative, and its sign carries no information. ptp makes this concrete: a
`ptp-full-apply` fan-out has several agents' worth of work in flight, so Σwork legitimately exceeds
wall time.

The honest presentation is therefore **two headline numbers that are never conflated**:

- **Aggregate work time** = Σ(llm) + Σ(tool). "How much agent-work happened."
- **Critical-path wall time** — reconstructed from `trace_id` / `span_id` / `parent_span_id`, the
  columns slice 2 populates precisely so this is possible. "How long you actually waited."

plus **`concurrency_factor = Σwork / wall`**. A factor of 2.4 reads as "roughly 2.4 agents' worth of
work in flight" — which is the useful, honest way to present fan-out, and is exactly why the naive
subtraction is banned rather than merely discouraged.

**[ASSUMPTION]** Each agent turn produces its own root span, so a trace is a coherent unit for
critical-path reconstruction. Where parent links are missing, the report falls back to interval-union
wall time and says so in the footer rather than silently guessing.

## What the report must answer, ranked by value

1. **Per-review-iteration cost.** `ptp-review-loop` runs up to `review.maxIterations`. Cost per
   iteration is plausibly the single highest-value number this whole epic produces — it converts "the
   review loop feels slow" into "iteration 4 cost 6 minutes and found nothing."
2. **`tool_class` split within tool time.** The literal request was "repo search versus builds and
   tests". Slice 2's `tool_class` column makes it a grouping rather than an analysis.
3. **Top-N time sinks** — slowest individual spans, slowest `tool_class`, and **most-repeated identical
   tool call**. That last one is the classic ptp waste pattern: the same `Grep` re-run across every
   review iteration because each iteration starts cold.
4. **phase × agent_role × span_kind** — the general-purpose breakdown everything else is a slice of.

## Design question: how much does the report need to know about Codex?

**Answer: nothing structural.** `cli` is already column 8, so Codex rows render with no report-side
change. That is what lets this slice **compose with slice 3 without depending on it**: shipped before
slice 3, the report simply shows no `cli=codex` rows and states why, reusing slice 3's degradation
labels when they exist and a plain "not configured" when they do not.

This is worth stating explicitly because the alternative — making the report wait for Codex — would
have made the epic's most valuable slice the last one gated on its least essential one.

## Design question: what stops the report from lying?

A report that silently hides a broken join is worse than no report, because it converts "I have no
data" into "I have wrong conclusions". So a **data-quality footer is mandatory, not optional**:

- unattributed span count (a large `_unattributed/` means the join is broken);
- unclosed run count (crashed or killed runs);
- whether Codex data is present, and if not, *which* degradation stage applies;
- whether critical-path reconstruction succeeded or fell back to interval union.

Every number in the body is only as trustworthy as the footer says it is.

## Options considered

### Option A — read the CSV/NDJSON directly and render a Markdown report ⭐ recommended

`/ptp:telemetry report [selector]` reads `spans.csv` (or `raw/*.ndjson`) plus `runs.ndjson`, computes
the aggregates, and prints a Markdown report; `report.md` is written into the epic's telemetry folder
only when explicitly asked.

- **Pros:** no new dependency, no new query language, works from the artifacts the earlier slices
  already guarantee. Read-only by default, which matches every other ptp analysis surface.
- **Cons:** aggregation logic is hand-written rather than delegated to a query engine; complex ad-hoc
  questions still require opening the CSV yourself — which is exactly what the CSV is for.

### Option B — load into DuckDB and answer via SQL

- **Pros:** far better analysis surface once questions get complex; the aggregations become one query
  each rather than hand-rolled passes.
- **Cons:** a further downloaded dependency on a prerequisite list the epic brainstorm already flagged
  as an adoption barrier, for a fixed set of six or seven questions that do not need a general query
  engine. **Rejected** — but the CSV means a user who *wants* SQL can trivially do it themselves, which
  is the right division.

### Option C — no report; the CSV is the deliverable

- **Pros:** zero additional work; the spreadsheet is already there.
- **Cons:** the two-headline-numbers discipline and the concurrency invariant are the whole point. Left
  to a spreadsheet, a user will compute `wall − llm − tool` — the one thing the brief explicitly warns
  against. The report exists to make the honest presentation the default. **Rejected.**

## Retention

`telemetry.retentionDays` (default 30) prunes **`raw/` only**, and only on `report` — never on a
pipeline command. `runs.ndjson`, `runs.csv`, and `spans.csv` are small and are kept indefinitely.
Putting pruning on `report` rather than on a pipeline command is deliberate: deletion should happen when
a human is looking at the data, not as a side effect of an unrelated command.

## Recommendation

**Option A.** Reuse `ptp-change-selector`'s grammar verbatim for the selector, ban the subtraction as a
stated invariant, make the data-quality footer mandatory, keep `report` read-only unless asked to write
`report.md`, and compose with Codex data without requiring it.
