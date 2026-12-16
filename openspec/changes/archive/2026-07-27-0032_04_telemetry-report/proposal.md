# Proposal — 0032_04_telemetry-report

## Why

Slices 1 and 2 collect the data but stop at a 26-column spreadsheet, and the most natural thing a user
will do with that spreadsheet — subtract LLM and tool time from wall time to get "other" — produces a
meaningless number under concurrency. This slice ships the analysis that makes the honest presentation
the default, and with it the epic's actual answer to "where is time wasted?".

## What Changes

- Add `/ptp:telemetry report [selector]`, reusing `ptp-change-selector`'s existing grammar with no new
  selector syntax.
- Report two headline numbers that are never conflated — aggregate work time and elapsed wall time —
  plus `concurrency_factor = Σwork / wall`.
- Ban `wall − llm − tool` as a stated design invariant; wall time is the union of span intervals
  together with every closed ledger run's window, and is explicitly **not** claimed to be a critical
  path, which this data cannot support.
- Add breakdowns by phase × `agent_role` × `span_kind`, and a `tool_class` split within tool time.
- Add top-N time sinks (N = 10): slowest spans, slowest `tool_class`, and the costliest repeated
  identical tool call.
- Add a per-review-iteration cost view over `ptp-review-loop`'s iterations.
- Add a mandatory data-quality footer: unattributed spans (counted from the store-wide
  `_unattributed/` store and labelled as such), unclosed runs, Codex presence and reason for absence,
  which sources produced the wall figure and how much came from run time no span covered, nested-chain
  graph repairs, and review-loop overlap or likely-multiple-invocation flags.
- Write `report.md` into the epic's telemetry folder only when a literal `write` keyword asks for it;
  otherwise the run creates and modifies nothing (it still prunes aged raw files, so it is never called
  read-only).
- Add `telemetry.retentionDays` (default 30) pruning the reported epic's `raw/` only, on `report` only —
  never the shared `_unattributed/` store.
- Surface store-wide `_unattributed` triage in the footer. No breaking changes.

## Context

After slices 1 and 2, `<telemetry.root>/<epic>/` holds `runs.ndjson` and `runs.csv` (the run ledger),
`raw/<YYYYMMDD>.ndjson`, and `spans.csv` (26 columns per span). Records that resolve to no run land in
`<telemetry.root>/_unattributed/` — a **root-level store shared across every epic**, with its own
`raw/`, `runs.ndjson`, and `spans.csv` — not inside any epic folder. Every input this slice needs
already exists; nothing new is collected here.

What does not exist is any discipline about how those numbers are combined. The epic brief itself
raised the concurrency caveat and it is adopted here as a hard invariant: parallel tool calls and
concurrent agents make the component sums **overlap**, so `wall − llm − tool` is not merely imprecise —
it can go negative, and its sign carries no information. ptp makes this concrete: a
`workflows/ptp-full-apply.js` fan-out has several agents' work in flight at once, so Σwork
legitimately exceeds wall time. Slice 2 recorded a start time and a `duration_ms` per span, which is all
wall time needs: it is measured directly from those intervals rather than inferred by subtraction. The
`trace_id` / `span_id` / `parent_span_id` columns are not part of that measurement — deliberately, since
they are the columns most likely to be missing — and feed only the secondary nested-chain diagnostic.

The highest-value question the store can answer is per-iteration review cost.
`skills/ptp-review-loop/SKILL.md` runs up to `review.maxIterations`, and each iteration starts cold —
so the same `Grep` is often re-run every time. Turning "the review loop feels slow" into "iteration 4
cost six minutes and found nothing" is the most actionable output the epic produces.

Part of splitting the agent-telemetry-tracking epic (OTel timing telemetry for Claude Code + Codex CLI
agents, per-epic storage, CSV export) into slices `0032_01_agent-telemetry-tracking`,
`0032_02_otel-sink-and-csv`, `0032_04_telemetry-report`, `0032_05_codex-telemetry-scope-spike`, and
`0032_06_codex-telemetry`. This slice depends on `0032_01_agent-telemetry-tracking` and
`0032_02_otel-sink-and-csv`, and composes with `0032_06_codex-telemetry` without requiring it.

## Goals

- `/ptp:telemetry report epic:0032` prints aggregate work time and elapsed wall time as two distinct
  figures, plus `concurrency_factor`, with no "other time" figure derived by subtraction anywhere in the
  output — and with the wall figure named for what it is rather than dressed up as a critical path.
- The report accepts every selector form `ptp-change-selector` already defines — `epic:all`,
  `epic:XXXX`, `epic:XXXX story:NN`, a bare id, and empty — and introduces no new grammar.
- Tool time is broken down by `tool_class`, so repo-search time and build/test time are directly
  readable as separate figures.
- The report lists the slowest individual spans, the slowest `tool_class`, and the costliest repeated
  identical tool call.
- The report shows each review-loop iteration's work time and wall time as two labelled figures.
- Every report ends with a data-quality footer stating the store-wide unattributed span count, the
  unclosed run count, the Codex configuration state and whether Codex ran, the wall-time sources and the
  share of the figure that came from run time no span covered, and any graph repairs, overlapping runs,
  or likely-multiple-invocation flags encountered.
- Running the report before `0032_06_codex-telemetry` has landed produces a complete report that states
  both that Codex telemetry is not configured **and** whether Codex actually ran — two independent facts
  read from two independent inputs, never collapsed into one. The same holds permanently if
  `0032_05_codex-telemetry-scope-spike` selects coarse ledger-only attribution, in which case no
  `cli=codex` span ever exists and Codex time is reported as ledger wall time.
- `report` creates and modifies no file unless a literal `write` keyword asks for `report.md`; its only
  other filesystem effect is retention's deletion, so it is never described as read-only.
- Pruning removes only files under the reported epic's `raw/` whose name parses as `YYYYMMDD.ndjson` and
  whose date is strictly earlier than the cutoff, only during `report`.

## Non-goals

- **No new collection.** Nothing here emits, receives, or records a span or a ledger row.
- **No new selector grammar.** Resolution is delegated to `ptp-change-selector` in full.
- **No query engine.** No DuckDB, no SQL, no additional dependency. Users wanting ad-hoc queries have
  the CSV.
- **No pruning of ledger or CSV data.** Pruning never deletes `runs.ndjson`, `runs.csv`, or
  `spans.csv`. It does not, however, freeze their contents: slice 2's `export` is always a global
  re-derivation from `raw/`, so the next `export` after a prune rewrites `spans.csv` without the pruned
  rows. That consequence is documented rather than papered over.
- **No pruning of the shared unattributed store.** `<telemetry.root>/_unattributed/` is store-wide, not
  per-epic; this slice's per-epic pruning never touches it.
- **No pruning on any pipeline command.** Deletion happens only when a human runs `report`.
- **No hard dependency on Codex data.** The report composes with it and never requires it.
- **No hooks-based fallback.** The epic brainstorm's OTel-free option is dropped from the epic
  entirely — it answers only half the question and is a different mechanism, not a later slice.

## Alternatives considered

**Load the store into DuckDB and answer via SQL.** *Tradeoffs:* a far better analysis surface once
questions get complex — each aggregation becomes one query instead of a hand-rolled pass — and it
scales to months of data. Against it: another downloaded dependency on a prerequisite list the epic
brainstorm already identified as an adoption barrier, in exchange for a fixed set of six or seven
questions that do not need a general query engine. Effort is comparable; blast radius is higher because
a failed dependency install breaks the command outright, whereas hand-rolled aggregation has no
install step at all. Decisively, the CSV already exists, so a user who *wants* SQL can load it
themselves — which is the right division of labour. *Rejected.*

**Ship no report at all and treat the CSV as the deliverable.** *Tradeoffs:* zero additional work,
zero new surface, and perfectly reversible since there is nothing to reverse. Against it: the
two-headline-numbers discipline is the entire point. Left to a spreadsheet, a user will compute
`wall − llm − tool`, which is exactly what the brief warns against, and will reach confident wrong
conclusions about where time went. The report exists to make the honest presentation the default rather
than the informed user's choice. *Rejected.*

**Compute "other time" by subtraction and label it approximate.** *Tradeoffs:* it is what every reader
expects to see, and a caveat is cheap. Against it: under fan-out the value can be negative, and a
negative "other time" is not an approximation of anything. A caveat cannot rescue a quantity that is
undefined. Replaced by `concurrency_factor`, which expresses the same intuition — how much overlap
there was — as a well-defined ratio. *Rejected as a design invariant, not merely as a default.*

## Design

**Selector.** `report [selector]` passes its argument through `skills/ptp-change-selector/SKILL.md`'s
resolution algorithm unchanged, then reports per resolved epic. `epic:all` is immediately available
because the selector capability already grants it to every set-capable consumer. The resolved id is
used everywhere; the raw selector string never becomes a path segment.

**The two headline numbers.** Computed independently and printed adjacently:

- *Aggregate work time* = Σ`duration_ms` over LLM spans + Σ`duration_ms` over tool spans, grouped by
  `span_kind` so nothing is double-counted across kinds.
- *Elapsed wall time* = the total covered extent of the union of two interval sets together: every
  in-scope span's `[start, start + duration_ms]`, **and** the process window of every closed ledger run
  in scope — unconditionally, not only the span-less ones. A union, never a sum, so an enclosing parent
  and its nested child are counted once, a run covered by its spans adds nothing, and a run only partly
  covered contributes exactly the uncovered remainder. Unconditional matters because nothing guarantees
  a run's spans cover it: collection can start late, stop early, or drop spans, and under a "span-less
  runs only" rule that uncovered time would vanish from the denominator and inflate
  `concurrency_factor`. The coarse-Codex case then falls out of the same rule rather than needing one.
  The footer names which sources contributed and how much came from run windows no span covered.
- *`concurrency_factor`* = Σwork / wall, presented with its plain-English reading: a factor of 2.4 means
  roughly 2.4 spans' worth of counted work overlapped on average. **Not a count of agents** — LLM and
  tool spans overlap within a single agent too, so one agent can score above one, and reporting the
  ratio as an agent count would be exactly the plausible-but-unsupported reading this change exists to
  prevent. Reported only when wall time is available and above zero; otherwise stated as undefined.

No output field is ever derived as `wall − llm − tool` — and, equally, the wall figure is **not** called
a critical path. The records carry containment, not dependency, so nothing in them distinguishes
siblings that ran in sequence by necessity from siblings that merely did not overlap; and where a root
encloses everything, every "longest chain" has the same extent, leaving the choice to a tie-break rather
than to the work. Claiming a critical path would credit the number with an analysis the data cannot
support. The parent ids still earn their place: a clearly-secondary nested-chain diagnostic
uses them, with dropped edges, duplicate `span_id`s, and broken cycles counted in the footer rather than
quietly repaired.

**Input.** The report reads `spans.csv` and `runs.ndjson`, never `raw/`. One authoritative input set is
required because pruning bounds `raw/` immediately while `spans.csv` only catches up at the next
`export`. `_unattributed/spans.csv` is read **only** to count rows for the footer — none of its records
enters any body figure, because a record that resolved to no run belongs to no epic and would otherwise
be counted into every epic's report at once.

**Breakdowns.** A phase × `agent_role` × `span_kind` table is the general-purpose view; within tool
time, a `tool_class` sub-table answers the literal request — repo search versus builds and tests —
as a grouping rather than an analysis, because slice 2 already derived the column.

**Top-N sinks.** Three lists, `N` = 10 and stated in the output: slowest individual spans; slowest
`tool_class` by total; and the *costliest repeated* identical tool call, keyed on `tool_name` plus the
preserved command prefix — repetition (count ≥ 2) is the filter and total time the ranking, with the
count shown alongside. The last is targeted at ptp's characteristic waste pattern, where each
`ptp-review-loop` iteration starts cold and re-runs the same searches.

**Per-iteration view.** No iteration number and no loop-invocation id are recorded anywhere, so
iterations are *derived*: ledger runs sharing change id, `command`, `phase`, and `agent_label` are
ordered by start time and numbered in that order; spans join via the run they are already attributed to;
overlapping windows within a group are flagged as a retry or concurrent invocation rather than presented
as successive iterations. Because nothing separates one loop's runs from a later loop's, the report
invents no boundary — when a group exceeds the currently configured `review.maxIterations` it flags in
the footer that the group *likely* spans more than one invocation and that the numbering is approximate.
Likely, not proven: the ledger records no cap in force at the time, so a cap lowered since would trip the
comparison on a single valid loop. Each iteration reports its aggregate work time and its wall time
separately, alongside the cap.

**Data-quality footer — mandatory.** The store-wide unattributed span count (labelled store-wide,
because a record that resolved to no run has no epic to belong to, so it signals that the join is broken
store-wide and that this epic's figures *may* be understated — never that they are); the unclosed run
count; the Codex configuration state and whether Codex ran, read as two independent inputs and both
reported; which sources produced the wall figure and how much of it came from run windows no span
covered; any nested-chain graph repairs; and any overlapping runs or likely-multiple-invocations flag.
Every item appears in the footer itself, so a reader who reads only the footer still sees every caveat. A
report that hides a broken join converts "no data" into "wrong conclusions", which is worse than no
report at all.

**Write posture.** `report` prints to the session, creating no file and modifying no existing file. It
writes `<telemetry.root>/<epic>/report.md` only when asked via a literal `write` keyword, which `report`
strips before the remaining argument reaches the selector — so the selector grammar stays untouched. The
one filesystem effect of a default run is retention's deletion of aged raw files. Because that deletion
is irreversible, the command is never described as "read-only" anywhere — its posture is always worded
"creates no file, modifies no existing file, deletes only aged raw files". A qualified "read-only
(except pruning)" is worse than useless: readers keep the adjective and drop the parenthesis.

**Retention.** `telemetry.retentionDays` (default 30, resolved by the same forgiving reader as the
other telemetry keys) prunes files under the reported epic's `raw/` whose date is older than the window,
during `report` only. `runs.ndjson`, `runs.csv`, and `spans.csv` are never pruned — they are small, and
`spans.csv` is the shareable artifact — though a later `export` re-derives `spans.csv` from the pruned
`raw/` and so drops the pruned rows from it. The shared `<telemetry.root>/_unattributed/` store is
outside every epic and is never pruned here. Pruning on `report` rather than on a pipeline command is
deliberate: deletion should happen while a human is looking at the data, never as a side effect of an
unrelated command.

Because the deletion is irreversible and happens by default, the candidate rule is exact rather than
"older than the window": a file qualifies only if its name parses as the receiver's `YYYYMMDD.ndjson`
form **and** that date is strictly earlier than (today − `retentionDays`), on the same calendar-date
basis the receiver names files by. Unparseable names are never deleted whatever their mtime, and the
boundary day is retained — so a retention of 30 keeps 30 days plus today, and "the active file is never
a candidate" follows rather than being asserted.

## Risks & edge cases

- **Empty store.** No telemetry for the resolved epic yields a report stating that, not an error and
  not a table of zeros that reads like a real measurement.
- **Spans but no ledger runs.** Everything lands in the store-wide `_unattributed/` store, so the epic's
  body figures are empty and the footer's store-wide count makes the broken join impossible to miss.
- **Missing or malformed parent links.** Elapsed wall time is unaffected — it never consults the parent
  graph. Only the secondary nested-chain diagnostic is reduced or omitted, with the omission stated and
  any dropped edge, duplicate `span_id`, or broken cycle counted in the footer.
- **`concurrency_factor` below 1.** Legitimate when spans were dropped or the sink was down mid-run.
  Reported as-is with the footer explaining, never clamped.
- **Wall time zero or unavailable.** The factor is a ratio, so it is stated as undefined rather than
  printed as `0`, `∞`, or a dash a reader could average into something.
- **Codex absent for several different reasons.** "No `cli=codex` rows" alone cannot distinguish them,
  and a single ordered ladder over that one signal would let an early branch swallow the cases the later
  branches exist for. So two independent inputs are read and both reported: the configuration state
  (does the installed telemetry skill carry a Codex contract, and in which form) and the ledger evidence
  (does the scope contain `cli=codex` runs). "Not configured" and "did not run" are stated as two facts
  when both hold, and any `cli=codex` runs' ledger wall time is reported regardless.
- **Overlapping runs in a review-loop group.** A sequential loop should not produce them, so they are
  numbered by start time and flagged as a retry or concurrent invocation rather than renumbered into an
  invented sequence.
- **Unclosed runs.** Slice 1 flags them; the report counts them and excludes them from duration
  aggregates rather than treating a missing `t_end` as zero.
- **Codex absent.** Not an error. The report states the reason and every other figure remains valid.
- **Multi-epic `epic:all`.** Each epic is reported separately; figures are never summed across epics,
  because a cross-epic `concurrency_factor` would be meaningless.
- **Pruning a store in use.** The sink may be writing to today's `raw/` file while pruning runs.
  Pruning only touches files older than the retention window, so the active file is never a candidate.
- **Retention misconfiguration.** A non-integer or negative `telemetry.retentionDays` falls back to 30
  via the forgiving reader, and pruning then runs on that 30-day default rather than on the unparseable
  value. The reader never throws and never STOPs a command.
- **Large stores.** A months-old epic can hold a large `spans.csv`. The report streams rather than
  loading whole, and retention keeps `raw/` bounded.
- **Report run with telemetry off.** The store may still exist from earlier runs. The report reads it
  and notes that collection is currently off, rather than refusing.

## Impact

- **`openspec/specs/telemetry/spec.md`** — delta adds the report command, the two-headline-numbers
  invariant and the subtraction ban, the breakdowns, the per-iteration view, the mandatory footer, the
  optional `report.md` write, and retention.
- **`openspec/specs/change-selector/spec.md`** — delta records `/ptp:telemetry report` as a set-capable
  consumer reusing the existing grammar with no additions.
- **`openspec/specs/config/spec.md`** — delta adds `telemetry.retentionDays` to the parameter registry.
- **`openspec/specs/plugin-docs/spec.md`** — delta: README documents the report, the two headline
  numbers, the banned subtraction, and retention.
- **Prompt-contract files carrying the behavior** (the deltas describe *what*; these are *where*):
  `skills/ptp-telemetry/SKILL.md` (report methodology, banned-subtraction invariant, wall-time sources
  and the shared calendar-date basis,
  footer contract, retention), `commands/telemetry.md` (the `report` subcommand and its `write`
  keyword), `skills/ptp-change-selector/SKILL.md` (one consumer-list line; grammar untouched),
  `skills/ptp-config/SKILL.md` and `commands/config.md` (register `telemetry.retentionDays`), and
  `README.md` + the lockstep `.claude-plugin/plugin.json` / `.claude-plugin/marketplace.json`.
- **Backwards compatibility:** preserved. The report reads existing data and changes no collection
  behavior; retention is the only deletion introduced and it is bounded to the reported epic's `raw/`
  and to `report`.
- **Docs:** README gains a report walkthrough, a worked `concurrency_factor` reading, and the retention
  note. Lockstep plugin/marketplace version bump.
- **Migration:** none. A store written by slices 1 and 2 alone reports fine.

## Success criteria

- `/ptp:telemetry report epic:0032` prints aggregate work time, elapsed wall time, and
  `concurrency_factor` as three distinct figures.
- No output field anywhere is computed as `wall − llm − tool`, and the invariant is stated in the skill.
- Every selector form `ptp-change-selector` defines is accepted, and no new grammar exists.
- Tool time is reported split by `tool_class`, with repo search and build/test separately readable.
- The report includes slowest spans, slowest `tool_class`, the costliest repeated identical tool call
  (with `N` stated), and each review-loop iteration's work time and wall time separately labelled.
- Every report ends with the data-quality footer, carrying all of its required items: the store-wide
  unattributed count, the unclosed run count, the two-input Codex line, the wall-time source, any
  nested-chain graph repairs, and any overlapping-run or likely-multiple-invocations flag — every item
  present in the footer itself, not only in the section it came from.
- Run against a store with no Codex rows, the report completes and states the reason.
- `report` creates and modifies no file unless the `write` keyword is given; when it is, it writes only
  `<telemetry.root>/<epic>/report.md`, and the keyword never reaches the selector.
- Wall time is a union of intervals, never a sum of durations; its source (span intervals or ledger run
  windows) is named in the footer; and no output calls it a critical path.
- No record from `_unattributed/spans.csv` appears in any body figure — only in the footer count.
- Pruning deletes only files whose names parse as `YYYYMMDD.ndjson` and whose date is strictly earlier
  than the cutoff; the boundary day and unparseable names survive.
- `concurrency_factor` is stated as undefined rather than printed when wall time is zero or unavailable.
- Pruning deletes only files under the reported epic's `raw/` older than `telemetry.retentionDays`, only
  during `report`, and never touches `runs.ndjson`, `runs.csv`, `spans.csv`, or anything under
  `<telemetry.root>/_unattributed/`.
- No pipeline command triggers pruning.

## Source

- Slice brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0032_04_telemetry-report\brainstorm.md`
- Epic brainstorm:
  `E:\git\AlmogMaayan\ptp\openspec\changes\0032_01_agent-telemetry-tracking\brainstorm.md`
  (design question 5 and platform-research consequence 3).
- Contracts relied on: `skills/ptp-telemetry/SKILL.md`, `skills/ptp-change-selector/SKILL.md`,
  `skills/ptp-review-loop/SKILL.md`.
