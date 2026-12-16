# 0039_01_telemetry-analyze-engine

## Why

An `Agent` span's recorded duration is **gross** — the work its own contained subagent spans report
measures **96–102% of it** (six windows, `Σleaf ÷ wrapper` = 0.960 … 1.017; the ratio is stated in that
direction because that is the one measured) — so every figure that sums span durations across a
fan-out counts each
subagent's work roughly **twice**. Nothing in the store today de-nests it, and answering "where did
the time actually go, inside subagents versus the main agent, by model, by tool, by bash command"
currently means re-deriving the parsing and aggregation by hand on every single invocation.

## What Changes

- Add `scripts/ptp-telemetry-analyze.js` — a new dependency-free Node helper invoked
  `node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root>`, exactly like
  `ptp-otel-sink.js`.
- It renders **six outputs in one Bash call**: the leaf-work split, the inside-subagent vs main-agent
  split (with per-tool and per-model sub-rows), token burn by model, tool work by `tool_name`,
  bash-by-command grouped on the leading **segment head** of `bash_command` (§10.6's split-then-head
  rule, skipping a `cd` / `pushd` / `popd` navigation head — a plain whitespace token 0 would put 53.8%
  of command-bearing Bash rows, and **93.6% of their duration**, in a single `cd` bucket), and a
  mandatory never-suppressed data-quality footer. Optional `--format=json` for machine consumers.
- Introduce the **wrapper-span exclusion invariant**: rows whose `tool_name` is `Agent` or `Workflow`,
  plus rows whose `raw_span_name` is `claude_code.subagent_completed`, are excluded from **every**
  leaf total and reported **separately**. The key is `tool_name` / `raw_span_name` and **never**
  `tool_class`, because `tool_class=agent` also holds `Skill`, which is not a wrapper.
- Detect nesting by **timestamp containment** inside a wrapper window (the observed store populates no
  `trace_id`, `span_id`, or `parent_span_id`, and subagent rows carry the *parent's* `session_id`),
  prefer populated parent links whenever a future store supplies them — **per leaf, never as a
  store-wide switch**, so one linked record cannot flip a partially-linked store and silently
  reclassify every unlinked leaf — and **name the method actually used in the footer** (`hybrid`, with
  per-method counts, when both ran).
- Prefer the `raw/*.ndjson` §10.5 **superset** over `spans.csv`; on a CSV-only store, **omit** the
  bash-by-command table with an explicit stated reason rather than emit a wrong one. Because §21 prunes
  a reported **epic's** `raw/` and never `spans.csv`, that preference means analyze's scope for a pruned
  epic directory is the **raw-retained window** — stated in the footer, with every CSV-only directory it
  excludes named, rather than merged in (merging would double-count the overlapping window). §21.2
  prunes **nothing** under `_unattributed/`, and §21 prunes only the epic a `report` ran for, so that
  narrowing is scoped to pruned directories and is never stated as a bound on the store.
- State analyze's **arithmetic rules** so they are not mistaken for §17.0's banned subtraction:
  LLM↔tools overlap is computed by **interval intersection**; `idle = wall window − union-of-intervals`
  is permitted; `wall − Σllm − Σtool` remains banned and is not reintroduced.
- Add a new `skills/ptp-telemetry/SKILL.md` **§23** owning this methodology, with reconciling edits to
  §16–§21 and the Hard rules so every existing `report` statement stays **literally** true and gains an
  explicit *"analyze is a separate reader, not an exception"* cross-reference.
- Add spec deltas on the existing `telemetry` capability.
- Not breaking: analyze **creates no file, modifies no existing file, and deletes nothing**, and no
  figure `report` prints changes.

## Context

`skills/ptp-telemetry/SKILL.md` §16–§21 defines `/ptp:telemetry report` — two never-conflated headline
numbers, `concurrency_factor`, breakdowns by phase/role/`span_kind`/`tool_class`, top-N sinks, the
per-iteration review view, and a mandatory footer. It reads only the **derived** files (`spans.csv`,
`runs.ndjson`) and never `raw/` (§17.4), it excludes `_unattributed/` from every body figure (§17.4,
§19.1), and a **default** invocation prunes aged raw files (§20.1, §21). Every one of those statements
is deliberate, and this change keeps all of them literally true.

What no layer does today is **de-nest**. §17.2's elapsed wall time is a union of intervals and is
therefore immune to nesting, but §17.1's aggregate work time is a **sum**, and the store contains rows
whose duration is the gross wall time of a whole subagent. Measured against
`openspec/telemetry/_unattributed/raw/20260729.ndjson` (1834 records): six timed foreground `Agent`
`tool_result` rows whose contained non-wrapper LLM/tool rows sum to **1.000, 1.017, 0.960, 0.998,
1.012, 0.969** times the wrapper's own duration. The wrapper is the container, not additional work.
The same store populates `trace_id`, `span_id`, and `parent_span_id` on **0 of 1834** rows, and every
row inside all six wrapper windows carries the wrapper's own `session_id` — so neither the parent graph
nor the session id can perform the de-nesting.

**Every record count quoted in these artifacts is a point-in-time snapshot** of a store the receiver
appends to live; re-measuring later yields larger counts (2,120 records and 48 `Skill` rows at the time
of plan review, against 1,834 and 34 when the brainstorm ran). The **ratios and invariants** are what
must hold, and they do: the six foreground ratios above reproduce exactly on the larger store, and
`trace_id` / `span_id` / `parent_span_id` are still populated on **0** rows. The later rows also
supplied evidence the brainstorm could not have had — two background `Agent` dispatches whose
`subagent_completed` twins had not yet been written — which is why the background-dispatch limit below
is stated in terms of the twin's window rather than the 3 ms dispatch.

The second gap is cost of use. `scripts/ptp-otel-sink.js` (3049 lines) collects and projects the data
but renders no analysis, so producing the breakdown means a model re-reading and re-aggregating the
store on every invocation. Making that a predefined executable — one call, output relayed rather than
re-derived — **is** the requirement, not an optimisation of it.

> Part of splitting "add a `/ptp:telemetry analyze` subcommand that renders a de-nested LLM-vs-tools
> work breakdown with predefined analysis code" into slices `0039_01_telemetry-analyze-engine`,
> `0039_02_telemetry-analyze-subcommand`. This slice has no dependencies; `0039_02` depends on it.

## Goals

1. **One call, six outputs.** `node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root>`
   renders the leaf-work split, the inside/outside split with per-tool and per-model sub-rows, token
   burn by model, tool work by `tool_name`, bash-by-command, and the footer — in a single Bash call,
   with zero dependency installation.
2. **No double counting.** No wrapper row's `duration_ms` contributes to any leaf total; wrapper time
   is reported as its own separately labelled figure.
3. **The wrapper key is `tool_name` / `raw_span_name`, never `tool_class`.** A `Skill` row is leaf work
   and stays in the leaf totals.
4. **The nesting method is named in the footer on every run** — timestamp containment today, parent
   links when a future store populates them.
5. **Source degradation is honest.** With only `spans.csv` available, the bash-by-command table is
   omitted **with its reason stated**, never approximated.
6. **`--format=json` carries every figure and every footer item**, so a machine consumer cannot lose a
   caveat that the text renderer prints.
7. **The report layer is unchanged and still literally true.** §17.4, §19.1, §20.1, and §21 read
   exactly as before plus a cross-reference; no figure `report` prints moves.

## Non-goals

- **No `commands/telemetry.md` edit and no subcommand dispatch wiring.** `/ptp:telemetry analyze` is
  slice `0039_02`.
- **No README edit.** Also `0039_02`.
- **No change to any figure `report` prints**, and no change to §17.1's or §17.2's definitions.
- **No new verb on `scripts/ptp-otel-sink.js`.**
- **No retention, no pruning, no `report.md` analogue** — analyze deletes nothing and creates nothing.
- **No new CSV column, no new raw field, no re-collection**, and no change to §10.4's or §10.6's
  mapping tables.
- **No selector.** Analyze's scope is the whole store — meaning **not epic-scoped**, and explicitly
  **not** meaning "not retention-bounded" wherever pruning has applied (see the source rule above);
  selector-aware invocation is
  `0039_02`'s.
- **No edit to `.gitattributes` or to `skills/ptp-workflow-cache-heal/SKILL.md`** — both already carry
  `scripts/*.js` globs that cover the new file.

## Alternatives considered

**1. Add an `analyze` verb to `scripts/ptp-otel-sink.js` instead of a new file.**
*Tradeoff:* reuses `parseArgv`, `resolveConfig`, and `storePaths` (low effort, small blast radius on
the surface). *Rejected because* the sink is already 3049 lines carrying the receiver, the lifecycle,
`export`, the settings writer, and the Codex layer — the one file every telemetry change must touch —
and because §10.7's single-executable-copy rule is about the **§10.4 / §10.6 mapping tables**. Analyze
consumes records that are *already mapped* and reimplements neither table, so a separate file creates
**no** second copy and leaves §10.7's guarantee untouched rather than forcing a reader to re-verify it.
Reversibility is symmetric (either could be folded into the other later), so the deciding factor is
which file a future reader has to hold in context.

**2. Prose-only methodology — the model does the parsing each time.**
*Tradeoff:* zero new executable, zero packaging risk. *Rejected because* the token and wall-clock
saving of relaying output rather than re-deriving parsing and aggregation **is the requirement**, and
because two hand-derivations over the same store are not guaranteed to agree — the exact
reproducibility problem §10.7 exists to prevent for the mapping tables.

**3. Extend `report` itself with de-nesting instead of adding a command.**
*Tradeoff:* one place to look. *Rejected because* it would change figures `report` already prints
(explicitly out of scope), would contradict §17.1's stated definition, and could never produce the
bash-by-command table at all — §17.4 forbids `report` from reading `raw/`, and the 26-column
`spans.csv` carries no command text.

**4. Detect nesting by `session_id`.**
*Rejected empirically:* every row inside all six measured wrapper windows carried the **parent's**
`session_id`. Subagents do not get their own session id in this store.

**5. Key the wrapper exclusion on `tool_class = agent`.**
*Rejected outright:* §10.6 maps `Agent`, `Workflow`, **and `Skill`** to `agent` (34 `Skill` rows in the
live store). Excluding that bucket would delete real leaf work while claiming to remove double
counting — a worse error than the one being fixed.

**6. Read `raw/` only, and refuse without it.**
*Rejected because* §21 prunes a reported epic's `raw/` by default, so a perfectly healthy epic
directory routinely lacks the days this would refuse on. The chosen fallback degrades one table with a stated reason instead of refusing
the whole run.

## Design

**Component.** One dependency-free Node file, `scripts/ptp-telemetry-analyze.js`, using only the Node
standard library — `fs`, `path`, and `os` (the last for `os.homedir()` alone, which the global config
layer needs and which the sink resolves the same way). Its CLI mirrors `scripts/ptp-otel-sink.js`: `--repo <repo root>` is the internal path the skill
passes, `--format=json` is the one optional flag, and any other flag is **refused with exit code 2**,
mirroring the existing stray-flag whitelist guard `ptp-otel-sink.js` applies to `export`. Windows Git
Bash safety comes from using `path` for every join and never shelling out. It inherits
`.gitattributes`' `scripts/*.js text eol=lf` pin and `ptp-workflow-cache-heal`'s `scripts/*.js` heal
glob with **no edit to either** — both are already globs.

**Data flow.** Resolve `telemetry.root` with §1's forgiving semantics → enumerate every
`<telemetry.root>/<dir>/raw/*.ndjson` (`_unattributed/` included), falling back to every
`<dir>/spans.csv` when no raw file exists → parse line by line, unwrapping the
`{ ptp_entry_kind, ptp_entry_version, record }` envelope, **skipping and counting** any line that does
not parse (§12.4 already acknowledges torn lines) → partition rows into wrapper and leaf → build the
per-`session_id` **union** of wrapper windows so a nested wrapper cannot attribute a row twice →
classify each leaf inside/outside by containment (or by parent links when populated) → aggregate →
render text or JSON.

**Leaf kind sets are §17.1's, unchanged.** LLM is `llm_request` and `api_request`; tools are `tool`,
`tool.execution`, and `tool_result`. This is load-bearing beyond consistency: the store emits **two**
rows per tool call — a timed `tool_result` and a `tool_decision` that maps to `span_kind=other` (484 of
each in the live store) — so reusing the existing sets is what stops analyze double-counting every tool
call in the other direction.

**Containment.** Tested on the leaf's `start_ts` only — the same convention §11.2 already uses for
ledger windows (*"the run whose window **contains** the span's `start_ts`"*), rather than a second
containment rule in the same store. The **closed** `[start_ts, start_ts + duration_ms]` boundary is
analyze's own stated convention: §11.2 fixes which timestamp is tested, not whether the endpoints are
inclusive, so the boundary is pinned here rather than credited to it.

**Arithmetic, stated so it is not mistaken for §17.0's banned form.** LLM↔tools overlap is the covered
extent of `union(llm intervals) ∩ union(tool intervals)`, computed by interval intersection and
**never** as `Σllm + Σtool − union` — which is rejected not because it is the banned form (it is not)
and not because it goes negative (it cannot), but because it measures **all** overlap, within-kind
included. `idle = wall window − union-of-intervals` is **permitted and well
defined**, because union coverage is disjoint by construction — what §17.0 bans is subtracting
**overlapping component sums**, and that form is not reintroduced anywhere. *Total busy*,
*union-of-intervals*, and *wall window* are three separately labelled figures and are never conflated;
each interval-derived figure is reported **absent, never `0`**, when no usable interval exists.

**Posture.** analyze **creates no file, modifies no existing file, and deletes nothing**. It runs no
git, no branch guard, no `openspec validate`, and it prunes nothing — §21's "during `report` and
nowhere else" gains no exception.

**Skill wiring.** A new **§23** at the end of `skills/ptp-telemetry/SKILL.md`, under its own banner
heading, owns the whole methodology (the brief's "after §21"; appending after the existing §22 Codex
layer is the same append point and avoids renumbering every cross-reference in the skill, the spec, and
`commands/telemetry.md`). §17.4, §19.1, §20.1, and §21 gain an explicit *"analyze is a separate reader,
not an exception"* cross-reference, and the report-scoped Hard rules are qualified as `report`'s where
they would otherwise read as layer-wide.

## Risks & edge cases

- **A future subagent-spawning tool outside the wrapper set** would silently double-count. Mitigated by
  the footer printing the wrapper set used **and its per-key counts** on every run, so an unexpected
  zero is visible; and by the set living in exactly two places (§23 and the script), changed together.
- **Concurrent fan-out** (`parallel.mode`) makes sibling wrapper windows overlap, so containment cannot
  say *which* subagent a row belongs to. Analyze therefore reports the inside/outside **split** and
  never per-subagent attribution — stated as a limit in §23 and in the footer's method line.
- **Background `Agent` dispatches record ~3 ms**, but their `subagent_completed` twin carries the
  subagent's **whole** wall time (measured pairs of 852,240 ms and 954,530 ms against 3 ms `Agent`
  rows), so the wrapper union *does* cover that subagent. The error runs the other way: a background
  subagent is concurrent with its parent and shares its `session_id`, so **main-agent** rows starting
  inside that window are classified inside-subagent. The **twin's** window — not the 3 ms dispatch — is
  what delimits *which* leaves those are, containment being a test on the leaf's `start_ts` alone; it
  does **not** bound the misattributed *duration*, since a leaf starting just inside the window carries
  its whole duration in however long it runs past the end. Measured on the reference store, the larger
  of the two uncovered windows contains **154 leaf rows / ~1.78 × 10⁶ ms** and the smaller **132 rows /
  ~1.69 × 10⁶ ms** — quoted per window and never added, since the two overlap in one session. No leaf work
  is lost or double-counted; the *split* over-attributes to inside. Disclosed as a stated limit and in
  the footer, with the count of **uncovered `subagent_completed` windows** seen — never a count of
  background dispatches and **no bound on one in either direction**: a concurrent sibling's long
  foreground window can mask a genuinely background one (under-count), while a foreground completion
  whose own `Agent` row is untimed contributes no wrapper interval and so reads as uncovered
  (over-count). The `Agent` row's bimodality is stated so
  nobody sums wrapper durations into a "subagent time" figure.
- **Torn last line** in an appended raw file: skipped, counted in the footer, never thrown on.
- **Empty `duration_ms` / empty `start_ts`**: contribute nothing to sums / to intervals respectively,
  are counted in the footer, and are **never** read as zero (§10.2, §17.1).
- **Empty store, or a store with neither raw nor CSV**: stated as such and stopped, never a table of
  zeros. The footer still renders.
- **Codex rows carry no `cost_usd`** (§10.4 advisory A-3). The token table reports cost as absent for
  them rather than as `0`.
- **`bash_command` truncation at 512 characters** (§10.5). A **truncated** row discards its final
  segment — the only one the cut can have left partial — and buckets under an explicit
  `(truncated command)` if no complete non-navigation head remains, because a partial head would
  otherwise be reported as a **fabricated** command name such as `gi`. **A single-segment truncated row
  is therefore not exempt**: its only segment is also its final one, so it is discarded and the row
  buckets `(truncated command)` — an honest degradation rather than a key derived from a token the cut
  may have severed. Nothing bounds a command's first token to 512 characters, so no rule here relies on
  the first head surviving. Falling back to a surviving *navigation* head is reserved for
  **untruncated** commands whose heads are all navigation no-ops. Both counts, plus the total truncated
  rows, are footer items; on the reference store 35 of 303 command-bearing rows are truncated and none
  resolves to a navigation-only head.
- **Large stores**: **not** bounded by `telemetry.retentionDays` in general — §21 prunes only a
  reported epic's `raw/`, and §21.2 prunes nothing under `_unattributed/`, which is the only store
  directory that exists today, so its raw history grows without limit. The reader is therefore built
  so the reader's cost is stated honestly rather than claimed away. It parses **line by line** — no
  whole-file JSON, no regex over a whole file — but it does **retain the parsed records** for the run,
  because nesting classification is inherently two-pass: every wrapper window must be built before any
  leaf can be tested against it. Peak memory is therefore proportional to the record count, not
  constant, and the earlier "holds only aggregates plus interval lists" wording was wrong. At the
  measured scale (a few thousand records, a few MB) that is immaterial; the figure to watch is
  `_unattributed/raw/`, which nothing prunes.
- **Clock skew**: not a live risk **in the configuration ptp creates**, stated as a scoped assumption
  rather than a proof. §10.4's timestamp rule maps the **source's** timestamps and fixes no clock
  domain; §9.1's loopback binding (`127.0.0.1` only, never `0.0.0.0`) constrains who can reach the
  receiver but does not rule out a tunnel or relay forwarding a remote emitter's records. Every emitter
  ptp itself starts runs on the machine running the receiver, so one clock produces every timestamp
  compared in practice; a relayed remote emitter is outside what ptp configures and is explicitly not
  defended against. Stated so the containment method is credited with neither robustness it lacks nor a
  guarantee its cited sections do not give.

## Impact

- **Spec capability:** `openspec/specs/telemetry/spec.md` (31 requirements today) — seven ADDED
  requirements and two MODIFIED. The pre-existing `analyze` capability
  (`openspec/specs/analyze/spec.md`, 3 requirements) belongs to the unrelated `/ptp:analyze`
  investigation command and is **not** touched; the name collision is incidental.
- **Files:** `scripts/ptp-telemetry-analyze.js` (added), `skills/ptp-telemetry/SKILL.md` (modified —
  new §23 plus reconciling edits to §16–§21 and the Hard rules).
- **Backwards compatibility:** N/A — pre-production, and additive regardless. No existing output, file,
  column, or mapping table changes.
- **Telemetry:** this change *is* telemetry surface, but it adds **no write point**, no ledger record,
  no span, and no CSV column. Analyze is a pure reader.
- **Docs / migration:** none in this slice. `commands/telemetry.md` and the README are `0039_02`'s.
- **Packaging:** no `.gitattributes` edit and no `ptp-workflow-cache-heal` edit are required — both
  already match `scripts/*.js` by glob.

## Success criteria

1. `node scripts/ptp-telemetry-analyze.js --repo <repo root>` renders all six outputs in **one** Bash
   call over the live store with no dependency install, on Windows Git Bash.
2. No wrapper row's `duration_ms` appears in any leaf total, and wrapper time is reported separately
   with its per-key counts.
3. A `Skill` row remains in the leaf totals — the exclusion is keyed on `tool_name` / `raw_span_name`,
   never on `tool_class`.
4. The footer is present in **both** text and JSON output, is never suppressed even when every item is
   nil, names the nesting method actually used, and reports the **uncovered `subagent_completed` window count**
   with the note that main-agent work concurrent with one is classified inside-subagent and that the
   count bounds background dispatches in **neither** direction.
5. On a store with `spans.csv` but no `raw/`, the bash-by-command table is absent and its reason is
   printed.
6. No output field is computed as `wall − Σllm − Σtool`; the overlap figure is derived by interval
   intersection, and *total busy*, *union-of-intervals*, and *wall window* are three labelled figures.
7. Running analyze leaves the store byte-identical — no file created, none modified, none deleted.
8. `skills/ptp-telemetry/SKILL.md` §17.4, §19.1, §20.1, and §21 still read literally true and each
   carries the "analyze is a separate reader, not an exception" cross-reference.
9. `npx -y openspec validate 0039_01_telemetry-analyze-engine --strict` passes.
10. The bash-by-command table keys `cd repo && git status` under **`git`** — the leading token is not
    the key. This is asserted on the fixture, which is deterministic. The live store is *observed*
    rather than asserted on: it currently yields no `cd` bucket at all, but a navigation-only command
    legitimately keys under `cd`, so a live-store "no `cd` bucket" test would fail on correct
    behaviour the moment such a row is appended.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0039_01_telemetry-analyze-engine\brainstorm.md` — the
  brainstorm source, including the empirical measurements quoted above.
- `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` — §2, §9.7, §10.1–§10.7, §11, §12.1, §12.4,
  §16–§21, Hard rules.
- `E:\git\AlmogMaayan\ptp\scripts\ptp-otel-sink.js` — CLI conventions and the `export` stray-flag guard.
- `E:\git\AlmogMaayan\ptp\openspec\telemetry\_unattributed\raw\20260729.ndjson` — the measured store.
