# Brainstorm — `0039_01_telemetry-analyze-engine`

**Mode:** autonomous (invoked from `/ptp:plan` inside `/ptp:plan-multiple` beat 3). No clarifying
questions were asked; every ambiguity is resolved below with the assumption stated explicitly.

**Scope of this brainstorm:** slice `0039_01` **only** — the predefined analysis engine
(`scripts/ptp-telemetry-analyze.js`) and the `skills/ptp-telemetry/SKILL.md` methodology that owns it,
shipped as ONE change per §10.7's *"changing the rule and changing the executable copy is one change,
never two"*. The `/ptp:telemetry analyze` subcommand front door, its dispatch wiring, and the README
are slice `0039_02` and are deliberately out of scope here.

> **Two details below were superseded during plan review** and are retained here only as the record of
> what the brainstorm found. `proposal.md`, `design.md`, `tasks.md`, and the spec deltas are
> authoritative on both.
> 1. **Bash grouping** (§ *Six outputs*, item 5) proposes the **leading token**. Measured on the store,
>    163 of 303 Bash rows carrying command text lead with `cd`, so the key is now §10.6's leading
>    **segment head** with navigation heads skipped (design.md §6.5).
> 2. **The `subagent_completed` twin** is described as duplicating the paired `Agent` window to within
>    4 ms. That holds for a **foreground** dispatch; rows written after this brainstorm ran show a
>    **background** `Agent` row of ~3 ms whose twin carries the subagent's whole wall time
>    (design.md §3.3, §4.3).

---

## 1. Project context explored

Read before writing a line of this document:

- `E:\git\AlmogMaayan\ptp\commands\plan.md` — the steps 2–6 executed inline here.
- `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` (2759 lines) — §2 store layout, §9.7 the two
  appends and the UTC calendar-date basis, §10.1–§10.7 the span record / 26 columns / both mapping
  tables / the single-source rule, §11 the ledger join, §12.1 the raw store's immutability,
  §16–§21 the whole report layer, and the Hard rules block.
- `E:\git\AlmogMaayan\ptp\scripts\ptp-otel-sink.js` (3049 lines) — head, `parseArgv`, `main()`'s
  subcommand switch, `export`'s stray-flag whitelist refusal, and the module exports.
- `E:\git\AlmogMaayan\ptp\.gitattributes` — `scripts/*.js text eol=lf` is already a glob pin.
- `E:\git\AlmogMaayan\ptp\skills\ptp-workflow-cache-heal\SKILL.md` — its heal glob is already
  `~/.claude/plugins/cache/ptp/*/*/scripts/*.js`, also a glob.
- `openspec/specs/telemetry/spec.md` (3514 lines, 31 requirements) — the two requirements this slice
  must modify, transcribed verbatim before editing.

### 1.1 Empirical grounding — the live store was measured, not assumed

`openspec/telemetry/_unattributed/raw/20260729.ndjson`, **1834 parsed records** (the only store
directory that exists on this machine; no epic directory has been created yet):

| Observation | Value | Why it matters here |
|---|---|---|
| `trace_id` populated | **0 / 1834** | no parent graph exists |
| `span_id` populated | **0 / 1834** | no parent graph exists |
| `parent_span_id` populated | **0 / 1834** | nesting cannot be read from links |
| distinct `session_id` | 8 | but see the containment check below |
| `tool_name=Agent` rows | **16** (8 `tool_decision` + 8 `tool_result`) | the wrapper set |
| `tool_name=Workflow` rows | **4** (2 + 2) | `workflows/ptp-full-apply.js` also spawns subagents |
| `raw_span_name=claude_code.subagent_completed` rows | **6** | **empty `tool_name`**, `span_kind=other` |
| `span_kind` distribution | `other` 896, `api_request` 454, `tool_result` 484 | |
| `tool_class=agent` rows | 54 | ⇒ includes the 34 `Skill` rows — **not** wrappers |

**The gross-wrapper measurement.** For each of the six timed foreground `Agent` `tool_result` rows,
summing the `duration_ms` of every non-wrapper row of an LLM or tool `span_kind` whose `start_ts`
falls inside the wrapper's window:

| Wrapper `duration_ms` | Contained leaf rows | Σ leaf `duration_ms` | ratio Σleaf ÷ wrapper |
|---|---|---|---|
| 830 423 | 95 | 830 350 | **1.000** |
| 55 067 | 20 | 56 008 | **1.017** |
| 125 543 | 45 | 120 460 | **0.960** |
| 31 856 | 11 | 31 777 | **0.998** |
| 81 759 | 37 | 82 762 | **1.012** |
| 223 785 | 29 | 216 757 | **0.969** |

An `Agent` row's duration is **gross** — it is the subagent's whole wall time, of which the contained
leaves account for 96–102%. Counting the wrapper alongside its leaves therefore **roughly doubles**
that subagent's measured work. That is the bug this slice exists to close.

Three further facts fell out of the same check and each changed a design decision:

1. **Every row inside a wrapper window carries the wrapper's own `session_id`** — all six windows were
   single-session. A subagent does not get its own session id in this store, so `session_id` cannot
   separate inside-subagent from main-agent work. (Kills option **A4** below.)
2. **`subagent_completed` rows have an empty `tool_name`** and duplicate the paired `Agent` row's
   window to within 4 ms. A wrapper rule keyed on `tool_name` alone would miss all six of them.
3. **`Agent` durations are bimodal.** Two `Agent` `tool_result` rows measure **3 ms** — background
   dispatches (`run_in_background`), where the tool returned immediately and the subagent's work is
   *not* inside the window at all. Foreground dispatches measure the full subagent wall. A "subagent
   time" figure that summed wrapper durations without saying which kind they are would be nonsense.
4. **Each tool call emits two rows** — a `tool_result` (`span_kind=tool_result`, timed) *and* a
   `tool_decision` (`span_kind=other`): 484 of each. §17.1's kind sets already exclude `other`, so
   reusing those sets unchanged is what stops analyze double-counting every tool call.

---

## 2. Assumptions (autonomous mode — documented, not asked)

| # | Ambiguity | Assumption taken | Why |
|---|---|---|---|
| A-1 | The brief says the new SKILL.md section goes "after §21", but §22 (the Codex layer) already exists. | Append a **new `§23`** under a new banner heading at the **end** of the file. | "After §21" and "after §22" are the same append point in practice. Renumbering §22 → §23 would rewrite every cross-reference in the skill, the spec, and `commands/telemetry.md` for zero benefit — a diff whose blast radius exceeds the change. |
| A-2 | The brief names `_unattributed/raw/<YYYYMMDD>.ndjson` as the preferred source, but the store layout (§2) also puts a `raw/` under every epic directory. | Read **every** `<dir>/raw/*.ndjson` under `<telemetry.root>/`, `_unattributed/` **included**. | Generalising is strictly more correct and costs nothing; `_unattributed/` happens to be the only directory that exists on this machine today. Analyze is deliberately a **store-wide instrument-quality** view, not an epic-scoped accounting view — which is exactly why it may read `_unattributed/` at all where `report` may not. |
| A-3 | No selector was specified for this slice. | The engine takes **no selector**. Its scope is the whole store; `--repo` and `--format` are the only flags. | Selector wiring is `0039_02`'s job (the brief is explicit). A flag surface invented here would have to be re-litigated there. Store size is already bounded by `telemetry.retentionDays` pruning. |
| A-4 | Whether analyze should also read `runs.ndjson` (the ledger). | **No.** Span/record rows only. | Every one of the six outputs is a grouping over span records. Pulling the ledger in would drag §11's join, §17.2's every-closed-run rule, and the unclosed-run accounting into a slice that needs none of them. |
| A-5 | Interval containment boundary. | **Closed** `[start, start + duration_ms]`, tested on the leaf's **`start_ts`** only. | Matches §11.2's existing rule ("the run whose window contains the span's `start_ts`") rather than inventing a second containment convention in the same store. |
| A-6 | `/ptp:plan` also requires `TLDR.md`. | Written, last, from the other artifacts. | `commands/plan.md` step 3 lists it as always required. |

---

## 3. Approaches considered

### D1 — Where the executable lives

| Option | Trade-offs |
|---|---|
| **A. New verb on `scripts/ptp-otel-sink.js`** | Reuses `parseArgv`, `resolveConfig`, `storePaths`. But the file is already **3049 lines** carrying the receiver, the lifecycle, `export`, the settings writer, and the Codex layer — every telemetry change already has to touch it. A six-table renderer lands report code in the same module as the receiver's ingest hot path. |
| **B. Separate `scripts/ptp-telemetry-analyze.js`** ← **CHOSEN** | One file, one purpose. §10.7's single-executable-copy rule binds the **§10.4 and §10.6 mapping tables** — and analyze consumes records that are *already mapped*, so it reimplements neither table and creates no second copy. Costs a small amount of duplicated config/path resolution. |
| **C. Prose methodology only — the model parses each time** | Zero new executable. But the token and wall-clock saving of the model **relaying** output instead of re-deriving parsing and aggregation *is the requirement*, and hand-derivation is not reproducible between two invocations over the same store. |

**B wins.** The decisive point is that the §10.7 rule is about the *mapping tables*, not about "all
telemetry code lives in one file" — and analyze touches neither table. Keeping it separate leaves
§10.7's single-executable-copy guarantee **untouched**, which option A would have forced a reader to
re-verify. It inherits the `.gitattributes` `scripts/*.js text eol=lf` pin and the
`ptp-workflow-cache-heal` `scripts/*.js` heal glob with **no edit to either** — both are already globs.

### D2 — Source selection

| Option | Trade-offs |
|---|---|
| **A. `spans.csv` only** | Matches `report`'s input rule. But the 26-column schema (§10.1) carries **no** command text — `bash_command` is raw-only by design (§10.5) — so output 5 would be impossible. |
| **B. Raw NDJSON preferred, `spans.csv` fallback** ← **CHOSEN** | The raw record is the §10.5 **superset**: the 26 projected fields **plus** `bash_command`, `raw_span_name`, `service_name`. Both extra keys this slice needs (`bash_command` for output 5, `raw_span_name` for the wrapper set) exist **only** there. On a CSV-only store the bash table is **omitted with a stated reason** rather than approximated. |
| **C. Raw only, hard-fail without it** | Simpler, but refuses to run on a store whose raw files were pruned — a state §21 produces by default. |

**Correcting the original request's premise:** `spans.csv` never "dropped" `bash_command`. The
26-column schema (§10.1) never carried it; §10.5 makes it raw-only deliberately, and §10.1's
"additive-only within a `schema_version`" clause is the documented route by which a future column
could carry it.

### D3 — Nesting detection

| Option | Trade-offs |
|---|---|
| **A. `parent_span_id` chains** | The right answer in principle. **0 / 1834** rows carry one today. Kept as the **preferred** method whenever a future store populates the links. |
| **B. `session_id` separation** | Killed empirically: every row inside all six wrapper windows carried the **parent's** `session_id`. |
| **C. Timestamp containment inside a wrapper window** ← **CHOSEN for today** | Works on exactly the data that exists. Its limits are real and are disclosed rather than hidden (see Risks). |

**The method actually used is named in the footer**, every time. A reader must never have to guess
which of A or C produced the inside/outside split.

### D4 — The wrapper key

| Option | Trade-offs |
|---|---|
| **A. `tool_class = agent`** | **Rejected outright.** That bucket also holds **`Skill`** (§10.6 maps `Agent`, `Workflow`, *and* `Skill` to `agent`) — 34 `Skill` rows in the live store. Excluding them would delete real leaf work while claiming to remove double-counting. |
| **B. `tool_name ∈ {Agent, Workflow}` ∪ `raw_span_name = claude_code.subagent_completed`** ← **CHOSEN** | Keys on the two fields that actually identify a wrapper. `Workflow` is in the set because `workflows/ptp-full-apply.js` spawns subagents too. `raw_span_name` is in the set because `subagent_completed` rows carry an **empty** `tool_name`. |

### D5 — The arithmetic

Stated up front so it is **not** mistaken for §17.0's banned form:

- **LLM↔tools overlap** = the covered extent of `union(llm intervals) ∩ union(tool intervals)`, by
  interval intersection. **Never** `Σllm + Σtool − union` — that is the banned subtraction wearing a
  different hat, and it goes negative for exactly the reason §17.0 gives.
- **`idle` = wall window − union-of-intervals** is **permitted and well defined**: union coverage is
  disjoint by construction, so the subtrahend is a genuine measure of covered time, not a sum of
  overlapping components. The banned form `wall − Σllm − Σtool` subtracts **overlapping component
  sums** and stays banned. The distinction is *what is being subtracted*, not that subtraction
  appears.
- **Three separately labelled figures, never conflated:** *total busy* (Σ leaf `duration_ms`),
  *union-of-intervals* (covered extent), *wall window* (max end − min start).

---

## 4. The design

### 4.1 Component

One dependency-free Node file, `scripts/ptp-telemetry-analyze.js`, invoked exactly like the sink:

```
node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root> [--format=json]
```

Only Node core modules (`fs`, `path`). Git-Bash-safe on Windows: no shell interpolation of paths, no
`find`/`awk` pipeline, all path joining through `path`. Unknown flags are **refused** with exit code
`2`, mirroring `export`'s existing whitelist guard rather than silently ignoring a typo.

### 4.2 Data flow

1. **Resolve** `telemetry.root` from layered config with the same forgiving reader semantics §1
   defines (missing / unparseable ⇒ default, never throw).
2. **Enumerate sources** — every `<telemetry.root>/<dir>/raw/*.ndjson`, `_unattributed/` included.
   If none, fall back to every `<telemetry.root>/<dir>/spans.csv` and set the degraded flag.
3. **Parse** — one JSON object per line for NDJSON, unwrap the `{ ptp_entry_kind, ptp_entry_version,
   record }` envelope; RFC-4180 with BOM for CSV. **A line that does not parse is skipped and
   counted**, never thrown on — §12.4 already acknowledges torn lines.
4. **Partition** rows into *wrapper* and *leaf* by D4's key.
5. **Build wrapper windows** per `session_id`, then take their **union** so a nested wrapper cannot
   attribute a row twice.
6. **Classify** each leaf as inside-subagent or main-agent by containment (or by parent links when
   populated); record which method was used.
7. **Aggregate** into the six outputs.
8. **Render** text (default) or JSON (`--format=json`). Both carry every footer item.

### 4.3 The six outputs

1. **Leaf-work split** — LLM (`llm_request`, `api_request`) vs tools (`tool`, `tool.execution`,
   `tool_result`), reusing §17.1's kind sets **unchanged** so analyze and `report` never disagree
   about what counts as which. Plus the three labelled figures and the intersection-derived overlap.
2. **Inside-subagent vs main-agent split**, with per-`tool_name` and per-`model` sub-rows.
3. **Token burn by model** — Σ`input_tokens`, Σ`output_tokens`, and Σ`cost_usd` where populated
   (empty on every Codex row per §10.4's advisory A-3 — stated, not silently zeroed).
4. **Tool work by `tool_name`** — count and Σ`duration_ms`.
5. **Bash-by-command**, grouped on the **leading token** of `bash_command`. Truncation at 512
   characters (§10.5) cannot affect a leading token, which is why the leading token is the key.
   **Omitted with a stated reason** when only `spans.csv` was available.
6. **The data-quality footer** — mandatory, never suppressed (see 4.4).

### 4.4 The footer — mandatory, never suppressed, in both formats

Never omitted, shortened, or suppressed — not on an empty store, not on a clean one, not when every
item is nil. Items:

- The **source** actually read (raw superset / `spans.csv` fallback) and the files read.
- Records parsed, and **lines skipped as unparseable** (printed including as `0`).
- The **nesting method actually used** — timestamp containment or parent links.
- The **wrapper set applied** and per-key counts, plus the statement that wrapper rows are excluded
  from every leaf total, plus the wrappers' own separately-reported time and the bimodality note.
- Rows excluded from sums for an empty `duration_ms`, and from intervals for an empty `start_ts` —
  counted, because **empty is never zero** anywhere in this store (§10.2).
- Whether output 5 was omitted, and why.
- The date range and session count covered.
- The statement that analyze **created no file, modified no existing file, and deleted nothing**.

### 4.5 Posture

analyze **creates no file, modifies no existing file, and deletes nothing** — strictly stronger than
`report`'s posture, and the *only* correct wording for it. It runs no git, no branch guard, no
`openspec validate`, and it **prunes nothing**: §21's "pruning happens during `report` and nowhere
else" gains no exception.

### 4.6 Skill and spec reconciliation

New **§23** (A-1) owns the whole methodology. Reconciling edits keep the report layer's statements
**literally** true and add an explicit *"analyze is a separate reader, not an exception"*
cross-reference at each point a reader could otherwise mis-generalise:

- **§17.4** ("reads only derived files, never `raw/`") — already scoped to `report`; gains the
  cross-reference so a reader does not read analyze as breaking it.
- **§17.4 / §19.1** (`_unattributed` for the footer count alone) — same; analyze's store-wide scope
  is a **different command's** input rule, not a relaxation of `report`'s.
- **§20.1 / §21** (prune-on-default) — gain the note that analyze adds **no second deletion point**.
- **Hard rules** — the report-scoped bullets are qualified as `report`'s where they would otherwise
  read as layer-wide, and analyze's own rules are added.

---

## 5. Risks and edge cases

| Risk | Handling |
|---|---|
| **A future subagent-spawning tool is not in the wrapper set** and double-counts. | The footer prints the wrapper set used **and its per-key counts**, so an unexpected zero is visible on every run. The set is defined in exactly two places — §23 and the script — and changing them is one change (§10.7's pattern). |
| **Concurrent fan-out** (`parallel.mode`) makes sibling wrapper windows overlap, so containment cannot say *which* subagent a row belongs to. | Analyze reports the inside/outside **split** and never per-subagent attribution. Stated as a limit in §23 and in the footer's method line, not discovered later. |
| **A background `Agent` dispatch** records ~3 ms and its subagent's work is *outside* the window. | Wrapper rows are excluded from leaf totals either way, so no leaf work is lost. The bimodality is stated so nobody sums wrapper durations into a "subagent time" figure. |
| **A leaf row starting inside a 3 ms background window** is mis-labelled inside-subagent. | Bounded by the window (~3 ms) and disclosed with the method. |
| **Torn last line** in an appended raw file (§12.4). | Skipped and counted in the footer. Never throws. |
| **Empty `duration_ms` / empty `start_ts`.** | Contribute nothing to sums / to intervals respectively, counted in the footer, and **never** read as zero (§10.2, §17.1). |
| **Empty store, or store with no raw and no CSV.** | Stated as such and stopped — never a table of zeros. The footer still renders. |
| **Clock skew across records.** | Not a live risk: every timestamp is derived receiver-side on one machine (§10.4's timestamp rule). Stated so the containment method is not credited with distributed-clock robustness it does not need. |
| **Large store.** | Bounded by `telemetry.retentionDays` pruning; analyze streams line-by-line and holds only aggregates plus interval lists. |

---

## 6. Success criteria

1. `node scripts/ptp-telemetry-analyze.js --repo <repo>` renders all six outputs in **one** Bash call
   over the live store, with no dependency install.
2. No wrapper row's `duration_ms` appears in any leaf total; wrapper time is reported separately.
3. The footer names the nesting method used and is present in both text and JSON output.
4. `--format=json` carries every figure **and** every footer item.
5. The skill's §16–§21 statements and Hard rules remain literally true and cross-reference §23.
6. `npx -y openspec validate 0039_01_telemetry-analyze-engine --strict` passes.

---

## 7. Source

Empirical measurements in §1.1 were taken from
`E:\git\AlmogMaayan\ptp\openspec\telemetry\_unattributed\raw\20260729.ndjson` on 2026-07-29.
Contract references are to `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md`.
