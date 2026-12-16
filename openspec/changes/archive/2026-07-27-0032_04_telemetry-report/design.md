# Design — 0032_04_telemetry-report

Drill-down behind `proposal.md > Design`. This slice collects nothing; it is entirely a read-and-render
layer over what slices 1 and 2 wrote, plus whatever `0032_06_codex-telemetry` later adds.

## 1. The banned subtraction, stated precisely

The tempting formula is `other = wall − Σllm − Σtool`. It is banned, and the ban is a design invariant
rather than a style preference, because the quantities are not disjoint:

- Parallel tool calls within one agent overlap in time.
- `workflows/ptp-full-apply.js` runs several agents whose spans overlap across traces.
- An LLM span and a tool span can overlap when a tool result streams back during generation.

So Σllm + Σtool routinely exceeds wall time, and the "remainder" goes negative. A negative *other time*
is not a bad estimate of anything — it is undefined. No caveat rescues it.

The replacement expresses the same intuition, well-defined:

```
aggregate work time  = Σ duration_ms over LLM spans + Σ duration_ms over tool spans
elapsed wall time    = total covered extent of the union of all span intervals
                       together with every closed ledger run's window
concurrency_factor   = aggregate work / elapsed wall
```

`concurrency_factor = 2.4` reads as *"roughly 2.4 spans' worth of counted work overlapped on average."*
It makes the overlap the headline rather than an error term — which is what the number is *for*.

**It is not an agent count, and must never be printed as one.** The numerator sums LLM and tool spans
that overlap *within* a single agent as readily as across agents — §1's own third bullet is a tool
result streaming back during generation, and parallel tool calls from one agent are the common case. So
a single-agent run can score well above one. "2.4 agents were working" is a plausible, wrong reading of
a well-defined number, which is precisely the failure mode this whole change exists to close; getting
the denominator right and then mislabelling the ratio would waste the effort.

## 2. Elapsed wall time — and why it is not called a critical path

The wall figure is the **total covered extent of the union of every in-scope span's
`[start, start + duration_ms]` interval together with every closed in-scope ledger run's process
window**. That is the whole algorithm. It is a union, never a sum, so a parent span that encloses its
child contributes its extent once and the child adds nothing — no additional wall-clock time passed, and
none is counted.

**Why not a critical path.** The obvious design was: walk the `parent_span_id` forest, take the longest
dependent chain per trace, union those. It was dropped because it is not well defined on this data:

- *"Longest" is ambiguous when a root encloses everything below it.* Every chain through that root has
  the same interval-union extent, so the "longest" chain — and with it the headline number — depends on
  tie-breaking rather than on the work.
- *The records carry containment, not dependency.* `parent_span_id` says a span happened inside another,
  not that it had to wait for a sibling. Two sequential siblings are indistinguishable from two that
  merely happened not to overlap. A critical path is defined over dependency edges, and this store has
  none.
- *Unioning a per-trace longest chain across traces is not a global longest path anyway* — it is
  interval coverage, which is exactly what the union of all spans already gives, computed directly.
- *Malformed input.* Duplicate `span_id`s, `parent_span_id` cycles, and links to spans outside the
  window all make a forest walk undefined. An interval union is immune to every one of them: it never
  consults the graph.

So the number is named for what it is. Calling interval coverage a "critical path" would credit the
figure with a dependency analysis the data cannot support — the same category of error as the banned
subtraction, just with a more respectable name. What the parent ids *do* buy is the containment
knowledge that makes the union obviously correct rather than a coincidence, plus the secondary
diagnostic in §2a.

**Every closed run's window joins the same union.** The interval set is not just spans: it also includes
the process window of *every* closed ledger run in scope — unconditionally, not only the runs that
happen to have no spans.

Unconditional is the point. A union cannot over-count: a run whose spans cover its window adds nothing,
and a run only partly covered contributes exactly the uncovered remainder. Conditioning on "zero spans"
looked tidier but was wrong, because nothing guarantees a run's spans cover its window — collection can
start late, stop early, or drop spans mid-run, all of which this design already treats as expected. Under
the conditional rule that uncovered time silently vanished from the denominator and inflated
`concurrency_factor`, which is the same failure the banned subtraction produces, arrived at politely.

A run's window is legitimately elapsed time even where no span covers it: the process was alive for it.
And the coarse-Codex case now falls out of the general rule instead of needing one — a mixed scope of
Claude spans and span-less `cli=codex` runs is just another partly covered union, and a scope with runs
and no spans at all is its degenerate case. The footer names which sources contributed **and** how much
of the total came from run windows no span covered, so a fully instrumented scope is distinguishable
from a partly coarse or partly dropped one.

**Zero denominator.** `concurrency_factor` is a ratio, so it is printed only when wall time is available
and greater than zero. Otherwise the report says the factor is undefined. Printing `0`, `∞`, or a dash
that a reader might average into something would be the same class of error as the banned subtraction:
a number that looks like a measurement and is not.

**One authoritative input.** The report reads `spans.csv` and `runs.ndjson` — never `raw/`. That choice
is forced by retention: pruning bounds `raw/` immediately while `spans.csv` only catches up at the next
`export`, so between those two moments the two stores hold different histories. A report that read
whichever was convenient would silently report a different past depending on when it ran. Reading the
derived files also means pruning has no effect on report output until the user runs `export`, which is
the honest and predictable ordering.

`_unattributed/spans.csv` is read too, but **only** to count rows for the footer. Not one of its records
enters aggregate work, wall time, a breakdown, or a top-N list. Those records resolved to no run and so
to no epic; folding them into an epic's body would both invent an attribution and count the same rows
into every epic's report.

## 2a. The nested-chain diagnostic

The parent ids are not wasted. The report also shows the longest chain of *nested* spans per trace,
measured as that chain's interval union — useful for seeing how deeply work nests. It is presented as a
labelled secondary diagnostic and is **never** the denominator of `concurrency_factor`, so no headline
number depends on it; but it is required rather than optional, since the footer's graph-repair counts
come from building it, and a report that skipped it would silently stop reporting those repairs.

Because it does walk the graph, its degenerate cases are handled explicitly rather than left to an
implementation: an edge pointing at no in-scope `span_id` is dropped; a duplicate `span_id` resolves to
its first occurrence by start time; a cycle is broken at the edge that closes it. Each occurrence is
counted and reported in the footer — a diagnostic that quietly repaired its own input would be worth
less than no diagnostic.

Slice 2 records `trace_id` / `span_id` / `parent_span_id` only *where the emitted event supplies them*,
so parent links depend on the emitter rather than on anything this epic controls. When they are absent
this diagnostic is simply omitted, with the omission stated — and, crucially, the headline wall figure
is unaffected, because it never depended on them.

## 3. Report structure

```
# Telemetry — epic 0032

Aggregate work time      4h 12m      (Σ llm 2h 47m + Σ tool 1h 25m)
Elapsed wall time        1h 44m      (union of span intervals — not a critical path)
concurrency_factor       2.4×        ~2.4 spans' worth of work overlapping on average
                                     (not a count of agents)

## By phase × agent_role × span_kind
## Tool time by tool_class          ← repo search vs builds/tests, directly readable
## Top time sinks (N = 10)
   slowest spans / slowest tool_class / costliest repeated identical tool call
## Review-loop cost per iteration    ← work time and wall time, separately labelled
## Data quality                      ← mandatory, never omitted
```

Ordering is deliberate: the two headline numbers appear before any breakdown, so the concurrency
framing is established before a reader starts summing sub-tables and re-deriving the banned figure
themselves.

## 4. The costliest repeated identical tool call

This one list is aimed at a specific, known ptp waste pattern. `ptp-review-loop` runs up to
`review.maxIterations`, and **each iteration starts cold** — so the same `Grep`, the same `Read`, the
same repository survey is re-run every time. The key is `tool_name` plus the preserved command prefix
(slice 2 keeps both precisely so a bucket is re-derivable).

**Repetition is the filter; cost is the ranking.** Only keys occurring at least twice are eligible, and
eligible keys are ordered by *count × mean duration* — total time. The list is therefore named for
cost, not for repetition: an ordering by raw count and an ordering by total time are different lists,
and a call repeated twice for four minutes genuinely should outrank one repeated two hundred times for
two seconds. Calling that output "most-repeated" would have described the ordering it deliberately does
not use. The count is printed alongside the total so the repetition stays visible in a list ranked by
something else.

`N` defaults to 10 for this and the other two top-N lists, and the report states it, so a truncated list
never reads as an exhaustive one.

Paired with the per-iteration cost view, this is the most actionable output the epic produces: it turns
"the review loop feels slow" into "iteration 4 cost six minutes, 70% of it re-running searches
iteration 3 already ran, and it found nothing."

## 4a. Reconstructing review-loop iterations

`ptp-review-loop` keeps its iteration counter in conversation state and never persists it, so no
recorded field carries an iteration number. It is reconstructed instead: group ledger runs sharing
change id, `command`, `phase`, and `agent_label`; order that group by run start time; and number the
members in that order. Iteration `n` is the `n`th run of that group — a derivation, stated as one,
rather than a value pretended to be read.

**The boundary problem, and why it is surfaced instead of solved.** The ledger records no
loop-invocation id either, so nothing separates "one loop that ran five iterations" from "two loops that
ran two and three" over the same change. Every available fix is a guess: an idle-gap threshold picks an
arbitrary number of minutes; a session heuristic reads a boundary the store never recorded. Both would
produce confident iteration boundaries that no one can verify.

So the report does not invent one. When a group holds more runs than the currently configured
`review.maxIterations` allows, it flags in the footer that the group **likely** spans more than one loop
invocation and that its numbering is approximate.

"Likely", not "proven" — deliberately. The cap is read at report time, the ledger never recorded the cap
in force when those runs happened, and a cap lowered since would make a single valid invocation trip the
comparison. Asserting proof here would be the report doing the very thing it warns readers against:
turning a suggestive number into a confident claim. The weaker statement is the true one, and it still
fails in the direction this change prefers — a reader told the numbering is approximate is better off
than one shown a fabricated split.

Spans join an iteration through the ledger run they are **already** attributed to (slice 2 did that
join). Re-joining spans to iterations by timestamp would re-run an attribution that already exists and
could disagree with it.

Overlapping run windows inside one group are numbered by start time and flagged in the footer, because a
sequential loop should not produce overlapping runs — an overlap means a retry or a concurrent
invocation, and presenting either as "iteration 3 then iteration 4" would invent a sequence.

Each iteration reports **both** its aggregate work time and its wall time, labelled. A single unlabelled
"cost" number would let the reader do the one thing this whole change exists to prevent: treat work time
and elapsed time as the same quantity.

## 5. The mandatory footer

Seven items, always present in the footer, never suppressed — each appears here whether or not the
section it came from also mentions it, so a reader who reads only the footer still sees every caveat:

| Item | Why it matters |
|---|---|
| Unattributed span count | A large `_unattributed/` means the ledger join is broken **store-wide**, so this epic's figures *may* be understated by an unknown amount. Slice 2 puts this store at `<telemetry.root>/_unattributed/`, shared across epics — a record that resolved to no run has no epic to belong to — so the count is labelled store-wide and the footer claims possible, not certain, understatement. Asserting that *this* epic's numbers are understated would attribute records to an epic precisely when nothing is known about which epic they came from |
| Unclosed run count | Crashed or killed runs; excluded from duration aggregates rather than counted as zero |
| Codex presence, or the reason for absence | Resolved from stated inputs, not guessed from absence — see §6 |
| Wall-time sources, and how much came from uncovered run windows | Span intervals, ledger run windows, or both — plus the share of the union contributed by run time no span covered, which is the direct measure of how instrumented the scope actually was |
| Graph repairs in the §2a diagnostic | Dropped edges, duplicate `span_id`s, broken cycles — counted, never silently repaired |
| Overlapping runs within a review-loop group | Flagged when present, because it means a retry or a concurrent invocation rather than successive iterations |
| A review-loop group larger than the current cap | Flagged as *likely* spanning more than one loop invocation, with the numbering marked approximate (see §4a for why "likely" and not "proven") |

The principle: **a report that silently hides a broken join is worse than no report**, because it
converts "I have no data" into "I have wrong conclusions". Every number in the body is only as
trustworthy as the footer says it is.

## 6. Composing with Codex without depending on it

`cli` is column 8, populated by slice 2 for Claude rows and by `0032_06_codex-telemetry` for Codex rows.
The report groups by it and renders whatever is there. Consequences:

- Shipped **before** `0032_06_codex-telemetry`: the report is complete, shows no `cli=codex` rows, and
  the footer states that Codex telemetry is not configured.
- Shipped **after** it, if `0032_05_codex-telemetry-scope-spike` selected the repository-scoped
  mechanism (its shape R): Codex rows appear with **no change to this slice**, and the footer reuses
  that slice's degradation labels.
- Shipped **after** it, if the spike selected coarse ledger-only attribution (its shape C): no
  `cli=codex` span is ever emitted, so the report keeps showing no Codex rows permanently and the footer
  states that reason instead. This is a supported steady state, not a pending gap — Codex time is then
  the slice-1 ledger's wall time, which the report already reads.

**The reason for absence is resolved from two independent inputs, not guessed from one.** "No
`cli=codex` rows" is compatible with several different situations, and a single ordered ladder over that
one signal cannot separate them — an early branch swallows the cases the later branches were written
for. So the footer reads **two** inputs and reports both:

*Configuration state* — is Codex span collection configured at all? The stated input is whether the
installed `skills/ptp-telemetry/SKILL.md` carries a Codex telemetry contract, which is precisely what
`0032_06_codex-telemetry` adds. Absent ⇒ that slice has not landed. Present in its coarse ledger-only
form ⇒ it landed and deliberately configures no Codex span collection. Present in its span-collecting
form ⇒ spans are expected.

*Ledger evidence* — does the scope contain `cli=codex` runs? Slice 1 brackets every `codex exec`
shell-out with a ledger run, so this answers "did Codex run here?" independently of whether any span was
collected. That independence is the whole point: it is what lets the report distinguish "Codex ran and
told us nothing" from "Codex never ran" — a distinction no amount of staring at an empty span set can
produce.

The two inputs are orthogonal, so every combination is reachable and each is reported as its own fact
(the full matrix is in the telemetry delta). "Not configured" and "did not run" are *both* stated when
both hold, rather than one being reported and the other left unknown.

Whenever `cli=codex` ledger runs exist, their ledger wall time is reported no matter which combination
applies — so Codex time is never simply missing. Under coarse ledger-only attribution that *is* the
Codex figure, permanently, which is why that outcome needs no separate report section: §2's rule that
every closed run's window joins the wall-time union already covers it, including in a mixed scope where Claude spans
and span-less Codex runs coexist.

The report needs no advance knowledge of which shape lands, because it renders the `cli` column it finds
and explains the absence it finds. This is why the dependency is "composes with" rather than "depends
on". Making the report wait for Codex would have gated the epic's most valuable slice on its least
essential one — and, under shape C, on one that never produces spans at all.

## 7. Retention

`telemetry.retentionDays` (default 30, same forgiving reader as the other telemetry keys) deletes files
under the reported epic's `raw/` whose date precedes the window. Seven deliberate constraints:

- **`raw/` only.** `runs.ndjson`, `runs.csv`, and `spans.csv` are never pruned — they are small, and
  `spans.csv` is the shareable artifact. Only the bulky re-derivable store is bounded.
- **The reported epic's `raw/` only.** Slice 2 puts unattributed records in the store-wide
  `<telemetry.root>/_unattributed/`, which belongs to no epic. A per-epic `report` has no mandate to
  delete a shared store, so `_unattributed/raw/` is explicitly out of scope for this slice's pruning.
- **On `report` only.** Never on a pipeline command. Deletion should happen while a human is looking at
  the data, not as an invisible side effect of `/ptp:apply`.
- **The command is therefore never described as "read-only".** A default `report` creates no file and
  modifies no existing file, but it does irreversibly delete aged raw files. So the posture is always
  worded "creates no file, modifies no existing file, deletes only aged raw files", and the phrase
  "read-only" appears nowhere in the skill, the spec, or the README. A qualified "read-only (except
  pruning)" is worse than useless: readers keep the adjective and drop the parenthesis. Since the report
  reads the derived CSVs and never `raw/`, this deletion cannot change the numbers the same command just
  printed.
- **The candidate rule is exact, not "older than the window".** A file is a candidate only if its name
  parses as the receiver's `YYYYMMDD.ndjson` form *and* that date is **strictly earlier** than
  (today − `retentionDays`), on the same calendar-date basis the receiver uses to name files — stated
  once in `skills/ptp-telemetry/SKILL.md` and read from there by both writer and pruner. Files whose
  names do not parse are never deleted, whatever their mtime. The boundary day is retained, so a
  retention of 30 keeps 30 days plus today. These rules are what make "the active file is never a
  candidate" a consequence rather than an assertion — and vagueness in an irreversible default deletion
  is not a documentation gap, it is a data-loss bug waiting to be written.
- **Never today's file.** The sink may be appending to the current day's file while the report runs;
  since only files older than the window are candidates, the active file is never one.
- **Malformed value prunes on the default, not on nothing.** The forgiving reader resolves any value
  that is not a positive integer — missing, non-integer, **zero**, or negative — to 30, and pruning uses
  that window. It never throws and never STOPs. Zero is called out because `/ptp:config` rejects it at
  write time, so it can only arrive by hand-editing, and reading a zero literally would mean "retain
  nothing" — the most destructive possible interpretation of a value the editor refuses to write.

The trade-off accepted, stated precisely because slice 2's `export` is **always a global re-derivation
from `raw/`**: pruning does not merely limit how far back a rebuild can reach — the *next* `export`
rewrites `spans.csv` from the pruned `raw/` and the pruned rows disappear from it. So "`spans.csv` is
never pruned" is true of the pruning step and not of the store's eventual contents. That is stated
wherever retention is documented, because a user who prunes and then exports would otherwise silently
lose history from the one file they thought was safe.

## 8. Selector reuse

`ptp-change-selector` already defines the full grammar and grants `epic:all` to every set-capable
consumer automatically. This slice adds the report to that consumer list and delegates resolution
wholesale.

**How the optional write is requested without touching the grammar.** `report` recognises a literal
`write` keyword and **strips it before** anything reaches the selector, so the selector never sees a
token it does not define and the "no new selector grammar" rule holds exactly. `report write epic:0032`
resolves `epic:0032`; `report epic:0032` writes nothing. The alternative — a `--write` flag — would have
meant `report` parsing an argument the selector otherwise owns end to end, which is the seam this design
avoids. A bare selector is never read as a write request, and `write` is never read as a selector; both
directions matter, since a silent mis-parse here either loses the report or writes a file the user did
not ask for. Two rules inherited and worth restating in the skill: use the **resolved id**, never the raw
selector string, as a path segment; and report each epic **separately** under `epic:all` — a cross-epic
`concurrency_factor` would average unrelated workloads into a meaningless ratio.

## 9. Testing approach

1. **Empty store** → a statement, not an error and not a table of zeros.
2. **Ledger but no spans** → wall time from the union of closed run windows, LLM/tool figures absent,
   `concurrency_factor` undefined rather than zero, footer names the ledger-window source.
2a. **Malformed graph** → duplicate `span_id`s, a `parent_span_id` cycle, and dangling parent links
   leave elapsed wall time unchanged; only the §2a diagnostic reports repairs.
3. **Spans but no ledger** → everything lands in the store-wide `_unattributed/`, and the footer makes
   it unmissable while labelling the count store-wide rather than epic-scoped.
4. **Synthetic overlapping spans** → assert Σwork > wall and `concurrency_factor` > 1, and assert no
   output field is negative.
5. **Missing `parent_span_id`** → assert the interval-union fallback and its footer label.
6. **No Codex rows** → report completes, footer states the reason.
7. **Selector coverage** → each of `epic:all`, `epic:XXXX`, `epic:XXXX story:NN`, bare id, and empty
   resolves via the shared algorithm; `epic:all` reports epics separately.
8. **Write posture** → `report <selector>` alone creates and modifies nothing;
   `report write <selector>` writes only `report.md` and passes `<selector>` alone to the resolver.
9. **Retention** → files older than the window under the epic's `raw/` are deleted; today's file,
   `runs.ndjson`, `runs.csv`, `spans.csv`, and everything under `<telemetry.root>/_unattributed/` all
   survive; a malformed `telemetry.retentionDays` prunes on the 30-day default and deletes nothing
   beyond it.
10. **Grep the codebase** for `wall -` style subtraction in any report path — must find none.

## 10. Rollback

Remove the `report` subcommand and the `telemetry.retentionDays` key. The store, the collection path,
and every earlier slice are unaffected — this slice writes nothing except the optional `report.md` and
the bounded `raw/` pruning.
