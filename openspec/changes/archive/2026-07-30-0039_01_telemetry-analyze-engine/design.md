# Design — `0039_01_telemetry-analyze-engine`

`proposal.md > Design` is the summary. This is the substance: the module boundary, the record model,
each of the six renderers, the arithmetic, the failure modes, and the exact skill/spec reconciliation.

---

## 1. Why a separate executable, in one paragraph

§10.7 of `skills/ptp-telemetry/SKILL.md` binds **one** executable copy of the §10.4 OTel→column table
and the §10.6 `tool_class` table, and names `scripts/ptp-otel-sink.js` as that copy. Analyze consumes
records those tables have **already** mapped — it reads `span_kind`, `tool_name`, `tool_class`,
`model`, `duration_ms`, `bash_command`, `raw_span_name` as *given* and derives none of them — so a
second file creates no second copy and §10.7's guarantee is left untouched rather than needing to be
re-argued. The sink is 3049 lines and is the file every telemetry change already has to touch;
`ptp-telemetry-analyze.js` is a reader with one job, and keeping it separate is what lets a future
reader hold it in context whole.

The corollary is a **prohibition** the tasks must respect, and it is scoped to the **decisions** those
tables make, not to their tokenisation:

- analyze **never re-derives `tool_class`** — it never re-runs §10.6's ordered
  `git` → `build_test` → `search` → `other` bucket resolution, and never writes or overrides the
  column;
- analyze **never re-maps a span name** — §10.4's and §10.3's `span_kind` derivation is consumed as
  given.

If a record's `tool_class` is wrong, the fix is `export` (§10.6's stated re-derivation path), not a
second classifier here.

What analyze **does** implement is the one shared **primitive** §10.6 defines on the way to its
decision: splitting the retained command text on `&&`, `||`, `|`, `;` and normalising a segment head
(strip directory, strip `.exe` / `.cmd` / `.bat` / `.ps1`, lowercase). §6.5 needs it to name a command,
which is a different output from naming a bucket. This is stated as a permitted, named exception
because the earlier absolute phrasing — "never re-runs the Bash segment-head classifier" — read as
forbidding §6.5 outright, which would leave an implementer choosing between omitting required logic
and duplicating the whole classifier.

---

## 2. Module boundary and CLI

```
node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root> [--format=json]
```

| Concern | Decision |
|---|---|
| Dependencies | **None outside the Node standard library.** `fs`, `path`, and `os` — the last for `os.homedir()` alone, which the global config layer of **§2.1 of this document** needs (skill §1's layered semantics; not to be read as the skill's own §2.1, which is the store's git policy): the sink resolves the same thing as `PTP_HOME_DIR \|\| os.homedir()`, and hand-rolling it from `HOME` / `USERPROFILE` would diverge on Windows for no gain. No `package.json`, no install step. |
| Flag surface | `--repo <path>` (the internal path the skill passes) and `--format=json`. **Every other flag is refused**, exit code `2`, mirroring the stray-flag whitelist `ptp-otel-sink.js` already applies to `export` — an invented or misspelled flag must not silently run a different analysis. |
| Argument parsing | The sink's `parseArgv`, **extended** to split a `--key=value` token on its first `=`. The extension is required, not cosmetic: the sink's own copy does `key = a.slice(2)` with no `=` handling, so a verbatim copy would parse `--format=json` as a flag named `format=json` and the whitelist above would refuse the invocation every artifact here documents. Both `--format=json` and `--format json` resolve to the key `format`; the sink's grammar is a strict subset, so `--repo` is unaffected. |
| Positional args | **None accepted.** A positional argument is refused with the same code. (Selector support is `0039_02`'s.) |
| Windows Git Bash | Every path is built with `path.join`; nothing is shelled out; no glob is expanded by a shell. Directory listing is `fs.readdirSync`. |
| Line endings | Inherits `.gitattributes`' `scripts/*.js text eol=lf` and `ptp-workflow-cache-heal`'s `scripts/*.js` heal glob. **Neither file is edited** — both already match by glob. |
| Memory | Parsing is **line by line**, but the parsed records are **retained for the run**: nesting classification is inherently two-pass — every wrapper window must exist before any leaf is tested against it (§4.2) — so a single streaming pass cannot produce the split. Peak memory is therefore proportional to the record count, not constant, and this design does **not** claim size-independence. At the measured scale (a few thousand records) it is immaterial; the figure to watch is `_unattributed/raw/`, which nothing prunes (§3.1). |
| Exit codes | `0` on a rendered report (including an empty-store statement), `2` on an argument refusal, `1` on an unexpected internal error. Never a non-zero exit merely because the store is empty or degraded. |
| Output | Text by default; `--format=json` emits one JSON object. **Both carry every footer item.** |
| Module shape | The entry point runs under `if (require.main === module)`, and every pure helper is exported by name. §9's verification requires the module and calls helpers directly, which needs both: no export contract makes the checks impossible, and no guard makes requiring the file run a full analysis as a side effect. |

### 2.1 Config resolution

`telemetry.root` is resolved with §1's layered, **forgiving** semantics — project config over global
config over the default `openspec/telemetry`, and any missing file / missing key / parse error /
invalid value leaves the prior value rather than throwing. §1.1's `telemetry.root` validation applies
unchanged. Analyze reads **only** `telemetry.root`: it needs neither `telemetry.mode` (it is a reader —
§20.4's precedent is that a store recorded earlier is readable whatever the mode is now), nor
`telemetry.port`, nor `telemetry.retentionDays` (it prunes nothing).

---

## 3. The record model

A **record** is the §10.5 raw `record` object: the 26 projected fields plus `bash_command`,
`raw_span_name`, `service_name`. Analyze treats the fields it reads as already-derived values and
performs exactly three derivations of its own — the wrapper predicate, the containment classification,
and the aggregations.

### 3.1 Source selection, in order

1. **Raw superset (preferred).** Every `<telemetry.root>/<dir>/raw/*.ndjson` for every directory
   `<dir>` under `<telemetry.root>` — the per-epic stores **and** `_unattributed/`. Each line is a
   `{ ptp_entry_kind, ptp_entry_version, record }` envelope; the `record` is taken and the envelope
   discarded.
2. **`spans.csv` fallback.** Only when step 1 yields **no file at all**: every
   `<telemetry.root>/<dir>/spans.csv`, parsed RFC-4180 with a leading BOM tolerated and a stray
   duplicate header skipped (§9.7 permits both). The 26 columns are read; `bash_command` and
   `raw_span_name` do **not** exist, which is what degrades outputs 5 and the wrapper key (§3.3).

   **What this deliberately does *not* do, and why it must be disclosed.** It is all-or-nothing: one
   surviving raw file anywhere in the store suppresses the CSV path for the **whole** store. That is
   not a corner case — it is the **steady state for a pruned epic directory**. §21 prunes an **epic's**
   `raw/` on a `retentionDays` cutoff, during `report` and nowhere else, while §21.2 never prunes
   `spans.csv`, so an epic older than the retention window routinely holds recent `raw/` **and** older
   CSV-only history, and an epic whose `raw/` has aged out entirely becomes invisible to analyze while
   its `spans.csv` sits right there.

   **What pruning does *not* reach, stated rather than folded in.** §21.2 prunes **nothing** under
   `<telemetry.root>/_unattributed/` — ever — and §21 prunes only the epic a `report` was actually run
   for, so a never-reported epic is never pruned either. `_unattributed/raw/` therefore keeps its
   **whole** recorded history, and it is the only store directory that exists on the measured machine.
   The narrowing above is real wherever pruning has applied and is disclosed unconditionally, but
   "analyze's scope is the raw-retained window" is a statement about **pruned epic directories**; it
   must never be restated as though every raw file in the store, or the store's size, were bounded by
   the retention window.

   The two stores are **not** merged, and that is a decision rather than an oversight: they overlap for
   the retained window, the raw record carries no key that identifies its projected CSV row, and §17.4
   already establishes that the two hold intentionally different histories. Merging without a
   deterministic dedup rule would double-count exactly the window analyze is most likely to be run on —
   a worse failure than a narrowed scope.

   So the scope is stated honestly instead, and the footer is split into **facts** and a **conditional
   inference**, because analyze cannot observe the one thing the inference needs.

   **The facts, printed always.** The source used; the covered date range; `csvOnlyDirsExcluded`; and
   `csvDirsNotRead`. `csvDirsNotRead` is reported as exactly what it is — *these directories hold a
   `spans.csv` that was not read* — with **no** inference attached. An unread `spans.csv` is **not**
   evidence that records were omitted: §9.7 appends to `raw/` and `spans.csv` in the same step, so an
   unread CSV may be wholly duplicated by the `raw/` beside it. Only `csvOnlyDirsExcluded` is a
   *certain* exclusion, because a directory with a `spans.csv` and **no** `raw/` contributed nothing.

   **The inference, printed conditionally and at the strength the evidence supports.** There are three
   cases and the footer says which one it is in, never a stronger one:

   1. `csvOnlyDirsExcluded` is **non-empty** → a **definite** exclusion: those directories contributed
      nothing, so analyze's scope **is** narrower than all recorded history, and the footer says so
      without hedging.
   2. Otherwise, a directory that retention **can** reach — a per-epic directory, never
      `_unattributed/` — has an unread `spans.csv` → a **possible** narrowing, and the footer says
      *may*: retention prunes only the epic a `report` actually ran for, so *prunable* is not *pruned*,
      and §9.7's paired append means an unread CSV may be wholly duplicated by the `raw/` beside it.
      Analyze can observe neither, so it states the possibility and its mechanism rather than the
      conclusion.
   3. Otherwise → no directory's history is known **or able** to be excluded by retention, and the
      footer says that.

   The narrowing statement is **never** printed on the strength of `_unattributed/` alone, because
   §21.2 prunes nothing there — an unread `_unattributed/spans.csv` cannot be a retention artifact, and
   Task 1 Step 3a's fixture is exactly that case. Printing "the scope is narrowed" over a store where
   nothing was narrowed is the same error as printing a figure that was never measured, in the opposite
   direction; printing it *definitely* where only *possibly* is supported is that error one notch
   quieter.

   The proposal's "whole store" wording means *not epic-scoped*; it has never meant *not
   retention-bounded* for a pruned epic directory, and §23.2 says so in those words.

   The footer carries **two** lists, not one. `csvOnlyDirsExcluded` names directories with a
   `spans.csv` and no `raw/`, whose history is excluded **entirely**. `csvDirsNotRead` names **every**
   directory whose `spans.csv` went unread, **including** those that do have `raw/` — because a
   directory with recent raw and an older CSV is not CSV-only, so the first list would never mention
   it, yet its pre-retention records **may** be just as absent — *may*, not *are*: §9.7 appends the raw
   entry and the CSV row together, so an unread `spans.csv` may hold nothing its `raw/` lacks. That
   second case is the one most likely to make a narrowed figure look complete, which is exactly why it
   is named — and why it is named as a fact about which files were read rather than as a conclusion
   about which records were lost.
3. **Neither.** The report states that no telemetry exists and stops — never a table of zeros
   (§20.3's posture, applied to analyze). **The footer still renders.**

**Why store-wide rather than epic-scoped.** Analyze is an instrument-quality view of *how work is
distributed*, not an accounting of *whose epic spent what*. §17.4's exclusion of `_unattributed/` from
`report`'s body figures exists because folding unattributed rows into **an epic's** figures would
invent an attribution and would double-count into every epic at once. Analyze has no per-epic figure
for either failure to occur in — and on the measured machine `_unattributed/` is the **only** store
directory that exists, so an epic-scoped analyze would have nothing to read.

**Why raw rather than derived.** `bash_command` exists only in the raw record (§10.5) and
`raw_span_name` only there. §17.4's never-`raw/` rule is `report`'s, and it exists for a stated reason
— pruning bounds `raw/` immediately while `spans.csv` catches up only at the next `export`, so a
report that mixed them would describe a different past depending on when it ran. Analyze prints no
figure that a `report` also prints, so the two stores' divergence cannot make two commands disagree
about the same number. That is why analyze is **a separate reader, not an exception**, and §23 says so
in those words.

### 3.2 Parsing is total — it never throws

- A line that is empty, is not JSON, or is JSON but not an object with a `record` object is
  **skipped and counted** — but the **interior** and **trailing** cases are counted **separately**.
  §12.4 draws exactly that line (*"An incomplete or unparseable **trailing** line is **skipped**; a
  malformed **interior** line is **skipped and counted**"*), so a single combined tally would not be
  comparable with any other reader of the same store. Analyze reports **both** — `skippedInterior` and
  `tornTrailing` — which discloses more than §12.4 requires without changing what §12.4 means.
- **An envelope whose `ptp_entry_kind` is not `ptp.span_record`, or whose `ptp_entry_version` is not
  `1`, is skipped and counted separately** — never unwrapped for its `record`. Those two values are
  pinned exactly rather than described as "supported", because "supported" is a judgement each
  implementation would make differently; they are §9.6's envelope table verbatim and
  `scripts/ptp-otel-sink.js`'s `ENTRY_KIND` / `ENTRY_VERSION` constants (lines 39–40). §12.4 states the
  **kind** rule (*"an entry whose kind is unrecognized is skipped (§9.6)"*) and
  `scripts/ptp-otel-sink.js` already implements that half on the read side (line 426), so analyze
  matching it is consistency rather than new policy. The **version** half is analyze's own addition and
  is described as such: the sink declares `ENTRY_VERSION` and writes it (line 361) but never tests it
  on read, so no read-side version check exists to be credited.
  Accepting any envelope that merely *has* a `record` object would let a future entry kind sharing the
  file enter the totals silently — the one failure mode this change exists to prevent.
- A CSV row whose field count does not match the header is **skipped and counted**, under its own
  tally (`skippedCsvRows`) rather than the raw store's — the two sources are never read in one run, so
  a shared counter would be unattributable.
- A `duration_ms` that is not a finite non-negative number is treated as **absent** (§10.2: empty is
  never zero), and the row is counted in the "no duration" tally.
- A `start_ts` that does not parse as a date is treated as **absent**, and the row contributes **no
  interval** (§17.2's rule, reused).

All four tallies appear in the footer, **including as `0`** — a count that vanishes when nil is
indistinguishable from a count never taken (§19.4's principle, applied to analyze's own footer).

### 3.3 The wrapper predicate — the load-bearing invariant

```
isWrapper(r)  ≡  r.tool_name === 'Agent'
              ∨  r.tool_name === 'Workflow'
              ∨  r.raw_span_name === 'claude_code.subagent_completed'
```

- **`Agent`** — the Claude Code subagent-spawning tool. Its `duration_ms` is the subagent's **gross**
  wall time.
- **`Workflow`** — `workflows/ptp-full-apply.js` spawns subagents too, so a `Workflow` row can be a
  wrapper by exactly the same mechanism. Observed `Workflow` durations are small (4 ms, 6 ms —
  dispatch only), so including it costs almost nothing and protects against the case where it does
  wrap.
- **`raw_span_name = claude_code.subagent_completed`** — these rows carry an **empty `tool_name`** and
  `span_kind = other`. A predicate keyed on `tool_name` alone misses all of them.

  **What this disjunct is actually for.** It is **not** what keeps these rows out of the leaf totals.
  §10.5 populates `raw_span_name` *only* on rows that mapped to `span_kind = other`, and §10.3 maps
  `subagent_completed` to `other` — so `isLeaf`'s `(isLLM ∨ isTool)` clause (§3.4) already excludes
  every one of them, and would do so even if this disjunct were deleted. The disjunct is load-bearing
  for the **wrapper window union** (§4.2) and for the wrapper counts, and it must be documented that
  way: an editor who notices only the leaf-exclusion redundancy would otherwise remove it and silently
  break containment.

  **Its window is not a duplicate of the paired `Agent` row's.** Against a **foreground** dispatch the
  twin reproduces the `Agent` row's window to within **5 ms** across the six measured pairs — start
  offsets of `−1, 0, 0, +1, 0, 0` ms and end offsets of `−5, −2, −2, −2, −2, −4` ms, so the twin starts
  within a millisecond either side and always ends slightly **before** its `Agent` row. Those two
  numbers are quoted separately because §4.3's dilation rule depends on the **start** offset alone.
  Against a **background**
  dispatch the `Agent` row records only the ~3 ms dispatch while the twin carries the subagent's
  **whole** wall time — two measured pairs of `852,240 ms` and `954,530 ms` against 3 ms `Agent` rows.
  The twin is therefore the only row that bounds a background subagent at all, which is precisely why
  this disjunct is essential rather than redundant.

**Never `tool_class`.** §10.6 maps `Agent`, `Workflow`, **and `Skill`** to `tool_class = agent` (34
`Skill` rows in the measured store). Keying on the bucket would strip real `Skill` leaf work out of
every total while claiming to remove double counting.

**Under the CSV fallback**, `raw_span_name` is unavailable, so the third disjunct cannot fire. The
`tool_name` disjuncts still do, and the footer states that the wrapper key ran **degraded** — one more
reason raw is preferred.

**Two figures therefore render `unavailable`, never `0`, under the CSV fallback**: the
`subagent_completed` wrapper-key count, and the **uncovered `subagent_completed` window count** (§4.3), which is
defined entirely in terms of `subagent_completed` intervals and so cannot be computed at all. Printing
`0` for either would be a confident claim that no such rows existed, made from data that cannot
establish it — the exact error §19.4's print-every-count-including-zero rule is meant to prevent, and
the one case where that rule must yield to *absent is not zero*. The two rules do not conflict: a count
that was **taken** and came out zero prints `0`; a count that **could not be taken** prints
`unavailable` with its reason.

**The wrapper time and row count are likewise incomplete, and must be labelled so.** Every
`subagent_completed` row is invisible to the CSV, so `wrappers.totalMs` and `wrappers.rows` cover
`Agent` and `Workflow` rows **only**. They are not rendered as bare figures: both carry the
qualification *known `Agent`/`Workflow` wrapper rows/time (incomplete — the CSV cannot identify
`subagent_completed` rows)* in **both** output formats. An unqualified wrapper total here would
confidently understate the very figure §6.1 prints beside the leaf split, which is the failure this
whole change exists to prevent — the fact that a *count* was suppressed as `unavailable` does not
license the *sum* built from the same missing rows to be printed as though complete.

The footer additionally states the **direction** of the resulting error, because it is not symmetric: a
background `Agent` dispatch's short interval survives in the CSV while its long twin does not, so work
genuinely inside a background subagent is classified **main-agent**. The CSV-fallback split is
understated on the inside column, and a reader is told so rather than left to assume the split degrades
neutrally.

**The wrapper set is stated in exactly two places** — §23 of the skill and this script — and changing
one means changing the other in the same change, the pattern §10.7 establishes for the mapping tables.

### 3.4 Leaf rows

```
isLeaf(r)     ≡  ¬isWrapper(r) ∧ (isLLM(r) ∨ isTool(r))
isLLM(r)      ≡  r.span_kind ∈ { 'llm_request', 'api_request' }
isTool(r)     ≡  r.span_kind ∈ { 'tool', 'tool.execution', 'tool_result' }
```

These are **§17.1's kind sets, unchanged** — deliberately, so analyze and `report` never disagree
about what counts as LLM or tool work. That reuse also removes a double count in the other direction:
the store emits **two** rows per tool call, a timed `tool_result` and a `tool_decision` that maps to
`span_kind = other` (484 of each in the measured store), and the existing sets already exclude the
latter.

`isLLM` and `isTool` are disjoint by construction, so no row is counted under two kinds.

---

## 4. Nesting detection

### 4.1 Method selection, and the footer contract

**Method selection is per leaf, not per store.**

```
for each leaf L:
    if L has a non-empty trace_id and a non-empty parent_span_id
       that resolves to an in-scope span within L's own trace:
        classify L by parent-links
    else:
        classify L by timestamp-containment
```

**Eligibility is asymmetric, and stated so.** The leaf needs a `trace_id` and a resolvable
`parent_span_id`; it does **not** need a `span_id` of its own, because it never has to be *found* — only
to walk upward. A populated `span_id` is required only of the rows serving as **ancestors**, which are
the identity targets an edge resolves against (§17.5's `(trace_id, span_id)` rule). Demanding a
`span_id` on the leaf too would divert otherwise-resolvable leaves to containment and yield a different
split from identical data.

When **no** leaf is classified at all — an empty store, or one with no leaf rows — the reported method
is **`not-applicable`** with both counts `0`, never `timestamp-containment`: naming a method that never
ran would make the footer's method line false in precisely the degenerate case the mandatory footer
exists to keep honest.

The reported method is then `parent-links` when every classified leaf used links,
`timestamp-containment` when every leaf used containment, and **`hybrid`** otherwise — with the
per-method leaf counts printed beside it.

**Why not a single store-wide switch.** The obvious rule — *"if **any** record has a non-empty
`parent_span_id` and a non-empty `span_id`, use parent links"* — flips the entire store on one linked
record. Every leaf without a resolvable chain would then fall through to main-agent, because parent
links have no containment fallback, silently moving work out of the inside-subagent column. That
matters precisely because this change **anticipates** a partially-linked future store: a new emitter,
or a Claude Code build that starts populating links mid-file, produces exactly the mixed input the
store-wide switch handles worst. Per-leaf resolution degrades one row at a time instead of the whole
run, and the `hybrid` label plus the counts make the mixture visible rather than a silent reclassification.

**The method actually used is named in the footer on every run**, in both output formats. Preferring
parent links where they resolve is stated now rather than retrofitted later; on the measured store
**0 of 2120** records carry any of `trace_id`, `span_id`, or `parent_span_id`, so every leaf takes the
containment branch today and the reported method is `timestamp-containment`.

Under the parent-link branch, a leaf is inside a subagent when any ancestor in its `parent_span_id`
chain is a wrapper row, resolving span identity as `(trace_id, span_id)` per §17.5, dropping an edge
that matches no in-scope span **in the same trace**, and bounding the walk so a cycle terminates.
Under the containment branch, §4.2 applies.

**The walk terminates on the first wrapper, and only an unresolved walk falls back.** Stated as an
order, because the two rules above otherwise collide:

1. Walk upward. On reaching a **wrapper** ancestor, classify the leaf **inside** by parent links and
   **stop**. Whatever lies further up the chain — a dangling edge, a cycle, nothing at all — is
   irrelevant: the evidence that settles the question has already been found.
2. If the walk instead reaches a **root** — an ancestor whose own `parent_span_id` is empty — having
   passed **no** wrapper, classify the leaf **main-agent by parent links** and **stop**. This is a
   *resolved* ancestry too, and it is direct evidence in the other direction: the leaf's complete chain
   of ancestors contains no wrapper, so it is not inside one. Diverting it to containment would discard
   the better evidence for the worse and could classify it **inside** merely because a concurrent,
   unrelated wrapper in the same session happens to span its `start_ts` — the exact confusion §4.2
   already names as containment's limit under fan-out. It also counts under
   `methodCounts.parentLinks`, because parent links are what decided it.
3. Fall back to containment **only** when the walk ends **unresolved** — an edge resolving to no
   in-scope span, or a cycle. Those are the two cases where the ancestry genuinely failed to produce an
   answer.

Without this ordering, a leaf whose direct parent **is** a wrapper that itself carries a dangling
parent link could be read either way — inside by rule 1, or diverted to containment by the broken edge
above it — and the two readings give different splits, most visibly for an untimestamped leaf, which
containment can only ever classify main-agent. And without rule 2 stated separately from rule 3, a
fully resolved wrapper-free chain would be treated as a *failure* to resolve, which it is not: the same
principle that makes a resolved chain beat a timestamp when it says *inside* makes it beat a timestamp
when it says *outside*.

### 4.2 Timestamp containment

1. For each **session**, collect every wrapper row that has a usable `start_ts` **and** a usable
   `duration_ms`, as the closed interval `[start_ts, start_ts + duration_ms]`. **Both** are required,
   and a wrapper missing either contributes **no** interval — it is not folded in as a zero-length
   one. Leaf intervals do tolerate a missing duration as zero-length (§5), so the two rules genuinely
   differ and the helpers must be separate: a zero-length *wrapper* would classify a leaf starting at
   exactly that millisecond as inside-subagent on the authority of a wrapper whose extent is unknown.
   This is a live case, not a hypothetical — 10 of the store's 20 `Agent` rows are the `span_kind =
   other` dispatch rows, which carry a `start_ts` and an **empty** `duration_ms`.
2. **Union** those intervals per session. The union is what makes a nested or duplicated wrapper (an
   `Agent` row and its near-identical `subagent_completed` twin, 4 ms apart) attribute a contained row
   **once**, not twice.
3. A leaf row is **inside-subagent** when its `start_ts` falls within that union for **its own
   `session_id`**; otherwise it is **main-agent**.
4. A leaf that reaches this step — i.e. one whose parent chain did **not** resolve — and has **no
   usable `start_ts`** is classified **main-agent** and **counted in the footer** as
   unclassifiable-by-time. It is not dropped — its duration is real leaf work — and it is not guessed
   into a wrapper it may not belong to.

**Precedence between the two branches, stated so they cannot contradict each other.** A leaf whose
`parent_span_id` chain resolves is classified by **that chain, regardless of its `start_ts`** — a
resolved ancestry is direct evidence and needs no timestamp to be trusted — and such a leaf is **never**
counted as unclassifiable-by-time. The unclassifiable tally counts only leaves that needed a timestamp
and had none. Left unordered, the per-leaf preference in §4.1 and rule 4 above give opposite answers for
a linked but untimestamped leaf, changing both the split and the method counts.

**Why `start_ts` only, and closed intervals.** §11.2 already resolves a span into a window by testing
its **`start_ts`** — *"the run whose window **contains** the span's `start_ts`"* — so testing the start
alone reuses that convention instead of inventing a second one inside the same store. §11.2 does
**not** state whether its window's endpoints are inclusive, so the **closed**
`[start, start + duration_ms]` boundary is analyze's own stated convention, pinned here rather than
credited to §11.2: a rule that must be exact cannot be sourced to a section that never fixed it.

**Why per-session and not global.** Sessions are concurrent in this store (8 distinct ids in one raw
file). A global wrapper union would let one session's subagent window swallow another session's
main-agent rows.

**An empty `session_id` is not a partition — it is a missing one.** Rows sharing an *absent* key are
not known to share a session, and pooling them would rebuild the global union this rule exists to
avoid, on exactly the rows there is least reason to relate. So: a wrapper with no `session_id`
contributes to **no** union, and a leaf needing containment with no `session_id` is classified
**main-agent** and counted under its own footer field, `unclassifiableBySession` — distinct from
`unclassifiable`-by-time, because the two are different unknowns.

**A leaf missing *both* is counted in *both*, and the two tallies are therefore not disjoint.** Stated,
because leaving it open lets two implementations report different footers from identical data: a leaf
reaching containment with neither a `session_id` nor a usable `start_ts` is classified **main-agent**
and increments `unclassifiable` **and** `unclassifiableBySession`. Each tally answers its own question
— *how many leaves lacked a partition key* and *how many lacked a timestamp* — and both answers are
true of that row. The consequence is that the two **SHALL NOT be summed** into a single "unclassifiable
leaves" figure: they can overlap, so a sum would double-count. Choosing one tally instead would make
whichever field lost the coin toss under-report a condition that genuinely held. Every one of the store's 3,162
records currently carries a `session_id`, so this guard costs nothing today; it is stated because
without it an empty string is a perfectly good object key, and the failure would surface as a
confidently wrong inside/main split rather than as an error.

**Why `session_id` cannot do the job alone.** Every row inside all six measured wrapper windows carried
the wrapper's **own** `session_id` — a subagent does not get its own session id here. `session_id` is
therefore a *partition key* for containment, never the classifier.

### 4.3 The stated limits

- **Concurrent fan-out.** With `parallel.mode` on, sibling wrapper windows overlap, so containment can
  say a row was inside *a* subagent but not *which*. Analyze therefore reports the **split** and never
  per-subagent attribution. This is stated in §23 and echoed in the footer's method line.
- **Background dispatch — the largest stated error, and it is not small.** A background `Agent` row
  records only the ~3 ms dispatch, because `run_in_background` returns immediately. Its
  `subagent_completed` twin, however, carries the subagent's **whole** wall time (§3.3), so the
  session's wrapper union *does* cover that subagent's work rather than missing it. The cost is the
  other way round: a background subagent runs **concurrently with its parent** and both carry the same
  `session_id`, so every **main-agent** leaf row that starts inside that window is classified
  inside-subagent.

  **What the twin's window bounds, exactly — and what it does not.** It delimits the *set of leaves
  that can be misclassified*: containment tests a leaf's **`start_ts`** alone, so precisely those
  main-agent leaves whose **start** falls inside the twin's window move to the inside column. That is
  why the **twin's** window, and **not** the ~3 ms dispatch, is what delimits the exposure — the point
  worth stating, and it is three orders of magnitude larger. It does **not** bound the misattributed
  *duration*: a leaf starting one millisecond before the twin's window ends carries its **whole**
  `duration_ms` into the inside column however far past that window it runs, so no bound on the split's
  magnitude follows from the window's length. Calling it one would assert a bound the containment rule
  does not establish — the same over-claim this change exists to prevent.

  On the reference store the **larger** of the two uncovered `subagent_completed` windows (954,530 ms)
  contains **154 leaf rows / ~1.78 × 10⁶ ms**, and the smaller (852,240 ms) contains **132 rows /
  ~1.69 × 10⁶ ms**. The two are quoted **per window and never added**: they lie in the same session and
  overlap heavily, so a sum would double-count the rows both contain — the figure is a measurement of
  the scale involved, not a bound and not a total.
  No leaf work is lost or double-counted (wrappers
  are excluded either way, and the union attributes each contained row once), but the **split itself**
  over-attributes to inside whenever a background dispatch is in flight. §23.4 states this as a limit
  of containment, and the footer's method line carries it together with the count of **uncovered
  `subagent_completed` windows** observed.

  **The figure is defined exactly, and named for what it actually measures.** It is the count of
  **uncovered `subagent_completed` windows**: intervals not covered by the union of their own session's
  `Agent` and `Workflow` intervals, each dilated by **5 ms** at both ends. No pairing, no "twin"
  matching, and no duration ratio is involved — all three would need thresholds, and concurrent
  siblings in one session make pairing ambiguous in exactly the case that matters. Coverage is a total
  function of the rows.

  **Why 5 ms, stated as the choice it is rather than as a measurement it is not.** The dilation exists
  because a foreground twin can start marginally **before** its `Agent` row: across the six measured
  foreground pairs the twin's start offset is `−1, 0, 0, +1, 0, 0` ms (§3.3), so one pair starts 1 ms
  early and an **undilated** containment test misreports that twin as uncovered. The largest observed
  need is therefore **1 ms**, and `5` is a deliberate guard band above it — **not** a value the data
  singles out: on the reference store every dilation from 1 ms upward yields the same split, so the
  measurement bounds the choice from below and does not determine it. It is nevertheless pinned to
  exactly `5` rather than described as "small", because the count is only reproducible if two
  implementations pick the same number, and a range in a normative rule is not a rule. Only the
  **start** offset matters here: the twin always ends *before* its `Agent` row (end offsets `−5 … −2`
  ms), so no end dilation is required and the symmetric form is chosen for simplicity, not necessity.
  With that rule the eight `subagent_completed` rows in the snapshot these figures were taken from
  separate into **6 covered and 2 uncovered**, matching the dispatch modes known independently from the
  `Agent` durations.

  **It is deliberately *not* called a background-dispatch count, because it is not one — and it is not
  a bound on one in either direction.** Under concurrent fan-out — the normal case here, with
  `parallel.maxConcurrency` at 5 — a genuinely background `subagent_completed` window can fall entirely
  inside an *unrelated* sibling's long foreground `Agent` interval in the same session and would then
  be counted as covered, which makes the figure **under**-count. The converse exists too, and it is not
  hypothetical: a foreground completion whose own `Agent` row is missing or untimed contributes **no**
  wrapper interval at all (§4.2's both-fields rule), so its twin reads as uncovered and the figure
  **over**-counts — and on the reference store roughly half the `Agent` rows carry an empty
  `duration_ms`, so that input is present rather than imagined. Because the error runs both ways, the
  figure is **neither a lower nor an upper bound** on background dispatches and must never be described
  as one: a directional claim refuted by a counter-example stated two sentences earlier is exactly the
  class of confidently-wrong statement this change exists to stop. An exact background count would need
  a pairing identity the records do not carry — the same limitation §4.1 records for `parent_span_id`.
  So the figure is reported under its literal name, the footer states that it is an **imprecise signal
  that can both over- and under-count** background dispatches rather than a measurement or a bound of
  them, and no narrative built on it may say "there were N background subagents". Naming an
  approximation after the thing it approximates is precisely the error this change exists to eliminate;
  the honest move is a name — and a caveat — that survives both counter-examples.
- **Clock skew** is not a live risk **in the configuration ptp creates** — stated as a scoped
  assumption, not as a proof, because neither cited section proves it. §10.4's timestamp rule maps the
  **source's** timestamps onto the columns, so it establishes no clock domain at all and must not be
  cited for one. §9.1 gets closer — the receiver binds **`127.0.0.1` only, never `0.0.0.0`** — but
  loopback binding constrains who can *reach* the receiver, and a tunnel or local relay could still
  forward a remote emitter's records. So the honest statement is: every emitter ptp itself starts runs
  on the machine that runs the receiver, so one clock produces every timestamp compared in practice;
  a relayed remote emitter is outside what ptp configures and analyze does **not** defend against it,
  and containment would degrade silently if one appeared. Stated this way so the method is credited
  with neither distributed-clock robustness it lacks nor a guarantee its sources do not give.

---

## 5. The arithmetic — three figures, one intersection, one permitted subtraction

| Figure | Definition | Note |
|---|---|---|
| **total busy** | Σ `duration_ms` over leaf rows | A *sum*. Overlaps are counted more than once — that is what makes it "busy", not "elapsed". |
| **union-of-intervals** | covered extent of the union of every leaf interval `[start, start+duration]` | Disjoint by construction. |
| **wall window** | `max(end) − min(start)` over leaf intervals | The observation window, gaps included. |

Three figures, **three separate labels**, never conflated — the same discipline §17 imposes on
`report`'s two headline numbers, extended by one.

**When no leaf interval exists, every interval-derived figure is *absent*, never `0`.** A store can
hold leaf rows with a real `duration_ms` and no usable `start_ts` — `total busy` is then a genuine
measurement while `union-of-intervals`, `wall window`, `overlap`, and `idle` have no defined value at
all. `max(end) − min(start)` over an empty set is not zero, it is undefined, and rendering it as `0`
would turn a known unknown into a measurement — §17.1's own rule (*"aggregate work time is reported as
**absent**, not as `0`"*) applied to the four figures that depend on intervals. `idle` is additionally
absent whenever either of its operands is. Each of the four renders as `absent` with the reason, and
the footer already carries the count of rows excluded from intervals for a missing `start_ts`, so a
reader can see how much of the store fell out.

**Total busy is therefore not always decomposable into the interval figures**, and the renderer never
implies it is: a store where some leaves are timed but untimestamped has a real `total busy` and a
`union-of-intervals` that covers only the timestamped subset. The union is labelled as covering the
timestamped rows, not as covering the work.

**LLM↔tools overlap.**

```
overlap = covered extent of ( union(LLM intervals) ∩ union(tool intervals) )
```

Computed by **interval intersection**. It is **never** `Σllm + Σtool − union`.

**Why that alternative is rejected, stated correctly.** `Σllm + Σtool − union` is *not* §17.0's banned
`wall − Σllm − Σtool` under another name, and it does **not** go negative — union coverage can never
exceed the summed durations it is built from, so the expression is `≥ 0` by construction. Claiming
either would be a confidently wrong statement in the very document whose purpose is to prevent them.

It is rejected for a different and sufficient reason: it measures **all** overlap, not LLM↔tool
overlap. Two LLM spans overlapping each other, or two parallel tool calls overlapping each other,
inflate it just as much as an LLM span overlapping a tool span — and §17.0's own list of causes
(parallel tool calls within one agent, several agents' spans overlapping across traces) says
within-kind overlap is the common case, not the exotic one. The figure would therefore be reported as
*LLM-versus-tools overlap* while largely measuring something else. `union(LLM) ∩ union(tool)` measures
exactly the named quantity, because each union has already absorbed its own within-kind overlap.

**`idle`.**

```
idle = wall window − union-of-intervals
```

**Permitted and well defined**, and §23 says why rather than leaving a reader to wonder whether the ban
was forgotten: the subtrahend is a **union coverage**, which is disjoint by construction, so `idle` is
a genuine measure of uncovered time within a known window and cannot go negative. What §17.0 bans is
subtracting **overlapping component sums** from wall time. The distinction is *what is subtracted*, not
that a subtraction appears — and `wall − Σllm − Σtool` appears **nowhere** in analyze.

**Interval algebra.** One helper does all of it: sort intervals by start, merge overlapping and
touching ones, and sum extents. Intersection of two unions is the standard two-pointer sweep over two
already-merged lists. Zero-length intervals (a row with a start but no duration) merge harmlessly and
add nothing — never an error, never a guess at an unknown extent (§17.2's rule, reused).

---

## 6. The six outputs

### 6.1 Leaf-work split

LLM vs tool: row count and Σ`duration_ms` for each, plus the three labelled figures of §5, plus the
intersection-derived overlap and `idle`. Wrapper time is printed **beside** it as its own line, clearly
labelled *excluded from every figure above*, with the wrapper row count.

### 6.2 Inside-subagent vs main-agent

Two columns — inside-subagent, main-agent — over: total leaf time, LLM time, tool time. Then two
sub-tables under the same split: **per `tool_name`** and **per `model`**.

**Each sub-table covers *every* leaf row in its column, not only the rows that carry its key.** An LLM
row has an empty `tool_name` and a tool row has an empty `model`; both are bucketed under an explicit
`(none)` label and **never** merged into another bucket. That is exactly what makes the invariant below
hold, and it is stated because the natural misreading — restricting `byTool` to tool rows and `byModel`
to LLM rows — makes the invariant arithmetically impossible and would send an implementer to weaken the
check instead of fixing the row set.

**The invariant:** each sub-table sums exactly to its column's `totalMs`, so a reader never sees a
breakdown that quietly totals less than the headline it decomposes (§18.2's principle). Concretely, on
the Task 1 fixture the inside column is `800` with `llmMs = 400` and `toolMs = 400`, and **both**
sub-tables total `800` — `byTool` as `Bash 400` + `(none) 400`, `byModel` as `claude-opus-5 400` +
`(none) 400`.

### 6.3 Token burn by model

Per `model`: row count, Σ`input_tokens`, Σ`output_tokens`, and Σ`cost_usd` **where populated**. §10.2
populates the token and cost fields on LLM rows only and leaves them **empty, not zero**, elsewhere;
§10.4's advisory A-3 records that Codex LLM rows carry **no** cost at all. So the cost column reports
**absent** for a model whose rows carry none — never `0`, which a reader would read as free.

### 6.4 Tool work by `tool_name`

Per `tool_name` over leaf tool rows: count, Σ`duration_ms`, and mean. Wrapper rows are absent by
construction (they are not leaves), which is why `Agent` and `Workflow` do not appear here and
`Skill` does.

**The mean's denominator is `timedRows`, not `rows`** — the count of rows in the bucket that carry a
usable `duration_ms`. Dividing the sum by every row would spread it across rows that contributed
nothing, which is *"empty is zero"* (§10.2) arriving through the back door in the one figure where it
is hardest to spot. Both counts are printed, and the mean renders **absent** when `timedRows` is `0`.
The same rule governs §6.5's mean.

### 6.5 Bash-by-command

Leaf rows with `tool_name = 'Bash'`, grouped on the **leading segment head** of `bash_command.text`,
derived with §10.6's rule and not with a plain whitespace split:

1. split the retained text on `&&`, `||`, `|`, and `;` — §10.6's segment separators;
2. take the **first token of each segment**, strip any directory prefix and a trailing
   `.exe` / `.cmd` / `.bat` / `.ps1`, and lowercase — §10.6's head normalisation, unchanged;
3. the group key is the **first head that is not a navigation no-op** (`cd`, `pushd`, `popd`); if every
   head is one, the key is the first head.

Per group: count, Σ`duration_ms`, mean.

**Why not simply token 0 of the whole string.** §10.6 splits on the segment separators *before* taking
a head for exactly this reason — it is what "makes `cd repo && npm test` a `build_test` row rather than
a `cd` row", in §10.6's own words. Measured on the reference store, **163 of the 303** Bash leaf rows
carrying command text begin with `cd` (**53.8% of those rows**, and — because the long-running commands
are the compound ones — **93.6% of their total duration**, 1,006,926 ms of 1,076,119 ms), and **263 of
303** hold more than one distinct segment head. A token-0 key would therefore file almost all Bash
*time* under a single `cd` bucket that describes none of it, while the corrected key yields `grep` 55,
`git` 47, `ls` 36, `sed` 29, `npx` 22, `node` 21, `echo` 20, `cat` 19, `gh` 15 over 28 groups. Both
figures are quoted because they say different things and only the duration one bounds the damage to the
table's purpose. Taking token 0 would *reuse §10.6's normalisation of a head while
choosing a different head*, which is the one way to get a table that looks consistent with `tool_class`
and is not.

**This is still not a re-derivation of `tool_class` (§1).** §10.6 examines **every** segment head and
resolves a row to one of seven ordered *buckets*; analyze takes one head and reports it verbatim as a
*command name*. The shared part is only the tokenisation and normalisation, which is what makes the two
tables agree on what a command's name is. The navigation no-op set is stated in exactly the same two
places as the wrapper set — §23.6 and the script — and changing one is changing the other.

- **Truncation is bounded, and no longer *quite* a non-issue.** §10.5 truncates the retained text at
  512 characters. Nothing constrains a command's first token to fit inside that limit, so **no rule
  here assumes the first segment head survives** — an earlier draft claimed it always does and that a
  single-segment row is therefore unaffected, which the discard rule below contradicts outright (see
  the single-segment case there).
  Two things can go wrong past the cut, and the second is the dangerous one:

  1. the row's only non-navigation head sat beyond 512 characters, so the key falls back to a
     surviving navigation head; or
  2. **the cut lands *inside* a token.** A command ending `… && git status` truncated mid-word yields a
     final segment whose head is a **fragment** — `gi` — which the tokeniser would otherwise report as
     a command named `gi`. That is a *fabricated command name*, and it is worse than either the `cd`
     bucket or an honest `(no command text)`: it is a plausible-looking value with nothing behind it.

  **So a row whose `bash_command.truncated` is `true` discards its final segment**, which is the only
  one that can be partial, and derives its key from the complete segments that precede it. If no
  complete non-navigation head remains, the row buckets under an explicit **`(truncated command)`**
  label rather than under a fragment or a guess. **The single-segment case follows from that rule and
  is not an exception to it:** a truncated row with one segment has that segment as its *final* one, so
  it is discarded, nothing precedes it, and the row buckets `(truncated command)`. That is the intended
  outcome — the alternative is keying on a token the cut may have severed — and it is why the "first
  head always survives" shortcut had to go rather than be reconciled. Analyze classifies **only** the retained text — never
  a reconstruction — for the same reason §10.5 gives: two readers with different limits would bucket
  the same command differently. The footer carries the **count of truncated rows** alongside the
  navigation-keyed and `(no command text)` counts, so none of the three degradations can grow
  unnoticed. On the reference store 35 of 303 command-bearing rows are truncated and **none** resolves
  to a navigation-only head.
- **An empty `bash_command`** (the row predates the field, or `OTEL_LOG_TOOL_DETAILS` was unset — §10.4
  gates the whole attribute) groups under an explicit `(no command text)` label and the footer states
  the gate. It is never dropped and never guessed.
- **Under the `spans.csv` fallback the whole table is OMITTED**, with the reason printed in its place:
  *the 26-column schema never carried the command text; it is raw-only by design (§10.5)*. Correcting
  the premise matters — `spans.csv` did not lose the field, it never had it — because a reader who
  believes it was lost will go looking for a regression.

### 6.6 The data-quality footer

**Mandatory, never suppressed** — not on an empty store, not on a clean one, not when every item is
nil. Present in **both** output formats. Items:

| Item | Why it is not optional |
|---|---|
| Source used (raw superset / `spans.csv` fallback) and the files read | Two different inputs give two different bash tables; a reader must know which ran. |
| Under the raw source: **both** lists of §3.1 — directories holding a `spans.csv` and **no** `raw/` (history excluded entirely), and **every** directory whose `spans.csv` went unread including those with `raw/` (reported as a fact, with **no** inference that records were omitted) — plus, **only when `csvOnlyDirsExcluded` is non-empty or a prunable epic directory appears in `csvDirsNotRead`**, the statement that the scope is the raw-retained window rather than all recorded history; and otherwise the statement that no directory's history is known to be excluded | Retention prunes a reported **epic's** `raw/` and never `spans.csv`, so this is the steady state of an aged epic directory, not a corner case — while `_unattributed/` is never pruned at all (§3.1), so an unread CSV there cannot be a retention artifact. That is why the narrowing statement is conditional: a caveat asserted where nothing was narrowed is an unsupported claim in the opposite direction, and §9.7's paired append means an unread CSV alone proves nothing was omitted. Silently analysing a subset while the proposal says "whole store" is the exact failure this footer exists to prevent, and the both-sources directory is the case a CSV-only list would miss. |
| Records parsed; lines skipped as unparseable | A silently skipped torn line is invisible loss. |
| **The nesting method actually used** — `parent-links`, `timestamp-containment`, or `hybrid`, with the leaf count classified by each | The whole inside/outside split means something different under each method, and a `hybrid` run is describing two populations at once (§4.1). |
| Which interval-derived figures rendered **absent** for want of a usable interval, and why (§5) | An absent union or wall window is a very different claim from a zero one, and `idle` inherits the absence. |
| The **wrapper set applied**, its per-key counts, the total wrapper time, and the statement that wrapper rows are excluded from every leaf total | An unexpected `0` for a key is how a future wrapper-shaped tool outside the set gets noticed. |
| The wrapper bimodality note — an **`Agent`** row is bimodal (foreground ≈ gross subagent wall; background ≈ the ~3 ms dispatch only), while a `subagent_completed` twin carries the subagent's whole wall time in **both** modes | Stops anyone summing wrapper durations into a "subagent time" figure, and stops the twin being read as a duplicate of its `Agent` row. |
| The count of **uncovered `subagent_completed` windows** in scope — derived by §4.3's exact coverage rule and **never** by pairing a wrapper with a twin or by a duration ratio — together with the statement that it can both over- and under-count background dispatches and is therefore no bound on them, and the note that main-agent work concurrent with one is classified inside-subagent | This is the split's largest known error (§4.3); an unstated count leaves a reader unable to tell a clean split from a heavily background-dispatched one, while a count *named* or *derived* as a "background window" tally would assert the very quantity §4.3 shows it is not. |
| Rows excluded from sums for an empty `duration_ms`; rows excluded from intervals for an empty `start_ts`; leaves unclassifiable by time; leaves unclassifiable for want of a `session_id` (counted **separately** — a missing partition key and a missing timestamp are different unknowns, §4.2) | **Empty is never zero** (§10.2) — each exclusion is a known unknown. |
| Whether output 5 was omitted, and why | Otherwise its absence reads as "no Bash work happened". |
| Under the CSV fallback: the `subagent_completed` key count and the uncovered-`subagent_completed`-window count as **`unavailable`** (never `0`), and the note that the inside-subagent column is **understated** (§3.3) | A `0` here is a claim the data cannot support, and a reader told only "degraded" would assume the error is neutral when it has a known direction. |
| The malformed-CSV-row count (`skippedCsvRows`), under the CSV fallback | A silently dropped CSV row is invisible loss, exactly as a torn raw line is. |
| The count of Bash rows keyed on a **navigation** head (`cd` / `pushd` / `popd`), the count keyed `(truncated command)`, the count keyed `(no command text)`, and the total truncated-row count | These are the four ways output 5's key degrades; a rising count is the signal that the grouping has stopped describing the work (§6.5), and the truncated total is what makes the fragment-suppression rule auditable. |
| Date range and session count covered | Scope of the claim. |
| *"analyze created no file, modified no existing file, and deleted nothing"* | The posture, restated where the user is looking. |
| *"analyze is a separate reader from `report`; it does not change any figure `report` prints"* | Prevents a reader reconciling two commands' numbers that were never meant to match. |

---

## 7. Posture

analyze **creates no file, modifies no existing file, and deletes nothing.** Three clauses, always
together. It runs no git command, no `ptp-branch-guard`, and no `openspec validate` — the same
exemption §8 gives `status` and §20.1 gives `report`. It **prunes nothing**: §21's "during `report` and
nowhere else" gains **no** exception, and analyze adds **no second deletion point** anywhere in the
skill.

Unlike `report`, analyze genuinely **is** read-only, and §23 may say so — the reason `report` may never
use that word (§20.1) is that a default `report` deletes data, which analyze never does. §23 states the
contrast explicitly so the two postures are not homogenised by a later editor in either direction.

---

## 8. Skill reconciliation — exactly what changes in `skills/ptp-telemetry/SKILL.md`

### 8.1 The new section

A new banner heading and **§23** appended at the **end** of the file, after §22's Codex layer:

```
# The analyze layer (`0039_01_telemetry-analyze-engine`)

## 23. `analyze` — the predefined analysis engine
### 23.1 What ships, and why it is a second script
### 23.2 Source selection, and the CSV degradation
### 23.3 The wrapper set, and the exclusion invariant
### 23.4 Nesting detection, and naming the method
### 23.5 The arithmetic — permitted forms and the ban that still holds
### 23.6 The six outputs
### 23.7 The data-quality footer
### 23.8 Posture — creates nothing, modifies nothing, deletes nothing
### 23.9 Relationship to `report` — a separate reader, not an exception
```

**Why §23 and not an insertion after §21.** The brief places the methodology "after §21"; §22 already
occupies that slot with the Codex layer. Appending after §22 is the same append point in practice and
avoids renumbering §22 — a renumber would rewrite every `§22.x` cross-reference in the skill, in
`openspec/specs/telemetry/spec.md`, and in `commands/telemetry.md`, for no reader benefit.

### 8.2 The reconciling edits

Each is a **cross-reference addition**, not a rewrite. Every existing sentence must remain literally
true, word for word, after the edit.

| Location | Edit | Why it is needed |
|---|---|---|
| **§16** preamble | One sentence: `report` and `analyze` are separate readers with separate inputs and separate postures; nothing in §16–§21 governs `analyze`, and §23 governs it wholly. | §16–§21 currently read as *the* read layer. |
| **§17.4** | Keep *"The report reads `spans.csv` and `runs.ndjson`, and never `raw/`"* verbatim; append the cross-reference that `analyze` (§23) reads `raw/` **as a different command with its own input rule** — a separate reader, **not an exception** to this one, and that the stated reason for this rule (prune-vs-`export` divergence) is unaffected because `analyze` prints no figure `report` also prints. | This is the single sentence a reader would otherwise cite to call analyze a violation. |
| **§17.4** (`_unattributed` clause) / **§19.1** | Same treatment: `report`'s epic-scoped body figures still exclude `_unattributed/`; `analyze` has **no per-epic figure**, so the failure that rule prevents cannot occur there. | Stops "analyze reads `_unattributed/`" reading as a relaxation. |
| **§20.1** | Append: `analyze` **deletes nothing**, so `report`'s posture wording is unchanged and is **not** weakened by the new command; the phrase "read-only" remains forbidden **for `report`** and the reason (a default `report` deletes) is restated. | Prevents a later editor homogenising the two postures. |
| **§21** (opening, and §21.2's last bullet) | Append: pruning still happens **during `report` and nowhere else**; `analyze` reads `raw/` and prunes **no** file, adding **no second deletion point**. | `analyze` is the first reader of `raw/` outside `export`; a reader will ask. |
| **Hard rules** | (a) Qualify the report-scoped bullets — the never-subtract bullet, the derived-files-only bullet, the mandatory-footer bullet, the write-posture bullet — as **`report`'s**, where they would otherwise read as layer-wide. (b) Add analyze's own bullets: the wrapper-exclusion invariant and its `tool_name` / `raw_span_name` key with the **never-`tool_class`** prohibition; the footer naming the nesting method; the two permitted arithmetic forms **and** the still-banned one; the raw-preferred source rule with the omit-the-bash-table degradation; and *creates nothing, modifies nothing, deletes nothing*. | The Hard rules block is the summary a reader trusts; leaving it silent about analyze would make it wrong by omission. |

**Nothing in §17.1, §17.2, §17.3, §17.5, §18, or §19.2–§19.5 changes.** No figure `report` prints
moves. That is checkable by diff and is a task step.

---

## 9. Verification approach

This repository has **no test framework** — no `package.json`, no `tests/`, no runner. Verification is
therefore by **direct execution against purpose-built fixture stores** plus the real store, asserting
on `--format=json` with `node -e`, exactly the shape of check the surrounding scripts already invite.

| Check | Fixture | Assertion |
|---|---|---|
| Wrapper exclusion | one `Agent` row of 1000 ms containing two 400 ms leaf rows | leaf total is `800`, not `1800`; wrapper time reported as `1000` separately |
| `Skill` is not a wrapper | one `Skill` row (`tool_class=agent`) | it appears in the leaf totals and in output 4 |
| `subagent_completed` is a wrapper | one such row with empty `tool_name` | excluded from leaf totals; counted under its own footer key |
| Nesting method named | fixture with no parent links | footer says `timestamp-containment`; with links populated, says `parent-links` |
| CSV degradation | store with `spans.csv` and no `raw/` | output 5 absent, reason printed, footer still complete |
| Empty store | empty `telemetry.root` | states no telemetry, exit `0`, footer still renders |
| Torn line | raw file with a truncated last line | line skipped, counted in the footer, exit `0` |
| No subtraction | grep the finished script | no `wall - llm - tool` form; overlap computed by intersection |
| Posture | with the receiver **stopped**, a recursive manifest of path + size + **SHA-256 content hash** for every file under `<telemetry.root>`, taken before and after a run on the real store, plus `git status` | the two manifests identical — the hash is what establishes *byte*-identity, since equal path/size/mtime metadata is consistent with changed content; the receiver is stopped so a concurrent append is not misread as an analyze write |
| Real store | `--repo E:\git\AlmogMaayan\ptp` | all six outputs render in one call |

---

## 10. Rollback

Two files, one of them new. Rollback is deleting `scripts/ptp-telemetry-analyze.js` and reverting
`skills/ptp-telemetry/SKILL.md`. Nothing else references either at the end of this slice — the
`/ptp:telemetry analyze` front door that will reference them is `0039_02`. No data is written, so
there is no migration to undo and no store state to repair.
