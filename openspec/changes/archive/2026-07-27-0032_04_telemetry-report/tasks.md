# Tasks — 0032_04_telemetry-report

**Goal:** Turn the telemetry store into the epic's answer — `/ptp:telemetry report`, with two headline
numbers that are never conflated, the breakdowns that make "where is time wasted" readable, and a
footer that stops the report from lying.

**Architecture:** An analysis layer over the **derived** store files — `spans.csv`,
`<telemetry.root>/_unattributed/spans.csv`, and `runs.ndjson`. It does **not** read `raw/`: pruning
bounds `raw/` immediately while `spans.csv` only catches up at the next `export`, so naming one
authoritative input set is what keeps the report from reporting a different past depending on when it
runs. No new collection, no new dependency, no new selector grammar. The optional `report.md` write and
the bounded `raw/` pruning are the only filesystem effects.

**Tech stack:** Markdown prompt contracts, the existing store files, `ptp-change-selector`'s resolution
algorithm.

## Global constraints

- **Depends on `0032_01_agent-telemetry-tracking`** (ledger, storage root, telemetry config, the
  `/ptp:telemetry` command and `ptp-telemetry` skill) **and on `0032_02_otel-sink-and-csv`** (span
  record, `spans.csv`, `raw/`, `trace_id`/`span_id`/`parent_span_id`, `tool_class`, `_unattributed`).
- **Composes with `0032_06_codex-telemetry` but must NOT require it.** `cli` is already column 8; render
  Codex rows when present and state their absence and reason when not. Never assume Codex rows will
  eventually exist: if `0032_05_codex-telemetry-scope-spike` selects coarse ledger-only attribution, no
  `cli=codex` span is ever emitted and permanent absence is the correct steady state.
- **`_unattributed/` is store-wide, not per-epic.** Slice 2 puts it at `<telemetry.root>/_unattributed/`
  with its own `raw/`, `runs.ndjson`, and `spans.csv`. Never read or write it as if it were inside an
  epic folder.
- **BANNED INVARIANT:** no output field may be computed as `wall − llm − tool`. State the ban in the
  skill; do not merely avoid it.
- **Wall time is always a union of intervals, never a sum of durations.** Summing `duration_ms` down a
  parent→child chain double-counts an enclosing parent and its child.
- **Never call the wall figure a critical path.** The rows carry containment, not dependency; the name
  would assert an analysis the data cannot support. It is *elapsed wall time*.
- Wall time unions span intervals **together with every closed ledger run's window**, so partly
  instrumented runs and coarse-Codex runs contribute their uncovered remainder — and the contributing
  sources, plus the share coming from uncovered run time, **are named in the footer**.
- **`concurrency_factor` is never described as a count of agents.** It is how much counted work
  overlapped on average; spans overlap within one agent too.
- Read only the derived files (`spans.csv`, `runs.ndjson`); never `raw/`.
  `<telemetry.root>/_unattributed/spans.csv` is read **for the footer count only** and must not reach any
  body figure.
- Selector resolution is delegated wholesale to `ptp-change-selector`. No new grammar.
- `report` creates and modifies no file unless the literal `write` keyword asks for `report.md`; that
  keyword is stripped before the selector sees the argument. Retention's deletion of aged raw files is
  the one filesystem effect of a default run. **Never describe the command as "read-only"** — not in the
  skill, the spec, or the README — because a default run deletes data irreversibly.
- Pruning: `raw/` only, on `report` only, never on a pipeline command, never `runs.ndjson` /
  `runs.csv` / `spans.csv`.
- The data-quality footer is mandatory and never suppressed.

---

## 1. Wire the selector

- [x] 1.1 In `skills/ptp-telemetry/SKILL.md`, document that `report [selector]` delegates resolution
  entirely to `skills/ptp-change-selector/SKILL.md`'s algorithm, supporting `epic:all`, `epic:XXXX`,
  `epic:XXXX story:NN`, a bare id, and an empty argument. Add no grammar of any kind.
- [x] 1.2 Restate the two inherited rules that matter here: use the **resolved id**, never the raw
  selector string, as an identifier or path segment; and under `epic:all` treat each epic as a separate
  reporting scope.
- [x] 1.3 Add `/ptp:telemetry report` to the set-capable consumer list in
  `skills/ptp-change-selector/SKILL.md` so future grammar additions reach it automatically.
- [x] 1.4 State why epics are never summed: a cross-epic `concurrency_factor` would average unrelated
  workloads into a meaningless ratio.
- [x] 1.5 Document the `write` keyword as a `report`-level token stripped **before** selector
  resolution, so the selector never receives it and the no-new-grammar rule is preserved literally.
- [x] 1.6 **Verify:** all five selector forms resolve; `report write <selector>` passes only
  `<selector>` to the resolver; the grammar section of `skills/ptp-change-selector/SKILL.md` is
  textually unchanged apart from the consumer-list line.

## 2. Implement the two headline numbers and ban the subtraction

- [x] 2.1 Compute aggregate work time as Σ`duration_ms` over LLM spans plus Σ`duration_ms` over tool
  spans, grouped by `span_kind` so no row is counted under two kinds.
- [x] 2.2 Compute elapsed wall time as the total covered extent of the union of **two interval sets
  together**: every in-scope span's `[start, start + duration_ms]`, and the process window of **every**
  closed in-scope ledger run — unconditionally, not only the span-less ones. A union, never a sum, so an
  enclosing parent and its nested child are counted once, a run covered by its spans adds nothing, and a
  run only partly covered contributes exactly its uncovered remainder. Consult no parent graph: the
  figure must be unaffected by duplicate `span_id`s, `parent_span_id` cycles, and dangling parent links.
- [x] 2.2b Record why the run-window contribution is unconditional: nothing guarantees a run's spans
  cover its window — collection can start late, stop early, or drop spans — and a "span-less runs only"
  rule would drop that uncovered time from the denominator, understating elapsed time and inflating
  `concurrency_factor`. It also makes the coarse-Codex case (Claude spans beside `cli=codex` runs that
  never emit spans) fall out of the general rule instead of needing its own.
- [x] 2.2a Record why the critical-path framing was dropped, in the skill: "longest chain" is ambiguous
  when a root encloses everything below it; containment is not dependency, so sequential-by-necessity
  and sequential-by-coincidence siblings are indistinguishable; and a union of per-trace longest chains
  is interval coverage anyway — which the union of all spans already computes directly.
- [x] 2.3 Compute `concurrency_factor` = aggregate work ÷ wall, and print its plain-language reading
  (e.g. "2.4× — roughly 2.4 spans' worth of counted work overlapping on average"). **Never phrase it as
  a count of agents**: LLM and tool spans overlap within one agent too, so a single-agent run can exceed
  one, and an agent-count reading would be a plausible wrong conclusion drawn from a correct number.
  Print it **only** when wall time is available and greater than zero; otherwise state that it is
  undefined rather than printing `0`, `∞`, or a dash.
- [x] 2.4 Add the banned-subtraction invariant to the skill **as a stated rule**, with the reason:
  parallel tool calls and concurrent agents make the component sums overlap, so the remainder can be
  negative and carries no information — a caveat cannot rescue an undefined quantity.
- [x] 2.5 Record which sources contributed to the wall figure — span intervals, ledger run windows, or
  both — **and how much of the union came from run time no span covered**, for the footer: that share is
  the direct measure of how instrumented the scope actually was. A scope with runs and no spans is the
  degenerate case of 2.2, not a separate code path. Never substitute silently.
- [x] 2.5a Fix the report's inputs: read `spans.csv` and `runs.ndjson` only, and never `raw/`. Record
  why: pruning bounds `raw/` at once while `spans.csv` catches up only at the next `export`, so a report
  that mixed them would report a different history depending on when it ran.
- [x] 2.5b Read `<telemetry.root>/_unattributed/spans.csv` **only** to count rows for the footer. No
  record from it may enter aggregate work, wall time, `concurrency_factor`, a breakdown, or a top-N
  list — it resolved to no run and therefore to no epic, so including it would both invent an
  attribution and count the same rows into every epic's report.
- [x] 2.5c Implement the nested-chain diagnostic — required, not optional, since the footer's
  graph-repair counts come from building it (clearly labelled secondary, never the denominator of
  `concurrency_factor`): longest chain of nested spans per trace, measured as that chain's interval
  union. Handle degenerate input explicitly and **count each occurrence for the
  footer** — drop an edge whose `parent_span_id` matches no in-scope `span_id`; resolve a duplicate
  `span_id` to its first occurrence by start time; break a cycle at the edge that closes it. Omit the
  diagnostic, with the omission stated, when parent links are absent.
- [x] 2.6 Print the two headline numbers **before** any breakdown, so the concurrency framing is
  established before a reader starts summing sub-tables.
- [x] 2.7 **Verify:** with synthetic overlapping spans, Σwork > wall and `concurrency_factor` > 1, and
  no reported figure is negative.
- [x] 2.8 **Verify:** `grep` every report path for a `wall`-minus-components expression — none exists.
- [x] 2.9 **Verify:** a synthetic trace whose parent span fully encloses its child yields a wall figure
  no larger than the union of the trace's actual extents — the nested child is not added to its parent.
- [x] 2.10 **Verify:** a ledger-only scope (runs, no spans) reports ledger-window wall time, absent
  LLM/tool figures, and an undefined `concurrency_factor`.
- [x] 2.10a **Verify:** a mixed scope — Claude spans plus span-less `cli=codex` runs outside those spans'
  extents — produces a wall figure covering both, and the footer names both sources.
- [x] 2.10b **Verify:** a closed run whose spans cover only part of its window contributes the uncovered
  remainder to elapsed wall time, and the footer reports the uncovered share.
- [x] 2.11 **Verify:** injecting duplicate `span_id`s, a `parent_span_id` cycle, and dangling parent
  links leaves elapsed wall time unchanged and produces footer counts from the §2.5c diagnostic only.
- [x] 2.12 **Verify:** records present only in `_unattributed/spans.csv` change the footer count and no
  body figure.

## 3. Implement the breakdowns

- [x] 3.1 Build the phase × `agent_role` × `span_kind` table.
- [x] 3.2 Build the `tool_class` sub-table within tool time, so `search` and `build_test` are separately
  readable — the literal request, answered as a grouping because slice 2 already derived the column.
- [x] 3.3 **Verify:** the tool-time section shows repo-search time and build/test time as distinct
  figures.

## 4. Implement top-N time sinks

- [x] 4.1 List the slowest individual spans.
- [x] 4.2 List the slowest `tool_class` by total time.
- [x] 4.3 List the **costliest repeated** identical tool call, keyed on `tool_name` plus the preserved
  command prefix: repetition is the **filter** (count ≥ 2), total time (**count × mean duration**) is the
  **ranking**, and the count is printed alongside the total. Name the list for cost, not for repetition
  — a count ordering and a total-time ordering are different lists, and "most-repeated" would describe
  the one it does not use.
- [x] 4.4 Fix `N` at 10 for all three lists and state it in the output, so a truncated list never reads
  as exhaustive; a list with fewer than `N` entries is simply shorter.
- [x] 4.5 Document why 4.3 exists: each `ptp-review-loop` iteration starts cold, so the same `Grep` or
  repository survey is re-run every iteration — ptp's characteristic waste pattern.
- [x] 4.6 **Verify:** a synthetic store with one expensive twice-repeated call and many cheap
  many-times-repeated calls ranks the expensive one first, and the output's heading says cost.

## 5. Implement the per-iteration review view

- [x] 5.1 Derive iterations — no iteration number is recorded anywhere, because `ptp-review-loop` keeps
  its counter in conversation state only. Group ledger runs sharing change id, `command`, `phase`, and
  `agent_label`; order the group by run start time; number the members in that order, so iteration `n`
  is the `n`th run of the group. State that this is a derivation.
- [x] 5.1a Handle the loop-boundary problem honestly: the ledger records no loop-invocation id, so
  nothing separates one loop's runs from a later loop's over the same change. Invent **no** boundary —
  no idle-gap threshold, no session guess. Instead, when a group holds more runs than the **currently
  configured** `review.maxIterations` permits, flag **in the footer** that the group *likely* spans more
  than one loop invocation and that the numbering is approximate. Word it as likelihood, never proof:
  the cap is read at report time, the ledger records no cap in force when those runs happened, and a cap
  lowered since would trip the comparison on a single valid loop.
- [x] 5.2 Assign spans to an iteration **through the ledger run they are already attributed to**, never
  by re-joining on time — slice 2 already performed that join and a second one could disagree with it.
- [x] 5.3 Flag overlapping run windows within one group in the footer, numbered by start time: a
  sequential loop should not produce overlaps, so an overlap means a retry or a concurrent invocation,
  not successive iterations.
- [x] 5.4 Report **both** aggregate work time and wall time per iteration, each labelled, alongside the
  configured `review.maxIterations` cap. Never print one unlabelled "cost" — that would reintroduce the
  exact conflation this change exists to prevent.
- [x] 5.5 **Verify:** a store with several review iterations shows a work-time and a wall-time figure per
  iteration; a store with overlapping runs in one group shows the footer flag.

## 6. Implement the mandatory data-quality footer

- [x] 6.1 Report the unattributed span count from the store-wide `<telemetry.root>/_unattributed/`,
  **labelled store-wide** (a record that resolved to no run has no epic), noting that a large count means
  the ledger join is broken store-wide so this epic's figures **may** be understated by an unknown
  amount. Do not assert that they are — nothing is known about which epic those records came from.
- [x] 6.2 Report the unclosed run count, and **exclude** unclosed runs from duration aggregates rather
  than treating a missing `t_end` as zero.
- [x] 6.3 Resolve the Codex line from **two independent inputs** and report both, rather than running
  one ordered ladder over the absence of `cli=codex` rows (an early branch would swallow the cases the
  later branches exist for, leaving "slice not landed" unreachable):
  - **Configuration state** — does the installed `skills/ptp-telemetry/SKILL.md` carry a Codex telemetry
    contract? Absent ⇒ `0032_06_codex-telemetry` has not landed. Present in coarse ledger-only form ⇒
    landed, no span collection by design. Present in span-collecting form ⇒ spans are expected.
  - **Ledger evidence** — does the scope contain `cli=codex` runs? Slice 1 brackets every `codex exec`
    shell-out, so this answers "did Codex run here?" independently of any span.
  Report the resolved combination per the matrix in the telemetry delta, stating "not configured" and
  "did not run" as two separate facts when both hold. Reuse `0032_06_codex-telemetry`'s degradation
  label verbatim when it publishes one.
- [x] 6.3a Whenever the scope has `cli=codex` ledger runs, report their ledger wall time regardless of
  which combination applies, so Codex time is never simply missing. Under coarse ledger-only attribution
  that is permanently the Codex figure.
- [x] 6.4 Report which sources produced the wall figure — span intervals, ledger run windows, or both —
  how much of it came from run time no span covered, and the §2.5c diagnostic's dropped-edge /
  duplicate-id / broken-cycle counts when any occurred.
- [x] 6.4a Put **every** footer item in the footer itself, whether or not the section it came from also
  mentions it — including §5's overlapping-runs and likely-multiple-invocations flags — so a reader who
  reads only the footer sees every caveat.
- [x] 6.5 Make the footer non-suppressible, and record the rationale: a report that silently hides a
  broken join converts "no data" into "wrong conclusions", which is worse than no report.
- [x] 6.6 **Verify:** with spans but no ledger runs, the report still renders and the footer shows the
  full store-wide unattributed count; with no Codex rows, the report completes and states the resolved
  reason — and a store with `cli=codex` ledger runs but no Codex spans reports those runs' wall time
  rather than showing Codex as simply absent.

## 7. Write posture and empty-store handling

- [x] 7.1 Make a default `report` create no file and modify no existing file, printing to the session.
  Run no git command, no branch guard, no `openspec validate`. State the one exception explicitly —
  retention's deletion of aged raw files (§8). **Never use the phrase "read-only"** for this command
  anywhere, not even qualified: a default run deletes data irreversibly, and readers keep the adjective
  while dropping the parenthesis.
- [x] 7.2 Write `<telemetry.root>/<epic>/report.md` — and nothing else — only when asked via the literal
  `write` keyword, which `report` recognises and **strips before** the remaining argument reaches the
  selector, so the selector grammar stays untouched and §1's no-new-grammar rule holds. A bare selector
  is never a write request and `write` is never a selector value.
- [x] 7.3 On an empty store, state that no telemetry exists for the resolved scope rather than emitting
  an error or a table of zeros that reads like a measurement.
- [x] 7.4 When `telemetry.mode` is `off` but a store exists from earlier runs, read it and note that
  collection is currently off rather than refusing.
- [x] 7.5 **Verify:** a default run creates and modifies no file (its only filesystem effect being §8's
  aged-raw deletion); `report write epic:XXXX` creates only `report.md` and passes `epic:XXXX` alone to
  the selector.

## 8. Implement retention

- [x] 8.1 Add the `telemetry.retentionDays` forgiving reader (default 30), falling back on **any value
  that is not a positive integer** — missing, non-integer, **zero**, or negative — and never throwing or
  STOPping. Name zero explicitly: `/ptp:config` rejects it at write time, so it can only arrive by hand
  edit, and reading it literally would mean "retain nothing".
- [x] 8.2 Prune only files under the reported epic's `<telemetry.root>/<epic>/raw/`, and only during
  `report`. State the candidate rule exactly rather than as "older than the window", because the
  deletion is irreversible and happens by default:
  - the filename must parse as the receiver's `YYYYMMDD.ndjson` form — a name that does not parse is
    **never** deleted, whatever its modification time;
  - the cutoff is the current date minus `telemetry.retentionDays`, computed on the same calendar-date
    basis the receiver uses to name files, stated once in `skills/ptp-telemetry/SKILL.md` and read from
    there by both writer and pruner so they cannot disagree about what day it is;
  - the parsed date must be **strictly earlier** than the cutoff, so the boundary day is retained and a
    retention of 30 keeps 30 days plus today.
- [x] 8.3 Never prune `runs.ndjson`, `runs.csv`, or `spans.csv`, never prune anything under the
  store-wide `<telemetry.root>/_unattributed/`, and never trigger pruning from any pipeline command.
  Record the reasons: deletion should happen while a human is looking at the data, not as an invisible
  side effect of `/ptp:apply`; and a per-epic report has no mandate to delete a store shared by every
  epic.
- [x] 8.4 Note that 8.2's rules make "the file the receiver may be appending to right now is never a
  candidate" a **consequence** rather than an assertion: today's date is never strictly earlier than the
  cutoff for any positive retention value.
- [x] 8.5 Document the consequence precisely: because slice 2's `export` is always a **global
  re-derivation from `raw/`**, the next `export` after a prune rewrites `spans.csv` without the pruned
  rows — pruning does not merely limit a rebuild's reach, it removes that history from `spans.csv` the
  next time `export` runs.
- [x] 8.6 **Verify:** aged raw files under the epic are deleted while today's raw file, `runs.ndjson`,
  `runs.csv`, `spans.csv`, and everything under `<telemetry.root>/_unattributed/` all survive; a file
  dated exactly on the boundary survives; a file whose name does not parse as `YYYYMMDD.ndjson`
  survives; and a malformed retention value prunes on the 30-day default and STOPs nothing.

## 9. Register the config parameter

- [x] 9.1 Add `telemetry.retentionDays` (integer, default `30`, jsonPath
  `["telemetry","retentionDays"]`) to the registry in `skills/ptp-config/SKILL.md`, reusing the existing
  `telemetry` parent shape validation and parent-creation clause.
- [x] 9.2 Update the parameter-count sentence, the Step-2 menu, the Step-4 integer subsection, the
  error-handling table, and the hard rules.
- [x] 9.3 Make clear at selection time that the value governs pruning of the **raw** store only — and
  that this is not the same as the CSV keeping its history: because `export` is always a global
  re-derivation from raw, the next `export` after a prune rewrites `spans.csv` without the pruned rows.
  Saying only "the CSV is never pruned" leaves the user with the opposite practical expectation.
- [x] 9.4 Update `commands/config.md`'s description, prose, and hard rules.
- [x] 9.5 **Verify:** every enumeration in `skills/ptp-config/SKILL.md` lists the same parameter set.

## 10. Documentation and version bump

- [x] 10.1 Document `/ptp:telemetry report` in the README: the selector, the `write` keyword and that it
  is stripped before selector resolution, the write posture (creates and modifies nothing by default,
  deletes only aged raw files), the optional `report.md`, and each output section.
- [x] 10.2 Explain the two headline numbers, state plainly that a subtraction-derived "other time" is
  wrong under concurrency and deliberately not produced, and include a worked reading of a
  `concurrency_factor` value.
- [x] 10.3 Document the mandatory data-quality footer and why it exists.
- [x] 10.4 Document `telemetry.retentionDays`, including that pruning is raw-only, scoped to the
  reported epic (never the shared `_unattributed/` store), report-only, and that the next `export` after
  a prune rewrites `spans.csv` without the pruned rows.
- [x] 10.5 Bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` in lockstep and add
  the README version-history entry.

## 11. Verification (maps to `proposal.md > Success criteria`)

- [x] 11.1 Run `npx -y openspec validate 0032_04_telemetry-report --strict` and confirm it passes.
- [x] 11.2 Confirm the report prints aggregate work time, elapsed wall time, and
  `concurrency_factor` as three distinct figures.
- [x] 11.3 Confirm no output field is computed by subtraction and the invariant is stated in the skill.
- [x] 11.4 Confirm all five selector forms are accepted and no new grammar exists.
- [x] 11.5 Confirm tool time is split by `tool_class` with search and build/test separately readable.
- [x] 11.6 Confirm the report includes slowest spans, slowest `tool_class`, the costliest repeated
  identical tool call with `N` stated, and each review iteration's work time and wall time separately
  labelled.
- [x] 11.7 Confirm every report ends with the data-quality footer, carrying the store-wide unattributed
  count, the unclosed run count, the two-input Codex line, the wall-time sources and uncovered-run share,
  any graph-repair counts, and any overlapping-run or likely-multiple-invocations flag — all present in
  the footer itself.
- [x] 11.8 Confirm a store with no Codex rows produces a complete report stating the reason — the
  compose-without-requiring property — and that permanent absence (the coarse-attribution outcome) is
  reported as a steady state, not as a pending gap.
- [x] 11.9 Confirm `report` creates and modifies no file unless the `write` keyword is given, writes only
  `report.md` when it is, and never passes that keyword to the selector.
- [x] 11.9a Confirm wall time is a union of intervals and never a sum of durations, that no output calls
  it a critical path, and that `concurrency_factor` is stated as undefined rather than printed when wall
  time is zero or unavailable.
- [x] 11.9b Confirm the report reads only `spans.csv` and `runs.ndjson` for its figures, never `raw/`,
  and that `_unattributed/spans.csv` reaches the footer count alone.
- [x] 11.9c Confirm the phrase "read-only" appears nowhere describing `/ptp:telemetry report`.
- [x] 11.10 Confirm pruning is raw-only, report-only, and that no pipeline command triggers it.
