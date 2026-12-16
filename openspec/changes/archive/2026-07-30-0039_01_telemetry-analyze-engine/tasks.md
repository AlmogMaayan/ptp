# Tasks — `0039_01_telemetry-analyze-engine`

**Goal:** ship `scripts/ptp-telemetry-analyze.js` and the `skills/ptp-telemetry/SKILL.md` §23 that owns
its methodology, as ONE change.

**Architecture:** a dependency-free Node reader over the raw span store that excludes wrapper spans
from every leaf total, classifies leaves inside/outside a subagent by timestamp containment, and
renders six outputs plus a mandatory footer in one call.

**Tech stack:** Node core only — `fs`, `path`, and `os` (`os.homedir()`, for the global config layer).
No `package.json`, no test framework — this repo has
neither. Verification is direct execution against fixture stores, asserting on `--format=json`.

## Global constraints (every task's requirements implicitly include these)

- **No new dependency.** Node core only: `fs`, `path`, and `os`. `os` is admitted for `os.homedir()`
  and nothing else — Task 2 Step 3 must resolve the global config layer as
  `process.env.PTP_HOME_DIR || os.homedir()`, exactly as `scripts/ptp-otel-sink.js` line 109 does, and
  an `fs`/`path`-only constraint would force a hand-rolled `HOME` / `USERPROFILE` fallback that
  diverges from the sink on Windows. Nothing outside the standard library, ever.
- **Never re-derive `tool_class` or the §10.4 span-name mapping.** Analyze consumes already-mapped
  records and never re-runs §10.6's ordered `git`→`build_test`→`search`→`other` **bucket decision**.
  §10.7's single-executable-copy rule stays untouched. It **does** implement §10.6's shared
  *tokenisation* primitive (segment split + head normalisation) for Task 7 Step 5 — a named, permitted
  exception, because naming a command is a different output from naming a bucket (design.md §1).
- **Empty is never zero also in a denominator.** Every mean divides by the count of rows carrying a
  usable duration, never by the row count, and renders absent when that count is `0`.
- **Interval-derived figures are absent, never `0`, when no usable interval exists** — union, wall
  window, overlap, and `idle` alike.
- **Wrapper key is `tool_name` ∈ {`Agent`, `Workflow`} ∪ `raw_span_name` = `claude_code.subagent_completed`.
  NEVER `tool_class`** — `tool_class=agent` also holds `Skill`. The `raw_span_name` disjunct is
  load-bearing for the wrapper **window union**, not for the leaf exclusion (those rows are
  `span_kind = other` and were never leaves) — never delete it as redundant.
- **Bash grouping is §10.6's segment head, never a whitespace token 0** — split on `&&`/`||`/`|`/`;`
  first, then skip a `cd`/`pushd`/`popd` head.
- **Empty is never zero** (§10.2). An empty `duration_ms` contributes nothing and is counted; an empty
  `start_ts` contributes no interval and is counted.
- **`wall − Σllm − Σtool` appears nowhere.** Overlap is `union(llm) ∩ union(tool)` by intersection;
  `idle = wall window − union-of-intervals` is the one permitted subtraction.
- **analyze creates no file, modifies no existing file, and deletes nothing.**
- **The footer is mandatory and never suppressed**, in both text and JSON, including when every item
  is nil.
- **No edit to `.gitattributes`, `skills/ptp-workflow-cache-heal/SKILL.md`, `commands/telemetry.md`, the
  README, or `scripts/ptp-otel-sink.js`.**
- **Do not commit.** `/ptp:apply` stops without committing.

---

## Task 1: Fixture stores for verification

**Files:**
- Create: `<scratchpad>/fx-basic/openspec/telemetry/_unattributed/raw/20260101.ndjson`
- Create: `<scratchpad>/fx-csv/openspec/telemetry/_unattributed/spans.csv`
- Create: `<scratchpad>/fx-empty/openspec/telemetry/` (empty directory)
- Create: `<scratchpad>/fx-bg/openspec/telemetry/_unattributed/raw/20260101.ndjson`
- Create: `<scratchpad>/fx-notime/openspec/telemetry/_unattributed/raw/20260101.ndjson`
- Create: `<scratchpad>/fx-hybrid/openspec/telemetry/_unattributed/raw/20260101.ndjson`
- Create: `<scratchpad>/fx-guards/openspec/telemetry/_unattributed/raw/20260101.ndjson`

**Interfaces:**
- Produces: seven fixture repo roots passed to `--repo` by every later task.

- [x] **Step 1:** Create `fx-basic` with one raw NDJSON file whose lines are
  `{"ptp_entry_kind":"ptp.span_record","ptp_entry_version":1,"record":{…}}` envelopes containing, in
  this order:
  1. an `Agent` wrapper — `tool_name:"Agent"`, `tool_class:"agent"`, `span_kind:"tool_result"`,
     `session_id:"s1"`, `start_ts:"2026-01-01T00:00:00.000Z"`, `duration_ms:1000`;
  2. a `claude_code.subagent_completed` twin — `tool_name:""`, `span_kind:"other"`,
     `raw_span_name:"claude_code.subagent_completed"`, `session_id:"s1"`,
     `start_ts:"2026-01-01T00:00:00.002Z"`, `duration_ms:998`;
  3. a contained tool leaf — `tool_name:"Bash"`, `tool_class:"git"`, `span_kind:"tool_result"`,
     `session_id:"s1"`, `start_ts:"2026-01-01T00:00:00.100Z"`, `duration_ms:400`,
     `bash_command:{"text":"cd repo && git status --short","truncated":false}` — deliberately
     `cd`-led, so the leading-**segment-head** key is exercised and a token-0 regression shows up as
     a `cd` bucket;
  4. a contained LLM leaf — `span_kind:"api_request"`, `model:"claude-opus-5"`, `session_id:"s1"`,
     `start_ts:"2026-01-01T00:00:00.600Z"`, `duration_ms:400`, `input_tokens:100`,
     `output_tokens:50`, `cost_usd:0.01`;
  5. an **outside** tool leaf — `tool_name:"Skill"`, `tool_class:"agent"`,
     `span_kind:"tool_result"`, `session_id:"s1"`, `start_ts:"2026-01-01T00:00:05.000Z"`,
     `duration_ms:200`;
  6. an **outside** Bash leaf with no command text — `tool_name:"Bash"`, `tool_class:"other"`,
     `span_kind:"tool_result"`, `session_id:"s1"`, `start_ts:"2026-01-01T00:00:06.000Z"`,
     `duration_ms:50`, `bash_command:null`;
  7. a `tool_decision` row — `tool_name:"Bash"`, `span_kind:"other"`,
     `raw_span_name:"claude_code.tool_decision"`, `duration_ms:""` — which must be counted **nowhere**;
  8. a row with `start_ts:""`, `end_ts:""`, `duration_ms:""`, `notes:"missing-timestamp"`,
     `span_kind:"tool_result"`, `tool_name:"Read"`;
  9. a deliberately **torn** final line: `{"ptp_entry_kind":"ptp.span_record","ptp_ent`
     (no trailing newline).
  Every record carries all 26 columns plus `bash_command`, `raw_span_name`, `service_name` — absent
  keys are `""` (or `null` for `bash_command`).
- [x] **Step 2:** Create `fx-csv` — a UTF-8-with-BOM, CRLF `spans.csv` carrying the §10.1 26-column
  header and the same rows **1, 3, 4, 5** as above (no `bash_command`, no `raw_span_name` columns
  exist).
- [x] **Step 3:** Create `fx-empty` — the `openspec/telemetry/` directory and nothing inside it.
- [x] **Step 3a:** Add a `spans.csv` **beside** `fx-basic`'s `raw/` (same `_unattributed/` directory),
  holding the §10.1 header and one arbitrary row. It must **never** be read — `fx-basic` has raw
  files — but the directory must appear in `csvDirsNotRead`. This is the fixture for the
  both-sources case, which `fx-csv` (CSV-only) cannot cover and which is the one most likely to make
  a narrowed figure look complete.
- [x] **Step 4:** Create `fx-bg` — one raw NDJSON file modelling a **background** dispatch, the case
  `fx-basic`'s foreground pair does not cover:
  1. a background `Agent` — `tool_name:"Agent"`, `span_kind:"tool_result"`, `session_id:"s1"`,
     `start_ts:"2026-01-01T00:00:00.000Z"`, `duration_ms:3`;
  2. its twin — `tool_name:""`, `span_kind:"other"`,
     `raw_span_name:"claude_code.subagent_completed"`, `session_id:"s1"`,
     `start_ts:"2026-01-01T00:00:00.000Z"`, `duration_ms:60000`;
  3. a leaf at `+30s` — `tool_name:"Read"`, `span_kind:"tool_result"`, `session_id:"s1"`,
     `start_ts:"2026-01-01T00:00:30.000Z"`, `duration_ms:100`;
  4. a leaf at `+90s` (past the twin) — `tool_name:"Read"`, `span_kind:"tool_result"`,
     `session_id:"s1"`, `start_ts:"2026-01-01T00:01:30.000Z"`, `duration_ms:100`.
  Both `start_ts` values are **required**: an untimestamped leaf is classified main-agent by Task 6
  Step 3, so without them the fixture would pass while proving nothing.
- [x] **Step 5:** Create `fx-notime` — two leaf rows that each carry a real `duration_ms` (`100`,
  `200`) and an **empty `start_ts`**, plus one envelope whose `ptp_entry_kind` is
  `"ptp.some_future_kind"` wrapping a well-formed-looking `record`. This is the fixture for the
  absent-interval-figure path and for the entry-kind guard; `fx-basic` cannot test either, because it
  has timestamped rows and only correctly-kinded envelopes.
- [x] **Step 6:** Create `fx-hybrid` — the only fixture that exercises the parent-link branch, which
  the live store cannot (0 of 2120 rows carry links). All rows share `trace_id:"t1"` and
  `session_id:"s1"`:
  1. a wrapper — `tool_name:"Agent"`, `span_kind:"tool_result"`, `span_id:"w1"`,
     `parent_span_id:""`, `start_ts:"2026-01-01T00:00:00.000Z"`, `duration_ms:1000`;
  2. a **linked** leaf — `span_id:"a1"`, `parent_span_id:"w1"`, `tool_name:"Read"`,
     `span_kind:"tool_result"`, `start_ts:"2026-01-01T00:00:00.100Z"`, `duration_ms:100`
     → classified **inside** by *parent-links*;
  3. an **unlinked** leaf inside the wrapper window — no `span_id`, no `parent_span_id`,
     `tool_name:"Read"`, `span_kind:"tool_result"`, `start_ts:"2026-01-01T00:00:00.500Z"`,
     `duration_ms:100` → classified **inside** by *timestamp-containment*;
  4. a **broken-chain** leaf — `span_id:"a3"`, `parent_span_id:"ghost"` (resolving to no in-scope
     span), `tool_name:"Read"`, `span_kind:"tool_result"`,
     `start_ts:"2026-01-01T00:00:00.700Z"`, `duration_ms:100` → the edge is dropped and it **falls
     back to containment**, landing **inside** — never main-agent by default;
  5. a leaf outside the window — `span_id:"a4"`, `parent_span_id:""`, `tool_name:"Read"`,
     `span_kind:"tool_result"`, `start_ts:"2026-01-01T00:00:05.000Z"`, `duration_ms:100`
     → **main-agent**;
  6. a leaf with **no `span_id` of its own and no `start_ts`** — `span_id:""`,
     `parent_span_id:"w1"`, `tool_name:"Read"`, `span_kind:"tool_result"`, `start_ts:""`,
     `duration_ms:100` → **inside** by *parent-links*, and **not** counted as
     unclassifiable-by-time. This row is the only test of two rules that are otherwise unexercised:
     that a leaf needs no `span_id` of its own to be link-eligible, and that a resolved chain takes
     **precedence** over the no-timestamp rule. Without it, an implementation that demands a leaf
     `span_id`, or that tests for a missing timestamp before consulting links, passes every fixture
     in this change;
  7. a wrapper with a **dangling** parent link — `tool_name:"Agent"`, `span_kind:"tool_result"`,
     `span_id:"w2"`, `parent_span_id:"ghost2"` (resolving to nothing),
     `start_ts:"2026-01-01T00:00:10.000Z"`, `duration_ms:1000`; and
  8. an **untimestamped** leaf whose direct parent is that wrapper — `span_id:""`,
     `parent_span_id:"w2"`, `tool_name:"Read"`, `span_kind:"tool_result"`, `start_ts:""`,
     `duration_ms:100` → **inside** by *parent-links*, because the walk **stops at the first wrapper**
     and never sees `w2`'s dangling edge. This pair is the only test of that ordering; read the other
     way the leaf would divert to containment and, having no timestamp, land in main-agent;
  9. a **non-wrapper, non-leaf root** — `tool_name:"Bash"`, `span_kind:"other"`,
     `raw_span_name:"claude_code.tool_decision"`, `span_id:"r1"`, `parent_span_id:""`,
     `start_ts:"2026-01-01T00:00:00.200Z"`, `duration_ms:""`. It is deliberately neither a wrapper nor
     a leaf, so it can serve as a resolvable ancestor without itself entering any total or either
     method count — an ancestor is looked up among **all** in-scope spans, not only leaves; and
  10. a leaf whose chain **resolves completely to that non-wrapper root**, positioned **inside**
     wrapper `w1`'s window — `span_id:"a9"`, `parent_span_id:"r1"`, `tool_name:"Read"`,
     `span_kind:"tool_result"`, `start_ts:"2026-01-01T00:00:00.300Z"`, `duration_ms:100` →
     **main-agent by *parent-links***. This is the only test of exit (b): its chain resolves and
     contains no wrapper, so links decide it, while its `start_ts` sits squarely inside `w1` — so an
     implementation that treats a resolved wrapper-free chain as a *failure* and falls back to
     containment classifies it **inside** and fails here and nowhere else.
- [x] **Step 7:** Create `fx-guards` — the fixture for three normative rules that carry a dedicated spec
  scenario each and that **no other fixture here can fail on**, so without it a wrong implementation
  passes everything:
  1. a wrapper with **no session** — `tool_name:"Agent"`, `span_kind:"tool_result"`, `session_id:""`,
     `start_ts:"2026-01-01T00:00:00.000Z"`, `duration_ms:1000`;
  2. a leaf with **no session**, starting inside that window — `tool_name:"Read"`,
     `span_kind:"tool_result"`, `session_id:""`, `start_ts:"2026-01-01T00:00:00.500Z"`,
     `duration_ms:100` → **main-agent**, counted in `unclassifiableBySession` and **not** in
     `unclassifiable`;
  3. a wrapper with a start and an **empty duration** — `tool_name:"Agent"`,
     `span_kind:"tool_result"`, `session_id:"s2"`, `start_ts:"2026-01-01T00:10:00.000Z"`,
     `duration_ms:""` → contributes **no** interval;
  4. a leaf starting at **exactly** that instant — `tool_name:"Read"`, `span_kind:"tool_result"`,
     `session_id:"s2"`, `start_ts:"2026-01-01T00:10:00.000Z"`, `duration_ms:100` → **main-agent**, the
     only check that a durationless wrapper is not folded in as a zero-length window;
  5. a **truncated** Bash leaf whose final segment is a fragment — `tool_name:"Bash"`,
     `span_kind:"tool_result"`, `session_id:"s2"`, `start_ts:"2026-01-01T00:10:01.000Z"`,
     `duration_ms:100`,
     `bash_command:{"text":"cd repo && git status --short && gi","truncated":true}` → the final
     segment is discarded and the key is **`git`**, with **no** `gi` key emitted;
  6. a **truncated** Bash leaf with no complete non-navigation head left — `tool_name:"Bash"`,
     `span_kind:"tool_result"`, `session_id:"s2"`, `start_ts:"2026-01-01T00:10:02.000Z"`,
     `duration_ms:100`, `bash_command:{"text":"cd repo && gi","truncated":true}` → after discarding
     the final segment only `cd` remains, so the key is the literal **`(truncated command)`** and
     **not** `cd` and **not** `gi`;
  7. **the dilation boundary pair, which no other fixture can fail on.** `fx-bg`'s twin is uncovered
     under a `0` ms dilation just as it is under `5` ms, and `fx-basic`'s twin starts *inside* its
     `Agent` interval, so neither fixture distinguishes the mandated threshold from no threshold at all
     — an implementation that omits the dilation entirely passes both. Straddle the boundary
     **tightly**: in session `s3`, an `Agent` wrapper at `2026-01-01T00:20:00.000Z` with
     `duration_ms:1000` and a `claude_code.subagent_completed` row (`tool_name:""`,
     `span_kind:"other"`) starting **exactly 5 ms before** it at `2026-01-01T00:19:59.995Z` with
     `duration_ms:1000` → **covered**, which requires a dilation of **at least** 5; and in session
     `s4`, an `Agent` wrapper at `2026-01-01T00:30:00.000Z` with `duration_ms:1000` and a twin starting
     **6 ms before** it at `2026-01-01T00:29:59.994Z` with `duration_ms:1000` → **uncovered**, which
     requires a dilation of **less than** 6. Together they pin the value to `5 ≤ d < 6`, so at
     millisecond granularity only `5` passes both — an earlier draft used a 4 ms-early twin, which a
     dilation of 4 also satisfies and which therefore pinned only a range. Because `d` is nonetheless
     a number and not an integer by type, the constant is **also** asserted directly (Task 6 Step 7);
  8. **a valid-kind, wrong-version envelope** — one line whose `ptp_entry_kind` is `"ptp.span_record"`
     and whose `ptp_entry_version` is `2`, wrapping a well-formed-looking leaf `record` with a real
     `duration_ms`. `fx-notime` only carries a wrong **kind**, so `skippedKinds === 1` there passes for
     an implementation that never checks the version at all; this row is the only one that fails it;
  9. **three lines that are valid JSON but not envelope objects** — the literal `null`, the literal
     `[]`, and `{"ptp_entry_kind":"ptp.span_record","ptp_entry_version":1,"record":null}`. `null` is
     the one that matters: it parses cleanly, so the `try` around `JSON.parse` does not catch it, and
     any implementation that reads `entry.ptp_entry_kind` without the Task 3 Step 2 shape guard throws
     a `TypeError` and aborts the whole run. No other fixture here contains a valid-JSON non-object, so
     this is the only check that the parser is genuinely **total**;
  10. **a final, well-formed sentinel envelope** wrapping an ordinary `Read` leaf —
     `span_kind:"tool_result"`, `session_id:"s2"`, `start_ts:"2026-01-01T00:10:03.000Z"`,
     `duration_ms:1`. **Write the rows in the order listed, so this is the file's last line.** Row 9's
     three lines must be **interior**, and they are interior only if something follows them; written
     last they would be the trailing line, where the torn-line branch applies instead and the intended
     `skippedInterior` assertion would be testing a different code path. The sentinel also proves the
     reader **continues past** a malformed interior line rather than stopping at the first one — its
     `duration_ms` of `1` must appear in the leaf totals.
- [x] **Step 8:** Verify with `node -e` that `fx-basic`'s file has 9 lines and that lines 1–8 parse as
  JSON and line 9 does not.

**Deliverable:** seven fixtures on disk; the torn line demonstrably unparseable.

---

## Task 2: CLI skeleton, config resolution, and the argument guard

**Files:**
- Create: `scripts/ptp-telemetry-analyze.js`

**Interfaces:**
- Produces: `parseArgv(list) -> { _: string[], [flag]: string|true }`;
  `resolveConfig(repoRoot) -> { root: string }` (absolute `telemetry.root`);
  `main()` dispatching on `--format`; a named `module.exports` of every pure helper, and a
  `require.main === module` guard around the entry point.

- [x] **Step 1:** Write the file header — shebang `#!/usr/bin/env node`, `'use strict'`, and a block
  comment stating: the normative contract is `skills/ptp-telemetry/SKILL.md` §23; this file
  **consumes** already-mapped records and **re-derives neither** §10.4's nor §10.6's table, so §10.7's
  single-executable-copy rule is untouched; and analyze creates no file, modifies no existing file,
  and deletes nothing.
- [x] **Step 2:** Take `parseArgv` from `scripts/ptp-otel-sink.js` (lines 2963–2975) so the two scripts
  parse `--repo <value>` identically — then **extend it with the `--key=value` form before anything
  uses it. Do NOT copy it verbatim.** The sink's copy splits on whitespace only: it does
  `key = a.slice(2)` with no `=` handling at all, so `--format=json` parses as a flag literally named
  `format=json`, which Step 4's whitelist would then refuse as unknown — rejecting the exact invocation
  `proposal.md`, `design.md` §2, the spec delta, and Task 8 all document as the machine-consumer
  interface. The extension is one rule: when the token after `--` contains an `=`, split on the
  **first** `=` into key and value; otherwise fall back to the sink's existing
  next-token-or-`true` behaviour. The sink's grammar is a strict subset of that, so `--repo` keeps both
  spellings and nothing about `--repo` changes.
- [x] **Step 3:** Implement `resolveConfig(repoRoot)` reading `telemetry.root` from the layered config
  with §1's forgiving semantics — project `<repo>/.claude/ptp/config.json` over global
  `~/.claude/ptp/config.json` over the default `openspec/telemetry`; any missing file, missing key,
  parse error, or invalid value **leaves the prior value** and never throws. Resolve the global layer's
  home directory as `process.env.PTP_HOME_DIR || os.homedir()` — byte-for-byte the sink's own
  `homeDir()` (line 109), which is why `os` is in the allowed module list above. Apply §1.1's
  `telemetry.root` validation.
  Read **no other key** — not `mode`, not `port`, not `retentionDays`.
- [x] **Step 4:** Implement the argument guard in `main()`: accept only `--repo` and `--format`; a
  positional argument or any other flag prints
  `ptp telemetry: analyze takes no argument and only --format=json.` to stderr and sets
  `process.exitCode = 2`. `--format` accepts only `json` (anything else is the same refusal). The
  whitelist is tested against the **parsed key**, so `--format=json` and `--format json` both resolve to
  the key `format` and both are accepted, while `--format=xml` and `--formats=json` are both refused.
- [x] **Step 5:** Wrap the entry point so an unexpected throw prints the stack to stderr and sets
  `process.exitCode = 1`, mirroring the sink's `main().catch(...)`, and **guard it with
  `if (require.main === module) { main().catch(...) }`** so importing the file does not run it.
- [x] **Step 5a:** Export the helpers by name (most are pure; `resolveConfig` and `loadRecords` read
  the filesystem and are exported for the same verification reason) —
  `module.exports = { parseArgv, resolveConfig, loadRecords, num, ts, isWrapper, isLLM, isTool,
  isLeaf, wrapperCounts, toInterval, toWrapperInterval, mergeIntervals, coveredExtent,
  intersectUnions, classifyNesting, analyze, renderText, renderJson }`. Tasks 4–8 verify these with
  `node -e` **by requiring the module**, which is impossible without an export contract and unsafe
  without the `require.main` guard above — requiring an unguarded CLI would execute `main()` as a side
  effect of the check. Add each helper to the export list as its task lands.
- [x] **Step 6:** Run `node scripts/ptp-telemetry-analyze.js --repo <fx-empty> --bogus`; expect exit
  `2` and the refusal message. Run it with `--repo <fx-empty>`; expect exit `0` (no output yet).
  Then run `--repo <fx-empty> --format=json`; expect exit `0` and **not** the refusal — this is the one
  check that catches a verbatim copy of the sink's `=`-blind parser, which would reject the documented
  invocation. Run `--repo <fx-empty> --format json`; expect exit `0` as well. Run
  `--repo <fx-empty> --format=xml`; expect exit `2`.

**Deliverable:** the script runs, resolves a root, and refuses unknown arguments.

---

## Task 3: Source selection and total parsing

**Files:**
- Modify: `scripts/ptp-telemetry-analyze.js`

**Interfaces:**
- Produces: `loadRecords(root) -> { records: object[], source: 'raw'|'csv'|'none', files: string[],
  skippedInterior: number, tornTrailing: number, skippedKinds: number, skippedCsvRows: number,
  csvOnlyDirsExcluded: string[], csvDirsNotRead: string[] }`.
- Produces: `ENTRY_KIND = 'ptp.span_record'`, `ENTRY_VERSION = 1`.

- [x] **Step 1:** Enumerate every immediate subdirectory of `root` (per-epic stores **and**
  `_unattributed/`), then every `<dir>/raw/*.ndjson` within them. Sort the file list for determinism.
- [x] **Step 2:** When that list is non-empty, read each file and split on `\n`. **Blank lines are
  handled explicitly, not silently dropped:** a trailing newline yields one synthetic empty token at
  the end of the split, which is ignored and counted nowhere; any **other** empty or whitespace-only
  line is an interior blank and increments `skippedInterior`. (Design §3.2 counts an empty line, so
  processing "each non-empty line" without this distinction would make interior blanks vanish
  uncounted.) For each remaining
  line `JSON.parse` it inside a `try`; on throw, increment **`skippedInterior`** — unless the line is
  the file's **last** line, in which case increment **`tornTrailing`** instead. Keeping those two
  tallies apart is deliberate: §12.4 says an unparseable **trailing** line is *skipped* while a
  malformed **interior** line is *skipped and counted*, so a single combined tally would not be
  comparable with any other reader of the same store. Both are reported in the footer — analyze
  discloses more than §12.4 requires without changing what §12.4 means.
  On success, **guard the shape before touching any property**: unless the parsed value is a non-null
  object (`typeof entry === 'object' && entry !== null && !Array.isArray(entry)`), increment
  `skippedInterior` and move on. This is not defensive padding — `JSON.parse('null')` returns `null`,
  and reading `entry.ptp_entry_kind` off it throws a `TypeError` **outside** the `try` that wraps
  `JSON.parse`, which would break the total-parsing contract (*"a line that is empty, is not JSON, or is
  JSON but not an object with a `record` object is skipped and counted"*, design.md §3.2) on the one
  input that reaches the throw. Only then **check the envelope**: `entry.ptp_entry_kind` must equal `'ptp.span_record'` and
  `entry.ptp_entry_version` must be `1` — the exact values §9.6's envelope table pins and
  `scripts/ptp-otel-sink.js` declares as `ENTRY_KIND` / `ENTRY_VERSION` (lines 39–40). Otherwise
  **increment `skippedKinds`** (a third, separate tally) and move on **without** reading
  `entry.record`. Only then take `entry.record` when it is a non-null object, incrementing
  `skippedInterior` when it is not. Never rethrow. Set `source = 'raw'`. Mirror the **kind** check the
  sink already performs on read (`if (obj.ptp_entry_kind !== ENTRY_KIND) { out.skippedKinds += 1;
  continue; }`, line 426) — §12.4 states that rule, so this half is consistency, not new policy. The
  **version** check is analyze's own addition: the sink declares `ENTRY_VERSION` and writes it (line
  361) but never tests it on read, so do not comment it as mirroring existing behaviour. **Define the accepted
  kind and version as named constants**, so "supported" is a value in the source rather than a
  judgement at the call site.
- [x] **Step 2a:** Under the raw source, record **two** lists for the footer (design.md §3.1), and do
  **not** merge any CSV in: `csvOnlyDirsExcluded` — directories holding a `spans.csv` and **no**
  `raw/`, whose history is excluded **entirely** and *certainly*, because they contributed nothing; and
  `csvDirsNotRead` — **every** directory holding a `spans.csv` that was not read, including those that
  *do* have `raw/`. The second list matters because a directory with recent `raw/` and an older
  `spans.csv` is not CSV-only, so the first list would never name it, yet its older records may be just
  as absent — and that is the case most likely to make a narrowed figure look whole. **Record the
  second list as a fact and derive no conclusion from it in the data itself:** §9.7 appends the raw
  entry and the CSV row in the same step for every record, so an unread `spans.csv` may be wholly
  duplicated by the `raw/` beside it, and treating the list as proof of omission would assert an
  exclusion the data does not show. Also record, for each entry of `csvDirsNotRead`, whether the
  directory is a **prunable epic** directory or the never-pruned `_unattributed/` (§21.2) — that flag
  is what Task 7 Step 7's conditional narrowing statement selects on.
- [x] **Step 3:** When no raw file exists, enumerate `<dir>/spans.csv`, parse RFC-4180 (quoted fields,
  doubled quotes, CRLF), strip a leading BOM, treat a repeated header row as a skip (§9.7 permits a
  stray duplicate), and map each row onto the §10.1 column names. A row whose field count does not
  match the header **increments `skippedCsvRows`** — its own named tally, kept apart from the raw
  store's `skippedInterior` / `tornTrailing` because the two sources are never read in the same run and
  a shared counter would be unattributable. It is a mandatory `quality` field and is rendered in both
  formats. Set `source = 'csv'`.
- [x] **Step 4:** When neither exists, return `source = 'none'` with an empty record list.
- [x] **Step 5:** Add `num(v)` — returns a finite non-negative number or `null`; and `ts(v)` — returns
  epoch milliseconds or `null`. Both treat `''`, `null`, `undefined`, and unparseable input as absent.
  **Neither ever returns `0` for absent input.**
- [x] **Step 6:** Run against `fx-basic`; assert via `--format=json` (once Task 8 lands, or via a
  temporary `console.log`) that `records.length === 8`, `tornTrailing === 1`, `skippedInterior === 0`,
  `skippedKinds === 0`, `source === 'raw'`, `csvOnlyDirsExcluded` is **empty**, and `csvDirsNotRead`
  contains `_unattributed` (its `spans.csv` sits beside a `raw/` and is deliberately not read). Run
  against `fx-csv`; assert `source === 'csv'`, `records.length === 4`, and — after appending one row
  with a deliberately wrong field count — `skippedCsvRows === 1` with `records.length` unchanged. Run
  against `fx-empty`; assert `source === 'none'`. Run against `fx-guards`; assert that its
  wrong-**version** envelope (row 8 — valid kind, `ptp_entry_version: 2`) is counted in `skippedKinds`
  and that its `record` reaches **no** total. `fx-notime`'s wrong-**kind** envelope cannot establish
  this: an implementation that checks the kind and ignores the version passes there and fails only
  here. Assert also that the three valid-JSON non-envelope interior lines (row 9 — `null`, `[]`, and a
  `record: null` envelope) each increment `skippedInterior`, that the run **completes with exit `0`**
  rather than throwing, and that no record from them reaches any total. The `null` line is the check
  that the parser is total: without Step 2's shape guard it raises an uncaught `TypeError`. Assert also
  that the row-10 sentinel that **follows** them is parsed — its `duration_ms` of `1` is present in the
  leaf totals — which is what proves both that the three lines were interior rather than trailing and
  that the reader continued past them.

**Deliverable:** records load from either store shape; a torn line is skipped and counted, never fatal.

---

## Task 4: The wrapper predicate and the leaf sets

**Files:**
- Modify: `scripts/ptp-telemetry-analyze.js`

**Interfaces:**
- Produces: `WRAPPER_TOOL_NAMES = ['Agent','Workflow']`;
  `WRAPPER_RAW_SPAN_NAME = 'claude_code.subagent_completed'`; `isWrapper(r)`, `isLLM(r)`, `isTool(r)`,
  `isLeaf(r)`; `wrapperCounts(records) -> { [key]: number }`.

- [x] **Step 1:** Define the two wrapper constants with a comment stating they are the executable copy
  of §23.3's set, that changing §23.3 and changing this constant is one change, and — in capitals —
  that the key is **NEVER** `tool_class`, because `tool_class=agent` also holds `Skill`.
- [x] **Step 2:** Implement `isWrapper(r)` as
  `WRAPPER_TOOL_NAMES.includes(r.tool_name) || r.raw_span_name === WRAPPER_RAW_SPAN_NAME`.
- [x] **Step 3:** Implement `isLLM(r)` over `{'llm_request','api_request'}` and `isTool(r)` over
  `{'tool','tool.execution','tool_result'}` — **§17.1's sets, unchanged**, with a comment naming why
  (the store emits a `tool_result` **and** a `tool_decision` per tool call; `tool_decision` maps to
  `other` and must stay out).
- [x] **Step 4:** Implement `isLeaf(r)` as `!isWrapper(r) && (isLLM(r) || isTool(r))`.
- [x] **Step 5:** Implement `wrapperCounts` returning a per-key tally **preinitialized to `0` from the
  constants** — one key for every member of `WRAPPER_TOOL_NAMES` plus one for `WRAPPER_RAW_SPAN_NAME`,
  and **exactly** those keys, present whether or not any row matched. Building the map dynamically from
  observed rows is the one thing this step forbids: it would silently omit an absent key, and *"a key
  that unexpectedly reads `0` is visible"* — design.md §6.6's stated reason for printing these counts
  at all, and the mechanism by which a future wrapper-shaped tool outside the set gets noticed — only
  works if the key is there to read. This is §19.4's print-every-count-including-zero rule applied to
  the wrapper tally. (Under `source === 'csv'` the `raw_span_name` key is the documented exception and
  renders `'unavailable'` rather than `0` — Task 7 Step 6.)
- [x] **Step 6:** Verify on `fx-basic` with `node -e` requiring the module: exactly **2** wrapper rows
  (the `Agent` and the `subagent_completed` twin), and the `Skill` row satisfies `isLeaf`. Assert the
  `tool_decision` row satisfies **neither** `isLeaf` nor `isWrapper`. Assert
  `wrapperCounts(records)` has **exactly three keys** and that `Workflow` is present with the value
  **`0`** — `fx-basic` holds no `Workflow` row, so this is the check that the tally is preinitialized
  from the constants rather than accumulated from observed rows; a dynamic map omits the key entirely
  and the footer then cannot show the zero it exists to show.

**Deliverable:** the invariant's key is implemented and demonstrably keeps `Skill` in the leaves.

---

## Task 5: Interval algebra

**Files:**
- Modify: `scripts/ptp-telemetry-analyze.js`

**Interfaces:**
- Produces: `toInterval(r) -> [start, end] | null`; `toWrapperInterval(r) -> [start, end] | null`;
  `mergeIntervals(list) -> merged[]`; `coveredExtent(merged) -> number`;
  `intersectUnions(a, b) -> merged[]`.

- [x] **Step 1:** `toInterval(r)` — `null` when `ts(r.start_ts)` is absent; otherwise
  `[s, s + d]` where `d = num(r.duration_ms)`, using `d === null ? 0 : d`. **Do not write
  `num(...) || 0`** — that also collapses an explicit `0`, and more importantly it is the
  empty-is-zero shortcut in the one place it looks harmless. A row with a start and no duration yields
  the **zero-length** interval `[s, s]` (§17.2's rule), which is not an error **for leaf coverage**.
- [x] **Step 1a:** Expose `toWrapperInterval(r)` separately — `null` unless **both** `ts(r.start_ts)`
  and `num(r.duration_ms)` are present. A wrapper with no usable duration has **no window** and must
  contribute none: a zero-length wrapper interval would classify a leaf starting at exactly that
  millisecond as inside-subagent on the strength of a wrapper whose extent is unknown. This is not
  hypothetical — in the live store 10 of the 20 `Agent` rows are `span_kind=other` with an **empty**
  `duration_ms` and a populated `start_ts`. design.md §4.2 already requires both; this keeps the
  helpers from silently disagreeing with it.
- [x] **Step 2:** `mergeIntervals` — sort by start, merge when `next.start <= cur.end` (touching
  intervals merge; the union must be disjoint).
- [x] **Step 3:** `coveredExtent` — sum `end - start` over an already-merged list.
- [x] **Step 4:** `intersectUnions` — two-pointer sweep over two merged lists, emitting
  `[max(startA,startB), min(endA,endB)]` whenever positive.
- [x] **Step 5:** Verify with `node -e`: `mergeIntervals([[0,10],[5,15],[20,25]])` is
  `[[0,15],[20,25]]` with extent `20`; `intersectUnions([[0,10]],[[5,20]])` has extent `5`;
  `intersectUnions([[0,5]],[[10,15]])` is empty.

**Deliverable:** the one helper every figure in Task 6 and Task 7 depends on.

---

## Task 6: Nesting detection

**Files:**
- Modify: `scripts/ptp-telemetry-analyze.js`

**Interfaces:**
- Produces: `classifyNesting(records) -> { inside: Set, unclassifiable: number,
  unclassifiableBySession: number, method:
  'parent-links'|'timestamp-containment'|'hybrid'|'not-applicable', methodCounts: { parentLinks:
  number, containment: number }, uncoveredCompletedWindows: number }`, keyed by record index.
  **`unclassifiableBySession` is part of the declared return shape, not an internal detail:** Step 2
  increments it and Task 7 Step 7 must render it in the footer, so a contract that omitted it would
  leave a mandatory footer field reachable only through undeclared state — the same failure the Task 7
  whole-`loadRecords`-result rule exists to prevent. It is a **distinct** tally from `unclassifiable`
  (a missing partition key and a missing timestamp are different unknowns) and the two are never
  summed.
  **`'not-applicable'`** (with both counts `0`) is the value when **no leaf was classified at all** —
  an empty store, or a store with no leaf rows. Reporting `timestamp-containment` there would name a
  method that never ran, and the footer must stay truthful on the empty store it is required to
  render for.
- **No `detectMethod(records)` and no `method` parameter.** A signature that resolves one method for
  the whole record set and passes it in *is* the store-wide switch Step 1 forbids, and it cannot
  represent `hybrid` or the per-method counts. Classification is self-contained and **reports** the
  method it ended up using.

- [x] **Step 1:** Method selection is **per leaf, never store-wide**. A leaf uses parent links when it
  carries a non-empty `trace_id` and its `parent_span_id` resolves to an in-scope span **within that
  same `trace_id`**; otherwise it uses timestamp containment. **Do not require the leaf to carry its own
  `span_id`** — it never needs to be found, only to walk upward; `span_id` is required only of the rows
  serving as **ancestors** (§17.5's identity targets). Requiring it on the leaf would divert resolvable
  leaves to containment. The returned `method` therefore **reports** rather than decides:
  `'parent-links'` when every classified leaf used links, `'timestamp-containment'` when every leaf
  used containment, and `'hybrid'` otherwise — with `methodCounts` carrying the per-method leaf
  counts. Do **not** implement the store-wide "any record has a link" switch: it flips a
  partially-linked store wholesale and silently reclassifies every unlinked leaf as main-agent
  (design.md §4.1).
- [x] **Step 2:** Under `timestamp-containment`: group wrapper rows by `session_id`; for each session,
  build the merged union of every wrapper's **`toWrapperInterval`** — which is `null`, and therefore
  contributes nothing, unless the wrapper has **both** a usable `start_ts` and a usable `duration_ms`;
  then mark a leaf **inside** when `ts(leaf.start_ts)` falls within `[lo, hi]` of any
  merged interval for **its own** `session_id`. **Guard the key:** a row whose `session_id` is empty or
  absent is **not** partitioned — a wrapper without one contributes to no union, and a leaf without one
  is classified **main-agent** and increments `unclassifiableBySession` (a tally distinct from
  `unclassifiable`-by-time; they are different unknowns). Without this, `''` is a perfectly valid object
  key and every session-less row pools into one shared union — the store-wide union this step exists to
  avoid, over the rows least likely to be related.
  **A leaf missing BOTH a `session_id` and a usable `start_ts` increments BOTH tallies** — it is
  main-agent, and both statements about it are true. The two counters are therefore **not disjoint**
  and must never be summed into one "unclassifiable" figure. Assigning such a row to only one would
  make the other silently under-report; leaving the case undefined would let two correct-looking
  implementations print different footers from the same store.
- [x] **Step 3:** A leaf that **falls through to containment** and has **no usable `start_ts`** is
  classified **main-agent** and increments `unclassifiable`. It is never dropped and never guessed into
  a wrapper. **Precedence is explicit: parent links win.** A leaf whose `parent_span_id` chain resolves
  is classified by that chain **whether or not it has a `start_ts`** — a resolved ancestry is direct
  evidence and does not need a timestamp to be trusted — and it is **not** counted as unclassifiable.
  The unclassifiable tally therefore counts only leaves that needed a timestamp and had none. Without
  this ordering the two rules contradict each other for a linked, untimestamped leaf.
- [x] **Step 4:** Under the parent-link branch: index spans by `(trace_id, span_id)`, walk each leaf's
  `parent_span_id` chain **within its own `trace_id`** (§17.5's identity rule), mark **inside** when
  any ancestor is a wrapper, drop an edge that resolves to no in-scope span, and bound the walk so a
  cycle terminates. **Order the three exits explicitly:** (a) on reaching a **wrapper** ancestor, mark
  **inside** and **stop walking** — a dangling edge or cycle *above* that wrapper is irrelevant,
  because the deciding evidence is already in hand; (b) on reaching a **root** (an ancestor with an
  empty `parent_span_id`) having passed **no** wrapper, mark **main-agent by parent links** and stop,
  counting it under `methodCounts.parentLinks` — a fully resolved wrapper-free chain is direct evidence
  of *outside*, and sending it to containment would let an unrelated concurrent wrapper's window flip
  it to inside; (c) fall back to containment (Step 2) **only** when the walk ends **unresolved** — an
  edge resolving to no in-scope span, or a cycle. Never a bare main-agent default. Un-ordered,
  a leaf whose direct parent is a wrapper carrying its own dangling parent link is classifiable both
  ways; and without (b) stated apart from (c), a resolved wrapper-free chain is wrongly treated as a
  failure to resolve.
- [x] **Step 5:** Verify on `fx-basic`: `classifyNesting(records).method` is `'timestamp-containment'`; the two
  contained leaves (rows 3 and 4) are **inside**; the `Skill` row and the `Bash` row at `+6s` are
  **main-agent**; `unclassifiable === 1` (the `missing-timestamp` row). Confirm the union of the
  `Agent` window and its `subagent_completed` twin marks rows 3 and 4 inside **once**, not twice.
- [x] **Step 6:** Verify on `fx-bg` that the **twin's** window — not the 3 ms `Agent` row — is what
  bounds the background dispatch: the `+30s` leaf is **inside** and the `+90s` leaf is **main-agent**.
  This is the case that proves the `raw_span_name` disjunct governs the wrapper **window** and not
  merely the leaf exclusion (a `subagent_completed` row has `span_kind = other` and so was never a
  leaf); deleting the disjunct must flip the `+30s` leaf to main-agent while changing no leaf total.
- [x] **Step 7:** Count **uncovered `subagent_completed` windows** into the nesting result as
  `uncoveredCompletedWindows`, for the footer, by the exact rule in design.md §4.3 — **no pairing, no
  duration ratio, no "twin" matching**: such an interval is **uncovered** when it is not covered by the
  union of its own session's `Agent`/`Workflow` intervals, each dilated by **5 ms** at both ends
  (a foreground twin can start ~1 ms before its `Agent` row — measured start offsets `−1 … +1` ms over
  six pairs — so undilated containment misreports it; `5` is a chosen guard band above that 1 ms, not a
  threshold the data singles out, and it is pinned exactly so two implementations agree).
  **Name the field and the rendered label for what they measure. A `backgroundWindowCount` /
  `backgroundDispatchCount` name — or any label calling these "background windows" — is forbidden.** Under
  concurrent fan-out a genuinely background window can sit inside an unrelated sibling's long
  foreground interval and read as covered (**under**-count), while a foreground completion whose own
  `Agent` row is untimed contributes no wrapper interval and so reads as uncovered (**over**-count) —
  so the figure is **no bound on background dispatches in either direction**, and neither the footer,
  the label, nor any comment may call it a lower bound, an upper bound, or a minimum. The footer states
  that it can both over- and under-count, and no output asserts a number of background subagents.
  State in a comment that main-agent work concurrent with such a window is classified inside-subagent,
  an exposure delimited by the twin's window rather than by the dispatch — and that the window delimits
  *which* leaves are misclassified (containment tests `start_ts` alone), **never** how much duration
  they carry, since a leaf starting just inside it contributes its whole duration. **Assert** on
  `fx-bg` that the
  count is **1** — the fixture is frozen, so that is a real pass/fail gate — **and assert on
  `fx-guards` rows 7 that the twin starting exactly 5 ms early is COVERED while the twin starting 6 ms
  early is UNCOVERED**, which pins the dilation to `5 ≤ d < 6`. `fx-bg` alone does not suffice: its
  twin is uncovered with or without dilation, so a step that cited it as verifying the rule would be
  vacuous for the one value §4.3 calls load-bearing. **Additionally export the threshold as a named
  constant `COMPLETED_WINDOW_DILATION_MS` and assert it `=== 5` directly**, because a boundary pair
  constrains an interval and only a direct assertion pins a non-integer value inside it — §4.3 requires
  the tolerance pinned to that exact number, not to a range that happens to contain it. On the live store
  **observe and report** the count instead of asserting a value: the receiver appends continuously, so
  a pinned live number fails on correct behaviour (this rule read `2` of 8 `subagent_completed` rows
  when the plan was written and `4` of 10 within hours, unchanged rule). This is the same
  assert-on-the-fixture / observe-on-the-live-store split `proposal.md > Success criteria` item 10
  already applies to the `cd` bucket.
- [x] **Step 8:** Verify on `fx-hybrid` that `method === 'hybrid'` with
  `methodCounts.parentLinks === 4` and `methodCounts.containment === 3`; that leaves 2, 3, 4, 6 and 8
  are all **inside** — leaf 2 via links, leaf 3 via containment, leaf 4 via the **broken-chain
  fallback** to containment, leaf 6 via links **despite carrying neither a `span_id` nor a `start_ts`**,
  leaf 8 via links because the walk **stopped at wrapper `w2`** without following its dangling edge;
  that leaves 6 and 8 are **not** counted in `unclassifiable` (so `unclassifiable === 0`); that
  leaf 5 is **main-agent** by containment; and that **leaf 10 is main-agent by *parent-links*** even
  though its `start_ts` falls inside wrapper `w1` — the check that a resolved wrapper-free chain is an
  answer rather than a fallback trigger. (Row 9, the root `r1`, is neither a wrapper nor a leaf — it is
  a `tool_decision` row with an empty `duration_ms` — so it enters no total and neither method count,
  which is what keeps the two counts at 4 and 3.) This is the only check that a dropped edge falls back
  rather than defaulting to main-agent, the only check of link-eligibility and of link-over-timestamp
  precedence, and the only executable evidence for the parent-link branch at
  all: a containment-only implementation passes every other fixture in this change.

- [x] **Step 9:** Verify on `fx-guards` (rows 1–4) the two containment guards no other fixture can
  fail on: `unclassifiableBySession === 1` and `unclassifiable === 0` — the sessionless leaf is
  **main-agent** and counted under the session tally, **not** the timestamp one, and the sessionless
  wrapper contributed to no union; and the leaf starting at exactly the durationless wrapper's
  `start_ts` is **main-agent**, proving `toWrapperInterval` returned `null` rather than a zero-length
  window. Both rules are mandated by Step 2, Task 5 Step 1a, and a dedicated spec scenario each, and
  every other fixture in this change passes with either one broken.

**Deliverable:** the split, the method name the footer must print, and the
uncovered-`subagent_completed`-window count.

---

## Task 7: The six aggregations

**Files:**
- Modify: `scripts/ptp-telemetry-analyze.js`

**Interfaces:**
- Produces: `analyze(loadResult, nesting) -> report` — an object with `leafSplit`, `nestingSplit`,
  `tokensByModel`, `toolByName`, `bashByCommand`, `wrappers`, `quality`.
- **The first parameter is the whole `loadRecords` result, not just `loadResult.records`.** `quality`
  must carry the source, the files read, all four skip tallies, and both CSV-exclusion lists, and
  `bashByCommand` is omitted on `source === 'csv'` — none of which is derivable from the records array
  or from `nesting`. Passing only the records would leave those fields reachable solely through
  undeclared module state, which is how a footer field goes silently missing. `main()` passes the
  complete result through.

- [x] **Step 1:** `leafSplit` — over leaf rows: `llm.{rows,ms}`, `tool.{rows,ms}`, `totalBusyMs`
  (Σ durations), `unionMs` (`coveredExtent(mergeIntervals(all leaf intervals))`), `wallWindowMs`
  (`max(end) − min(start)`), `overlapMs`
  (`coveredExtent(intersectUnions(merge(llm intervals), merge(tool intervals)))`), and
  `idleMs` (`wallWindowMs − unionMs`). Comment each of the last two with §23.5's justification:
  overlap is an **intersection**, and `idle` subtracts a **disjoint union coverage**, so neither is
  §17.0's banned `wall − Σllm − Σtool`. Comment also **why `Σllm + Σtool − union` is rejected** — not
  because it is the banned form and not because it goes negative (it cannot), but because it measures
  **all** overlap including within-kind overlap (design.md §5).
- [x] **Step 1a:** When **no** leaf interval exists, `unionMs`, `wallWindowMs`, `overlapMs`, and
  `idleMs` are each `null` (**absent**), never `0`; `idleMs` is additionally `null` whenever either
  operand is. `totalBusyMs` remains a real figure. Never let `max`/`min` over an empty list reach the
  output as `-Infinity`, `Infinity`, or `NaN`. Record in `quality` which figures rendered absent.
- [x] **Step 2:** `nestingSplit` — `{ inside, main }`, each with `totalMs`, `llmMs`, `toolMs`, plus
  `byTool` (per `tool_name`) and `byModel` (per `model`) sub-maps. **Each sub-map covers EVERY leaf row
  in its column, not only the rows carrying its key** — an LLM row has no `tool_name` and a tool row
  has no `model`, and both bucket under the literal `(none)`, **never** merged elsewhere. That is what
  makes the invariant hold; restricting `byTool` to tool rows makes it arithmetically impossible.
  Assert in code (a thrown internal error, not silent) that each sub-map sums to its column's
  `totalMs`.
- [x] **Step 3:** `tokensByModel` — per `model` over LLM leaf rows: `rows`, `inputTokens`,
  `outputTokens`, and `costUsd` as `{ value, populatedRows }` so a model whose rows carry no cost
  renders **absent**, not `0` (§10.4 advisory A-3: Codex rows never carry cost).
- [x] **Step 4:** `toolByName` — per `tool_name` over tool leaf rows: `rows`, `timedRows`, `ms`,
  `meanMs`. Rows with an empty `duration_ms` count in `rows` but **not** in `timedRows` and not in
  `ms`, and the count of them is carried into `quality`. **`meanMs = ms / timedRows`, never
  `ms / rows`** — the latter spreads the sum over rows that contributed nothing, which is
  empty-is-zero (§10.2) through the back door. `meanMs` is `null` (absent) when `timedRows === 0`.
  The same rule applies to Step 5's mean.
- [x] **Step 5:** `bashByCommand` — leaf rows with `tool_name === 'Bash'`, keyed on the **leading
  segment head** of `bash_command.text` per §10.6's rule, **not** a whitespace token 0:
  (a) split the retained text on `&&`, `||`, `|`, `;`; (b) take each segment's first token, strip a
  directory prefix and a trailing `.exe`/`.cmd`/`.bat`/`.ps1`, lowercase; (c) the key is the first head
  **not** in `NAV_HEADS = ['cd','pushd','popd']`, falling back to the first head when all are. Define
  `NAV_HEADS` as a named constant with a comment that it is the executable copy of §23.6's set and that
  token 0 would bucket 53.8% of measured Bash rows — and 93.6% of their duration — under `cd`.
  **When `bash_command.truncated` is `true`, discard the final segment before step (b)**: it is the
  only segment the 512-character cut can have left partial, and a partial head would be reported as a
  fabricated command name such as `gi`. If no complete non-navigation head remains, bucket the row
  under the literal `(truncated command)` — never under a fragment. Count rows keyed on a navigation
  head, rows keyed `(truncated command)`, and `truncatedRows` overall into `quality`.
  An empty or absent `bash_command` buckets under `(no command text)` and is also counted.
  When `source === 'csv'`, set `bashByCommand = null` and `quality.bashOmittedReason` to the stated
  reason — *the 26-column schema never carried the command text; it is raw-only by design (§10.5)*.
- [x] **Step 6:** `wrappers` — `{ counts, totalMs, rows }` from `wrapperCounts`, plus the bimodality
  note. **Nothing here feeds any leaf figure.** When `source === 'csv'`, the
  `claude_code.subagent_completed` key count and `uncoveredCompletedWindows` are set to the literal
  **`'unavailable'`**, never `0` — the CSV carries no `raw_span_name`, so neither can be computed, and
  a `0` would assert from data that cannot support it that no such rows existed. Also set
  `quality.csvSplitBiasNote` stating the error's **direction**: the short background `Agent` interval
  survives while its long twin does not, so the inside-subagent column is **understated**.
  **`totalMs` and `rows` are also incomplete under CSV** — every `subagent_completed` wrapper is
  invisible, so both figures cover `Agent`/`Workflow` rows **only**. Set `wrappers.complete = false`
  and label them in both renderers as *known `Agent`/`Workflow` wrapper rows/time (incomplete — the
  CSV cannot identify `subagent_completed` rows)*. An unqualified `totalMs` here would confidently
  understate wrapper time in exactly the way this change exists to prevent.
- [x] **Step 7:** `quality` — source, files read, records parsed, **`skippedInterior`**,
  **`tornTrailing`**, **`skippedKinds`**, **`skippedCsvRows`** (four separate named fields, never one
  combined `skipped`),
  **`csvOnlyDirsExcluded`**, **`csvDirsNotRead`** (rendered as a bare fact — *these directories' CSV
  was not read* — never as a claim that records were omitted, since §9.7 appends the raw entry and the
  CSV row together so an unread CSV may be fully duplicated by its `raw/`), the scope statement in
  **whichever of design.md §3.1's three strengths** the evidence supports — *definite* narrowing when
  `csvOnlyDirsExcluded` is non-empty, *may be* narrowed when only a prunable epic directory has an
  unread `spans.csv` (prunable is not pruned, and an unread CSV may be duplicated by its `raw/`), and
  otherwise *nothing known or able to be excluded* — **never** upgrading the second to the first, and
  **never** triggered by `_unattributed/` alone, which §21.2 never prunes,
  nesting method (with `hybrid` / `not-applicable` and the
  **per-method leaf counts**), **which interval figures rendered absent**, **`truncatedRows`**,
  wrapper set + counts,
  **`uncoveredCompletedWindows`** (with the caveat that it can both over- and under-count background
  dispatches and bounds them in neither direction), rows with no duration, rows with no
  start, `unclassifiable`, **`unclassifiableBySession`**, `bashOmittedReason` (or `null`), **rows keyed
  on a navigation head**, **rows keyed `(truncated command)`**, **rows keyed
  `(no command text)`**, date range, session count, the posture sentence, and the
  "separate reader from `report`" sentence.
- [x] **Step 8:** Verify on `fx-basic` that `leafSplit.tool.ms === 650` and `leafSplit.llm.ms === 400`
  — i.e. the `Agent` row's `1000` and the twin's `998` are **absent** from both — and that
  `wrappers.totalMs === 1998`. Verify `nestingSplit.inside.totalMs === 800` and
  `nestingSplit.main.totalMs === 250`. Verify `bashByCommand` has a **`git`** key of `400 ms` and
  **no `cd` key** — the token-0 regression check — plus a `(no command text)` key of `50 ms`. Verify
  the sub-map invariant explicitly: `byTool` for the inside column is `Bash 400` + `(none) 400` and
  `byModel` is `claude-opus-5 400` + `(none) 400`, **both totalling 800**.
- [x] **Step 9:** Verify on `fx-notime` that `totalBusyMs === 300` while `unionMs`, `wallWindowMs`,
  `overlapMs`, and `idleMs` are all **`null`** — never `0`, never `NaN`, never `±Infinity` — that
  `quality` names them as absent, and that `skippedKinds === 1` with the future-kind envelope's
  `record` **absent** from every total.

- [x] **Step 10:** Verify on `fx-guards` (rows 5–6) the truncation rule, which no other fixture
  exercises: `bashByCommand` has a **`git`** key and **no `gi` key** — the fragment is suppressed, not
  reported as a fabricated command name — and has a **`(truncated command)`** key of `100 ms` for the
  row whose only surviving head is `cd`, with that row keyed neither `cd` nor `gi`. Confirm
  `quality.truncatedRows === 2` and that the `(truncated command)` tally is `1`. Without this an
  implementation that skips the discard-final-segment rule passes every other fixture while emitting a
  `gi` bucket.

**Deliverable:** every number the renderers print, correct on a fixture with a known answer.

---

## Task 8: The two renderers

**Files:**
- Modify: `scripts/ptp-telemetry-analyze.js`

**Interfaces:**
- Produces: `renderText(report) -> string`; `renderJson(report) -> string`.

- [x] **Step 1:** `renderText` — the six sections in order (leaf-work split; inside/outside with the
  two sub-tables; token burn by model; tool work by `tool_name`; bash-by-command; the footer), each
  under a labelled heading, with fixed-width columns and durations rendered as both `ms` and a
  human-readable `h m s`.
- [x] **Step 2:** Print the three figures of §23.5 under **three distinct labels** — *total busy
  (sum, overlaps counted more than once)*, *union of intervals (covered extent)*, *wall window
  (first start to last end)* — and never a single unlabelled "time".
- [x] **Step 3:** Print the wrapper line immediately after the leaf split, labelled *excluded from
  every figure above*, with the per-key counts.
- [x] **Step 4:** Print the footer **unconditionally** and last, every item of `quality` on its own
  line, including items whose value is `0` or `null`.
- [x] **Step 5:** Where `bashByCommand` is `null`, print the section heading followed by
  `quality.bashOmittedReason` in place of the table — so its absence never reads as "no Bash work
  happened".
- [x] **Step 6:** `renderJson` — `JSON.stringify(report, null, 2)`, with `quality` present in full.
  Assert in code that the serialised object contains a `quality` key with every footer item.
- [x] **Step 7:** Where `source === 'none'`, render the statement that no telemetry exists for this
  store **plus the full footer**, and exit `0`. Never a table of zeros. The footer's nesting method
  reads **`not-applicable`** with both method counts `0` — never `timestamp-containment`, which would
  name a method that never ran on a store with nothing to classify.
- [x] **Step 8:** Run `node scripts/ptp-telemetry-analyze.js --repo <fx-basic>` and confirm all six
  sections appear; run with `--format=json` and confirm `JSON.parse` succeeds and every `quality`
  field is present — including `skippedInterior`, `tornTrailing`, `skippedKinds`,
  `csvOnlyDirsExcluded`, `csvDirsNotRead`, `truncatedRows`, and the method counts, each rendered in
  **both** formats. Run against `fx-empty` and confirm the statement, the footer, exit `0`, and
  `quality.nestingMethod === 'not-applicable'`.

**Deliverable:** one call, six outputs, both formats, footer never suppressed.

---

## Task 9: Degradation and posture verification

**Files:**
- Verify only (no source change expected)

- [x] **Step 1:** Run against `fx-csv`. Confirm output 5 is **absent**, its reason is printed, the
  footer says `source: csv`, and the footer states that the wrapper key ran **degraded** because
  `raw_span_name` is unavailable in the CSV. Confirm the `claude_code.subagent_completed` key count and
  the uncovered `subagent_completed` window count both render **`unavailable`** and **not `0`**, and that the
  footer carries the split-bias note naming the inside-subagent column as understated.
- [x] **Step 2:** With the receiver **stopped** — so a concurrent append is not misread as an analyze
  write — capture a recursive manifest of `<repo>/openspec/telemetry` holding, for every file, its
  path, size, and **SHA-256 content hash**; run analyze against the **real** repo root; capture the
  manifest again; and confirm the two are identical — no file created, none modified, none deleted.
  **The content hash is what makes this check establish Success criterion 7's "byte-identical" claim.**
  Equal paths, sizes, and mtimes are consistent with changed content, so a metadata-only comparison
  would assert more than it verified — the exact class of over-claim this change exists to prevent.
- [x] **Step 3:** Confirm `git status --short` is unchanged by the run.
- [x] **Step 4:** `grep -n` the finished script for `wall` near `-` and confirm no
  `wall − Σllm − Σtool` form exists; confirm `overlapMs` is derived through `intersectUnions`.
- [x] **Step 5:** `grep -n "tool_class" scripts/ptp-telemetry-analyze.js` and confirm it appears
  **only** in comments explaining why it is not the wrapper key — never in a predicate.
- [x] **Step 6:** Run against the real repo root and confirm all six outputs render in one call over
  the live store, and that the wrapper counts in the footer are non-zero for `Agent`.

**Deliverable:** the degradation path, the posture, and the two prohibitions verified on real data.

---

## Task 10: SKILL.md §23 — the new analyze layer

**Files:**
- Modify: `skills/ptp-telemetry/SKILL.md` (append after §22)

- [x] **Step 1:** Append the banner heading
  `# The analyze layer (\`0039_01_telemetry-analyze-engine\`)` and `## 23. \`analyze\` — the predefined
  analysis engine`, opening with why the engine exists: the model **relays** output instead of
  re-deriving parsing and aggregation, and that token/time saving **is the requirement**.
- [x] **Step 2:** Write **§23.1 What ships, and why it is a second script** — the invocation
  `node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root> [--format=json]`, dependency-free,
  Windows Git Bash safe, inheriting the `.gitattributes` `scripts/*.js text eol=lf` pin and the
  `ptp-workflow-cache-heal` `scripts/*.js` glob **with no edit to either**; and the §10.7 argument:
  analyze consumes already-mapped records and re-derives **neither** §10.4's nor §10.6's table, so the
  single-executable-copy rule is untouched.
- [x] **Step 3:** Write **§23.2 Source selection, and the CSV degradation** — prefer every
  `<telemetry.root>/<dir>/raw/*.ndjson` (`_unattributed/` included) as the §10.5 superset; fall back to
  `spans.csv`; on fallback **OMIT** the bash-by-command table **with the reason stated**. Correct the
  premise explicitly: `spans.csv` never *dropped* `bash_command` — the 26-column schema never carried
  it; it is raw-only by design. State the **scope consequence**: because §21 prunes a reported
  **epic's** `raw/` and §21.2 never prunes `spans.csv`, one surviving raw file suppresses the CSV path
  store-wide, so for a pruned epic directory analyze's scope is the **raw-retained window**, not that
  epic's whole recorded history; the two sources are
  **not merged** (they overlap and carry no shared row key, so merging would double-count the retained
  window); and the footer names every directory excluded for holding a `spans.csv` but no `raw/`.
  "Whole store" means *not epic-scoped*, never *not retention-bounded*. **State the limit of that
  narrowing in the same breath:** §21 prunes only the epic a `report` actually ran for and §21.2 prunes
  **nothing** under `_unattributed/`, so an unreported epic's `raw/` and the whole unattributed `raw/`
  keep their complete history — §23.2 must not claim the analysed input, or its size, is
  retention-bounded in general.
- [x] **Step 4:** Write **§23.3 The wrapper set, and the exclusion invariant** — the set, the reason an
  `Agent` span's wall time is **gross** (its contained leaf sum measures 96–102% **of the wrapper's own
  duration** over six windows — state the ratio in that direction, contained-over-wrapper, since that
  is the one measured),
  that wrapper rows are excluded from **every** leaf total and reported **separately**, that `Workflow`
  is in the set because `workflows/ptp-full-apply.js` also spawns subagents, that
  `claude_code.subagent_completed` rows carry an **empty `tool_name`** and so need the second key, and
  — in its own emphasised sentence — that the key is **NEVER** `tool_class`, because `tool_class=agent`
  also holds `Skill`, which is not a wrapper. State explicitly that the `raw_span_name` disjunct earns
  its place through the wrapper **window**, not the leaf exclusion — §10.5 retains `raw_span_name` only
  on `span_kind = other` rows and §10.3 maps `subagent_completed` to `other`, so `isLeaf` already
  excluded them — so that a later editor cannot delete it as redundant. State that the twin is **not** a
  duplicate of its `Agent` row: it matches a foreground row to within 5 ms (start offsets `−1 … +1` ms,
  end offsets `−5 … −2` ms over six pairs) but carries the whole
  subagent against a background row's ~3 ms dispatch.
- [x] **Step 5:** Write **§23.4 Nesting detection, and naming the method** — timestamp containment
  inside the per-session **union** of wrapper windows, because `trace_id` / `span_id` /
  `parent_span_id` are all empty in the observed store **and** subagent rows carry the **parent's**
  `session_id`; parent links preferred **per leaf, never as a store-wide switch** (one linked record
  must not flip a partially-linked store and silently reclassify every unlinked leaf as main-agent), a
  dropped chain falling back to containment, and a mixed run reported as **`hybrid`** with per-method
  leaf counts; the method actually used
  **named in the footer**; and the two stated limits — concurrent fan-out yields a split but never a
  per-subagent attribution, and a **background** dispatch makes the split's largest known error: the
  twin contributes the subagent's whole window, so main-agent work concurrent with it is classified
  inside-subagent, an exposure delimited by the **twin's** window and **not** by the ~3 ms dispatch —
  the window delimiting *which* leaves are misclassified and never the duration they carry — with the count
  of uncovered `subagent_completed` windows reported in the footer — never a count of background
  dispatches and **no bound on one in either direction** (a sibling's long foreground window can mask a
  genuinely background one; an untimed `Agent` row makes its own foreground twin read as uncovered).
  §23.4 MUST also state the **exact** rule by which that
  count is derived — a `subagent_completed` interval **not covered** by the union of its own session's
  `Agent`/`Workflow` intervals dilated by **5 ms** at each end — together with the prohibition on
  pairing heuristics and duration ratios, and the reason for the dilation (a foreground twin can start
  ~1 ms before its `Agent` row), **and** that `5` is a chosen guard band above that measured 1 ms
  rather than a value the store singles out — every dilation from 1 ms up gives the same split — pinned
  exactly so two implementations report the same count. §23 owns the methodology, so a rule that lives only in `design.md`
  would let the script and the skill derive different counts and both look right.
- [x] **Step 6:** Write **§23.5 The arithmetic** — overlap by interval **intersection**, never
  `Σllm + Σtool − union`; `idle = wall window − union-of-intervals` **permitted** because union
  coverage is disjoint by construction; `wall − Σllm − Σtool` **still banned** and not reintroduced;
  and *total busy*, *union-of-intervals*, and *wall window* as three separately labelled figures.
  State the rejection of `Σllm + Σtool − union` **accurately**: it is *not* §17.0's banned form and it
  *cannot* go negative (a union never exceeds the durations it is built from) — it is rejected because
  it measures **all** overlap, within-kind included, and would be labelled LLM↔tool while measuring
  something else. Also state that every interval-derived figure is **absent, never `0`**, when no
  usable interval exists, and that a mean divides by timed rows rather than all rows.
- [x] **Step 7:** Write **§23.6 The six outputs** and **§23.7 The data-quality footer**. §23.6 owns
  output 5's group key: §10.6's segment split and head normalisation, keyed on the first head that is
  not a navigation no-op (`cd` / `pushd` / `popd`), with the measured reason a whitespace token 0 is
  wrong (163 of 303 Bash rows lead with `cd`) and the statement that this is not a re-derivation of
  `tool_class` — that table resolves a row to a bucket from **every** head, this one reports a single
  head verbatim as a name. The navigation set lives here and in the script, changed together. §23.7:
  the footer mandatory and never suppressed, in **both** formats, with the item list from
  `design.md` §6.6.
- [x] **Step 8:** Write **§23.8 Posture** — *creates no file, modifies no existing file, and deletes
  nothing*; no git, no branch guard, no `openspec validate`; **prunes nothing**, so §21 gains no
  exception and no second deletion point exists. State that analyze, unlike `report`, genuinely **is**
  read-only, and why `report` may never use that word.
- [x] **Step 9:** Write **§23.9 Relationship to `report`** — a **separate reader, not an exception**;
  it changes **no** figure `report` prints; the §17.4 divergence rationale is unaffected because the
  two commands share no figure.

**Deliverable:** the methodology owned in exactly one place.

---

## Task 11: SKILL.md reconciling edits to §16–§21 and the Hard rules

**Files:**
- Modify: `skills/ptp-telemetry/SKILL.md` (§16 preamble, §17.4, §19.1, §20.1, §21, Hard rules)

- [x] **Step 1:** §16 preamble — append one sentence: `report` and `analyze` are separate readers with
  separate inputs and separate postures; nothing in §16–§21 governs `analyze`, which §23 owns wholly.
- [x] **Step 2:** §17.4 — leave *"The report reads `spans.csv` and `runs.ndjson`, and never `raw/`"*
  **byte-identical** and append the cross-reference: `analyze` (§23) reads `raw/` as a **different
  command with its own input rule** — a separate reader, **not an exception** — and this rule's stated
  reason (prune-vs-`export` divergence) is unaffected because `analyze` prints no figure `report` also
  prints.
- [x] **Step 3:** §17.4's `_unattributed` clause **and** §19.1 — append that `report`'s epic-scoped
  body figures still exclude `_unattributed/`, and that `analyze` has **no per-epic figure**, so the
  failure that rule prevents cannot occur there.
- [x] **Step 4:** §20.1 — append that `analyze` deletes nothing, so `report`'s posture wording is
  unchanged and **not** weakened; the phrase "read-only" stays forbidden **for `report`**, and the
  reason (a default `report` deletes) is restated.
- [x] **Step 5:** §21 opening and §21.2's final bullet — append that pruning still happens during
  `report` and nowhere else; `analyze` reads `raw/` and prunes **no** file, adding **no second
  deletion point**.
- [x] **Step 6:** Hard rules — qualify the report-scoped bullets as **`report`'s** only **where they
  would otherwise read as layer-wide**, changing no other word of them. Check first: the never-subtract,
  derived-files-only, and write-posture bullets **already** name `report` and need **no edit**; on
  inspection the **mandatory-footer** bullet ("The §19 data-quality footer is mandatory") is the one
  that reads layer-wide. Re-verify against the live file rather than trusting this list, and edit only
  the bullets that fail the test.
- [x] **Step 7:** Hard rules — add analyze's bullets: the wrapper-exclusion invariant with its
  `tool_name` / `raw_span_name` key and the **never-`tool_class`** prohibition; the footer naming the
  nesting method; the two permitted arithmetic forms and the still-banned one; the raw-preferred source
  rule with the omit-the-bash-table degradation; and *creates nothing, modifies nothing, deletes
  nothing*.
- [x] **Step 8:** Diff `skills/ptp-telemetry/SKILL.md` and confirm **§17.1, §17.2, §17.3, §17.5, §18,
  and §19.2–§19.5 are untouched** — no figure `report` prints moves.

**Deliverable:** every existing report statement still literally true, each carrying the cross-reference.

---

## Task 12: Verification against `proposal.md > Success criteria`

**Files:**
- Verify only

- [x] **Step 1:** Criterion 1 — one Bash call over the live store renders all six outputs with no
  dependency install, on Windows Git Bash.
- [x] **Step 2:** Criterion 2 — no wrapper `duration_ms` in any leaf total; wrapper time reported
  separately with per-key counts.
- [x] **Step 3:** Criterion 3 — a `Skill` row is present in the leaf totals and in output 4.
- [x] **Step 4:** Criterion 4 — the footer renders in both formats, names the nesting method, and is
  present on a store where every item is nil.
- [x] **Step 5:** Criterion 5 — on `fx-csv` the bash table is absent with its reason printed.
- [x] **Step 6:** Criterion 6 — no `wall − Σllm − Σtool` anywhere; overlap by intersection; three
  labelled figures.
- [x] **Step 7:** Criterion 7 — the store is byte-identical after a run, evidenced by Task 9 Step 2's
  content-hash manifest rather than by path/size/mtime metadata alone.
- [x] **Step 8:** Criterion 8 — §17.4, §19.1, §20.1, §21 read literally true and each carries the
  cross-reference.
- [x] **Step 9:** Criterion 9 — `npx -y openspec validate 0039_01_telemetry-analyze-engine --strict`
  passes.
- [x] **Step 10:** Criterion 10 — the **pass/fail** assertion is on the fixture: `cd repo && git
  status` keys under `git` and no `cd` key exists in `fx-basic`'s table. Separately **observe** (do not
  assert) the live store's table and report whether a `cd` bucket appears — a navigation-only command
  legitimately produces one, so this is a diagnostic, not a gate.
- [x] **Step 11:** Confirm **no** edit landed in `commands/telemetry.md`, `README.md`,
  `.gitattributes`, `skills/ptp-workflow-cache-heal/SKILL.md`, or `scripts/ptp-otel-sink.js` — those
  are `0039_02`'s or are already glob-covered.

**Deliverable:** every success criterion in `proposal.md` observed, not assumed.
