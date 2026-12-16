# Brainstorm — 0037_01 `bash_command.text` is empty for every Bash row

**Mode:** AUTONOMOUS. No clarifying questions were put to the user; every question that would
normally have been asked is recorded under [Assumptions](#assumptions) with the answer taken and the
evidence behind it.

**Date:** 2026-07-29
**Change id:** `0037_01_otel-sink-bash-command-attr`
**Target file:** `E:\git\AlmogMaayan\ptp\scripts\ptp-otel-sink.js` (the cached copy at
`C:\Users\maaya\.claude\plugins\cache\ptp\ptp\0.2.12\scripts\ptp-otel-sink.js` was verified
byte-identical modulo line endings, so the repo file is the single source to edit).

---

## 1. The reported symptom

Every raw NDJSON record in the ptp telemetry store carries `bash_command: { "text": "",
"truncated": false }` for Bash rows, and `tool_class` for those rows is always `other` — so the
`git` / `build_test` / `search` sub-buckets that `tool_class` exists to produce never populate.

Confirmed by direct measurement over the reported store
(`E:\git\git37\Four75.Smw-UpsendSandbox\openspec\telemetry\_unattributed\raw\*.ndjson`):

| Measurement | Value |
|---|---|
| Records in `20260729.ndjson` | 265 |
| Records with `tool_name === 'Bash'` | 58 |
| Records with a non-empty `bash_command.text` | **0** |
| `tool_result` events across both days | 1194 |
| `tool_decision` events across both days | 1196 |

A representative Bash record as stored today:

```json
{
  "tool_name": "Bash",
  "tool_class": "other",
  "bash_command": { "text": "", "truncated": false },
  "raw_span_name": "claude_code.tool_decision",
  "service_name": "claude-code"
}
```

`tool_name` is populated. `bash_command.text` is not. That asymmetry is the whole shape of the bug
and it immediately answers one of the two questions the task posed.

---

## 2. The code under suspicion

`scripts/ptp-otel-sink.js`, inside `projectSource()`:

```js
613  rec.tool_name = str(firstDefined(attrs, ['tool_name', 'tool.name']));
614
615  const command = firstDefined(attrs, ['command', 'tool.command', 'tool_input.command', 'bash.command']);
616  const retained = rec.tool_name === 'Bash' ? retainCommand(command === undefined ? '' : command) : null;
617  rec.tool_class = deriveToolClass(rec.tool_name, retained ? retained.text : '');
```

`attrs` is the **flat** map built by `attrsToMap()` from the OTLP `attributes` array (each entry
`{key, value:{stringValue|intValue|…}}`), merged over the resource attributes. `firstDefined` does a
literal own-key lookup — no nesting, no JSON parsing. So line 615 can only ever succeed if Claude Code
emits a top-level attribute literally named `command`, `tool.command`, `tool_input.command`, or
`bash.command`.

**Line 613 is fine.** `tool_name` is a real flat attribute and it demonstrably populates. There is no
shape mismatch there. Question answered: only line 615 is wrong.

---

## 3. Investigation — what Claude Code actually emits

This was **not** inferred from documentation. Two independent lines of evidence were gathered.

### 3a. Static evidence — the shipped Claude Code bundle

Claude Code 2.1.220 ships as a single compiled executable
(`C:\Users\maaya\.local\share\claude\versions\2.1.220`, PE32+, 265 MB) with the JS bundle embedded as
readable strings. Grepping it located the exact emitter.

The tool-parameter builder:

```js
function Wqr(e, t, r, n) {
  let o = {};
  if (!yg()) { /* mcp fields only */ return o; }
  let i = e === ri && t !== null && typeof t === "object" && "command" in t && typeof t.command === "string";
  if (i) {
    let c = t, u = c.command.trim().split(/\s+/);
    if (o.bash_command = u[0] || "", o.full_command = c.command, c.timeout !== void 0) o.timeout = c.timeout;
    if (c.description !== void 0) o.description = c.description;
    if ("dangerouslyDisableSandbox" in c) o.dangerouslyDisableSandbox = c.dangerouslyDisableSandbox;
  }
  …
}
```

And the emission sites, which **JSON-stringify** that object into a single flat attribute:

```js
// tool_decision
{ decision, source, tool_name: ua(n.name), tool_use_id: a, …Object.keys(m).length > 0 && { tool_parameters: Ie(m) } }

// tool_result (success and failure branches both)
{ tool_name, tool_use_id, success: "true", duration_ms: String(ne),
  …Object.keys(z).length > 0 && { tool_parameters: Ie(z) }, …j && { tool_input: j }, … }
```

And the gate:

```js
function yg() { return Z.OTEL_LOG_TOOL_DETAILS }   // Pe.bool()
function Yt(e){ … return ["1","true","yes","on"].includes(String(e).toLowerCase().trim()) }
```

Three facts fall straight out:

1. The carrier is a **stringified JSON payload** in the flat attribute `tool_parameters`, not a flat
   scalar attribute. No amount of adding key names to line 615's list could ever have worked.
2. Inside that payload, `bash_command` is **only the first whitespace token** of the command
   (`"git"`), and `full_command` is the whole command string. The key whose *name* matches ptp's raw
   field is the wrong one to read.
3. `tool_parameters` is emitted **only when `OTEL_LOG_TOOL_DETAILS` is truthy**. ptp's `setup` block
   does not set it.

### 3b. Live evidence — a real captured OTLP payload

A throwaway HTTP server was pointed at by a headless Claude Code run, so the bytes below are the real
wire format, captured today, not a reconstruction.

- Dump server: `scratchpad/dump-otlp.js` (writes every POST body verbatim)
- Run A (treatment): `OTEL_LOG_TOOL_DETAILS=1` set, plus the standard enable/exporter/endpoint vars
- Run B (control): byte-identical **except** `OTEL_LOG_TOOL_DETAILS` unset
- Both runs: `claude -p "Run exactly this bash command and then reply DONE: git status --porcelain"
  --allowedTools Bash --model haiku`

**Run A — `claude_code.tool_decision`:**

```json
{
  "event.name": "tool_decision",
  "decision": "accept",
  "source": "config",
  "tool_name": "Bash",
  "tool_use_id": "toolu_01P4UT1fYWywNYtCheu7GEqD",
  "tool_source": "builtin",
  "tool_parameters": "{\"bash_command\":\"git\",\"full_command\":\"git status --porcelain\",\"description\":\"Check git status with porcelain output\"}"
}
```

**Run A — `claude_code.tool_result`:**

```json
{
  "event.name": "tool_result",
  "tool_name": "Bash",
  "success": "false",
  "duration_ms": "1226",
  "error_type": "ShellError",
  "tool_parameters": "{\"bash_command\":\"git\",\"full_command\":\"git status --porcelain\",\"description\":\"Check git status with porcelain output\"}",
  "tool_input": "{\"command\":\"git status --porcelain\",\"description\":\"Check git status with porcelain output\"}",
  "tool_input_size_bytes": "91"
}
```

**Run B (control) — both events:** `tool_parameters` **undefined**, `tool_input` **undefined**.

Preserved at
`…\scratchpad\evidence-toolresult-with-flag.json` and `…\scratchpad\evidence-toolresult-without-flag.json`.

### 3c. What the evidence settles

| Question | Answer | How settled |
|---|---|---|
| Is there a flat `command` attribute? | **No.** None of line 615's four keys exists on any signal. | live capture |
| What carries the command text? | `tool_parameters`, a **JSON string**; field `full_command`. | live capture + bundle |
| Does `bash_command` inside the payload hold the full command? | **No** — first token only (`"git"`). Name collision with ptp's own raw field. | bundle source + live capture |
| Which events carry it? | `tool_decision` **and** `tool_result`. | live capture |
| Is there a second carrier? | Yes: `tool_input` (JSON string with a `command` field), on `tool_result` **only**. | live capture |
| Is `tool_name` extraction (line 613) broken too? | **No.** Flat `tool_name` is correct and populates today. | store + live capture |
| Why is the field empty *today*? | Two independent causes, both must be fixed. | control run |

**The root cause is two-layered, and this is the finding that changes the shape of the fix.** Even a
perfectly-written parser at line 615 would still store an empty string today, because with ptp's
current seven-key `setup` block Claude Code **emits no command-bearing attribute at all**. The sink
cannot extract what was never sent. Run B proves this directly.

So the change is:

- **Emission fix** — `/ptp:telemetry setup` must write an eighth key, `OTEL_LOG_TOOL_DETAILS = "1"`.
- **Extraction fix** — the sink must parse `tool_parameters` (and fall back to `tool_input`) instead
  of looking up flat scalar keys.

This is not a scope expansion away from the request; it is the request's own success criterion
("verified against a fresh live Bash tool call") being unreachable with only half of it.

There is an exact precedent in this codebase for the emission half. SKILL.md §13.2 already carries a
section titled *"Why seven and not the five the change was planned around"*, recording that the two
exporter-selection keys were added **on measured evidence** after a five-key block was found to emit
nothing. This change is the same discovery one layer down, and should be written the same way.

---

## 4. Approaches considered

### Option A — parse `tool_parameters`, prefer `full_command`; add the eighth env key *(recommended)*

Replace the flat lookup with a small helper that reads the `tool_parameters` attribute, `JSON.parse`s
it defensively, and takes `full_command`. Fall back, in order, to `tool_input`'s `command`, then to
`tool_parameters.bash_command` (head token — degraded but still enough for the `git` bucket), then to
the four legacy flat keys (kept so a future or third-party emitter using a plain attribute still
works, and so nothing that works today can regress). Separately, add
`OTEL_LOG_TOOL_DETAILS: '1'` to `setup`'s `desired` block.

- **Pros:** reads the field the emitter actually populates with the full text; preserves the
  ordered `git` → `build_test` → `search` classification the spec mandates, which needs the whole
  command (`git grep`, `npm test`) and not just its head; degrades in three documented steps rather
  than to empty; strictly additive — no key that works today stops working.
- **Cons:** introduces JSON parsing into the projection path, which must not be allowed to throw
  (telemetry is fire-and-forget and must never fail the command it instruments); the eighth env key
  means users must re-run `setup` and restart before the fix takes visible effect.
- **Cost:** ~25 lines in one file, plus the doc/spec surface the single-source rule obliges.

### Option B — read `tool_parameters.bash_command` only, no `full_command`

Parse the same payload but take the `bash_command` field, on the reasoning that its name matches
ptp's raw field name and `deriveToolClass` only ever looks at segment heads anyway.

- **Pros:** marginally smaller; naturally short so truncation never trips.
- **Cons:** **wrong, and quietly so.** `bash_command` is the first token of the *whole* command line,
  so a compound command `npm ci && npm test` yields `"npm"` and every segment after the first `&&`
  is lost — exactly the input `bashSegmentHeads()` was written to split. `git grep foo` and
  `rg foo` would still classify, but `cd x && git status` would not. It also throws away the
  human-readable text that spec §19 (top-N sinks keyed on `tool_name` + command prefix) depends on,
  permanently, since the raw store is append-only. Rejected.

### Option C — sink-only fix, leave the `setup` block at seven keys

Ship only the parser and document that a user who wants command text must set
`OTEL_LOG_TOOL_DETAILS` by hand.

- **Pros:** smallest diff; touches no Claude Code setting, so it dodges the confirm-first
  machinery entirely; arguably more conservative about what ptp writes into a user's settings.
- **Cons:** **does not fix the reported bug for anybody.** Run B is the proof: with the shipped
  seven-key block the attribute is absent, so the new parser finds nothing and stores the same empty
  string. It would ship a change whose verification step cannot pass. It also recreates precisely the
  failure mode SKILL.md §13.2 already warns about — "a block that looks complete, passes every gate,
  starts a receiver, and records zero rows." Rejected as a standalone, though its privacy instinct is
  real and is answered in §6 below.

### Option D — backfill the existing ~3,900 raw records

Re-derive `bash_command` for records already written.

- **Rejected, and out of scope by explicit instruction.** Also impossible on the merits: the raw
  store never captured the command text, so there is nothing to re-derive *from*. And the raw store
  is normatively append-only and immutable (spec: "written only by the receiver"). Old rows keep an
  empty `bash_command` and `tool_class=other` forever; that is correct and expected.

**Chosen: Option A.**

---

## 5. Design

### 5.1 Extraction — one new helper plus a rewritten line 615

A single helper alongside `firstDefined`, in the OTLP-flatten section:

```js
/**
 * Read one field out of a JSON-stringified attribute payload.
 * Claude Code carries a tool's inputs as a JSON STRING in a flat attribute, not as flat scalars,
 * so `firstDefined` alone can never reach them. Parsing is defensive by contract: telemetry is
 * fire-and-forget (spec: writes never fail a ptp command), so an unparseable or unexpectedly-shaped
 * payload yields `undefined` and the caller falls through to the next source. It never throws.
 */
function jsonAttrField(map, attrKey, fields) {
  const raw = map[attrKey];
  if (typeof raw !== 'string' || raw === '') return undefined;
  let obj = null;
  try { obj = JSON.parse(raw); } catch (_) { return undefined; }
  if (!isPlainObject(obj)) return undefined;
  for (const f of fields) {
    const v = obj[f];
    if (typeof v === 'string' && v !== '') return v;
  }
  return undefined;
}
```

`isPlainObject` already exists in the file and is used for exactly this class of guard elsewhere
(`handleBatch`, the raw-store reader) — reusing it keeps the array-is-an-object trap closed here too.

Line 615 becomes an ordered four-source resolution:

```js
// The command text is NOT a flat attribute. Claude Code carries it JSON-stringified inside
// `tool_parameters` (both `tool_decision` and `tool_result`) and `tool_input` (`tool_result` only),
// and emits NEITHER unless `OTEL_LOG_TOOL_DETAILS` is truthy — which is why `setup` now writes it.
// NOTE the name collision: the payload's own `bash_command` field is only the command's FIRST
// TOKEN, not this record's `bash_command` extra. `full_command` is the whole line and is preferred.
let command = jsonAttrField(attrs, 'tool_parameters', ['full_command']);
if (command === undefined) command = jsonAttrField(attrs, 'tool_input', ['command']);
if (command === undefined) command = jsonAttrField(attrs, 'tool_parameters', ['bash_command']);
if (command === undefined) command = firstDefined(attrs, ['command', 'tool.command', 'tool_input.command', 'bash.command']);
```

Written as an explicit `if` chain rather than with `??`: the file uses **neither** `??` nor `?.`
anywhere in its 2,974 lines (verified — zero occurrences of each), preferring
`Object.prototype.hasOwnProperty.call` and `Object.assign` throughout. Matching that house style
keeps the diff stylistically invisible and sidesteps the runtime-version question entirely.

Order and why:

1. `tool_parameters.full_command` — the full text, present on **both** `tool_decision` and
   `tool_result`, so it covers the widest set of rows.
2. `tool_input.command` — also full text, but `tool_result` only; a genuine second source for the
   case where the payload shape shifts.
3. `tool_parameters.bash_command` — head token only. Degraded, but a `git`/`rg` head still buys the
   right bucket, which beats `other`.
4. The four legacy flat keys — retained so nothing that works today can regress, and so a
   non-Claude emitter using a plain attribute is still read.

Each step tests `=== undefined` rather than falsiness, so "not found" is the only thing that
advances the chain.

Everything downstream is untouched. `retainCommand()` still normalizes CR/LF and truncates at 512
(`BASH_COMMAND_MAX`), `deriveToolClass()` still applies the ordered `git` → `build_test` → `search` →
`other` rules over `bashSegmentHeads()`, and the `tool_name === 'Bash'` guard still scopes retention
to Bash rows. Non-Bash rows continue to store `bash_command: null`.

### 5.2 Emission — the eighth `setup` key

In `setupPlan()`'s `desired` object:

```js
OTEL_LOG_TOOL_DETAILS: '1',
```

It flows automatically through the existing machinery: the diff renderer iterates `Object.keys(desired)`,
and `setupApply` assigns only `plan.env_diff`'s keys. No new writer code, no new confirmation path.
The key is **non-gating** — it does not join the four-key auto-start preamble gate, which stays
exactly four, for the same reason the two exporter keys don't: its absence costs one raw field, not
emission.

`Yt()` accepts `1`/`true`/`yes`/`on`; `'1'` matches the shipped style of
`CLAUDE_CODE_ENABLE_TELEMETRY`.

### 5.3 Documentation surface — obliged, not optional

The spec states the OTel-attribute→column mapping table is defined in exactly one file and that
"changing the skill's table and changing the executable implementation SHALL be treated as a single
change." So this change necessarily also touches:

- `skills/ptp-telemetry/SKILL.md` §10.4 — the mapping row currently reading
  *"the Bash command text (raw-only) | attribute `command`, else `tool.command`, `tool_input.command`,
  `bash.command`"* becomes the four-source order above, with the `OTEL_LOG_TOOL_DETAILS` dependency
  stated.
- `skills/ptp-telemetry/SKILL.md` §13.2 — "exactly seven keys" → eight, with a *"why eight and not
  seven"* paragraph carrying the measured evidence, mirroring the existing "why seven and not five".
- `README.md` — the `setup` walkthrough where the block is enumerated.

### 5.4 Spec deltas

Two requirements in `openspec/specs/telemetry/spec.md` are modified:

- **"tool_class makes search distinguishable from builds and tests"** — names the normative source of
  the Bash command text and the env dependency, so the existing "the Bash command prefix SHALL be
  preserved in the raw NDJSON record" clause becomes satisfiable.
- **"A confirm-first setup command is the single exception to the never-write-a-setting rule"** —
  seven keys → eight, with the eighth's non-gating status and the "re-run setup, then restart"
  remedy stated.

---

## 6. Risks and edge cases

| # | Risk | Handling |
|---|---|---|
| 1 | **Privacy.** `OTEL_LOG_TOOL_DETAILS=1` makes Claude Code emit full Bash command lines, which can embed secrets (`curl -H "Authorization: …"`, `psql "postgres://user:pw@…"`). | Bounded, and worth stating rather than glossing. The store is loopback-only (`127.0.0.1`), lives under the repo's own gitignored telemetry root, and `setup` is confirm-first and renders its diff — the user sees the key before it is written. But the diff line must be *legible as a privacy decision*, not slipped in as an eighth row, and the trade-off belongs in the proposal. It does **not** enable `OTEL_LOG_USER_PROMPTS`, `OTEL_LOG_TOOL_CONTENT`, or `OTEL_LOG_RAW_API_BODIES`, which stay unset. |
| 2 | `JSON.parse` throwing inside the projection path would break the receiver's batch handling. | `jsonAttrField` is total: try/catch, type guards on both the input string and the parsed result, `undefined` on every failure. Explicitly unit-tested against malformed, array, null, and wrong-typed payloads. |
| 3 | Truncation at 512 chars silently changes a classification. | Unchanged behavior — `retainCommand` already truncates and flags, and `deriveToolClass` already examines **only** the retained text, exactly as the spec requires. No new exposure. |
| 4 | Name collision: the payload field `bash_command` is *not* ptp's raw field `bash_command`. | Genuinely confusing and a live trap for the next reader. Called out in a code comment at the resolution site and in the SKILL §10.4 row. Preferring `full_command` is what makes the collision harmless. |
| 5 | Users on the existing seven-key block see no change until they re-run `setup` **and restart** Claude Code. | Inherent to `env` blocks and already the documented behavior of `setup` ("takes effect at process start"). Stated in the proposal and in the SKILL §13.2 paragraph. |
| 6 | `status` will not flag a missing `OTEL_LOG_TOOL_DETAILS`. | Deliberate, and a documented non-goal. The spec's status requirement says its reported set "SHALL be enumerated once … so no reader assembles a different list from a different requirement"; adding a line from a different requirement would violate that, and restating that ~200-line requirement is disproportionate here. Remedy is re-running `setup`. Recorded as a candidate follow-up. |
| 7 | Older Claude Code versions may not emit `tool_parameters`. | Verified present in 2.1.220, the installed version. The four legacy flat keys remain last in the chain, and an absent attribute yields the same empty string stored today — no regression, no throw. |
| 8 | The cached plugin copy at `…/cache/ptp/ptp/0.2.12/scripts/` is what actually runs. | Verified identical to the repo file today. The repo file is the source of truth; the cache refreshes on plugin update. Live verification must therefore be run against the built/cached copy, which the plan's verification step accounts for. |

---

## 7. Verification

The success criterion is a **fresh live Bash tool call**, not a unit test alone.

1. **Unit-level** — exercise `jsonAttrField` + the resolution chain against the two captured payloads
   in `scratchpad/evidence-*.json` and against malformed input.
2. **End-to-end, live** — after re-running `setup` (or exporting the eight keys by hand) and
   restarting, start the receiver, run a Bash call with a compound command such as
   `cd . && git status --porcelain`, stop the receiver, and assert on the newly appended raw record:
   - `bash_command.text === "cd . && git status --porcelain"`
   - `tool_class === "git"` (proving the ordered sub-rules ran over the **full** text, not the head
     token — the head is `cd`, which classifies `other`; this single assertion is what distinguishes
     Option A from Option B in the shipped artifact)
3. **Non-regression** — records written before the change still read back with empty
   `bash_command.text`; no raw line is rewritten.

---

## 8. Assumptions

Recorded because AUTONOMOUS mode asked no questions. Each is the answer taken plus why.

1. **The emission fix is in scope.** The task named line 615, but the control run proves a sink-only
   change cannot satisfy the task's own "verified against a fresh live Bash tool call" criterion.
   Treated as completing the request, not redirecting it. *Flag for reviewer.*
2. **`OTEL_LOG_TOOL_DETAILS=1` is an acceptable default** for a confirm-first, loopback-only,
   per-repository, gitignored telemetry opt-in. The user still sees and confirms the diff. If a
   reviewer disagrees, the fallback is to keep the sink fix and document the key as manual — which
   makes the change inert by default and should be an explicit decision, not a silent one.
3. **`full_command` is preferred over `bash_command`.** Required by the ordered classification rules
   the spec mandates; see Option B.
4. **No `status` preflight line for the new key** (risk 6).
5. **No backfill** — instructed, and impossible on the merits (Option D).
6. **Repo file is the edit target**, cache verified identical.
7. **Spec deltas are required** rather than skippable-as-internal-bugfix: the change alters the
   normatively-enumerated `setup` key set and the single-source attribute mapping table. Both are
   spec'd capabilities, so the "purely internal bugfix" escape does not apply.
8. ~~Node ≥14 for `??`~~ — **resolved during self-review, no longer an assumption.** The file
   contains zero `??` and zero `?.`; the resolution chain is written as explicit `if` statements to
   match, so no runtime-version question arises.

---

## 9. Evidence index

| Artifact | Path |
|---|---|
| Dump server | `…\scratchpad\dump-otlp.js` |
| Run A (`OTEL_LOG_TOOL_DETAILS=1`) capture | `…\scratchpad\dumpA\` |
| Run B (control, key unset) capture | `…\scratchpad\dumpB\` |
| Preserved `tool_result` — with flag | `…\scratchpad\evidence-toolresult-with-flag.json` |
| Preserved `tool_result` — without flag | `…\scratchpad\evidence-toolresult-without-flag.json` |
| Reported store measured | `E:\git\git37\Four75.Smw-UpsendSandbox\openspec\telemetry\_unattributed\raw\*.ndjson` |
| Claude Code bundle grepped | `C:\Users\maaya\.local\share\claude\versions\2.1.220` |

Scratchpad root:
`C:\Users\maaya\AppData\Local\Temp\claude\E--git-AlmogMaayan-ptp\a1d64af6-8048-49e3-a538-9c4910ee6290\scratchpad`
(session-scoped and not durable — the captured payloads are reproduced inline in §3b so this document
stands alone).
