# Bash command capture in the ptp OTLP sink — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Populate `bash_command.text` in the raw NDJSON telemetry store for every Bash tool row
**emitted with `OTEL_LOG_TOOL_DETAILS` set** (after `setup` + restart, the normal case), so Bash
`tool_class` sub-bucketing (`git` / `build_test` / `search`) works. Not unconditional: a session on a
pre-eighth-key block still records an empty command, and a rung-3 head-token fallback records only
the first token — both documented degradations, neither a failure of this goal.

**Architecture:** Two independent defects, both required. (1) *Emission* — Claude Code emits no
command-bearing attribute at all unless `OTEL_LOG_TOOL_DETAILS` is truthy, and ptp's `setup` block
never set it; add it as the eighth key. (2) *Extraction* — the command arrives **JSON-stringified**
inside the flat attribute `tool_parameters` (field `full_command`), not as a flat scalar, so the
sink's flat-key lookup at line 615 can never match; replace it with a defensive four-source
resolution chain.

**Tech Stack:** Node.js (CommonJS, no build step, no dependencies), OTLP `http/json`, OpenSpec.

## Global Constraints

- **No test framework exists in this repo.** There is no `package.json`, no test runner, and no
  existing test file. Do **not** add one. Tests are throwaway Node scripts run from the scratchpad
  directory against the module's existing exports; they are **not** committed.
- **Do not commit.** The user's standing instruction is that nothing is committed without an
  explicit request. Every "commit" step in the generic skill template is replaced by "leave staged
  for review". Do not run `git commit`.
- **House style:** the file uses **zero** `??` and **zero** `?.` operators across its 2,974 lines.
  Use explicit `if` chains and `Object.prototype.hasOwnProperty.call`. Match surrounding comment
  density — this file comments the *why*, heavily.
- **Telemetry is fire-and-forget:** spec — "Telemetry writes are fire-and-forget and never fail a
  ptp command." No new code path may throw. `JSON.parse` must be wrapped.
- **The raw store is append-only and immutable.** No backfill, no rewriting of existing lines.
- **Edit the repo file** `scripts/ptp-otel-sink.js`. The cached copy under
  `~/.claude/plugins/cache/ptp/ptp/<version>/scripts/` is what actually executes at runtime and was
  verified byte-identical (modulo CRLF); it refreshes on plugin update. Task 4's live verification
  must therefore run against the **cached** copy.
- **Single-source rule:** spec — "Changing the skill's table and changing the executable
  implementation SHALL be treated as a single change." Task 3 is not optional.
- Truncation limit stays `BASH_COMMAND_MAX` = 512. Classification examines only retained text.

---

## File Structure

| File | Responsibility | Action |
|---|---|---|
| `scripts/ptp-otel-sink.js` | The receiver. Adds `jsonAttrField()` helper; rewrites the command resolution in `projectSource()`; adds the eighth key to `setupPlan()`'s `desired`. | Modify (3 sites) |
| `skills/ptp-telemetry/SKILL.md` | Normative mapping table §10.4, the `setup` key block §13.2, and §13.3's merge-semantics key count. (§22.3's "exactly seven" is the **Codex consent record** — not this block, and not touched.) | Modify (3 sites) |
| `README.md` | User-facing `setup` walkthrough key list. | Modify (1 site) |
| `openspec/changes/0037_01_otel-sink-bash-command-attr/specs/telemetry/spec.md` | Spec deltas — two MODIFIED requirements. | Create |

No new source file. The helper belongs beside `firstDefined` in the existing OTLP-flatten section
because it is the same kind of thing: an attribute reader.

---

## Task 1: `jsonAttrField` — read a field out of a JSON-stringified attribute

**Files:**
- Modify: `scripts/ptp-otel-sink.js` — insert after `firstDefined` (currently ends line 465)
- Test: `<scratchpad>/t1.js` (throwaway, not committed)

**Interfaces:**
- Consumes: `isPlainObject` (already defined in the file)
- Produces: `jsonAttrField(map, attrKey, fields) -> string | undefined`. Returns the first field in
  `fields` whose value in the parsed payload is a **non-empty string**. Returns `undefined` for:
  a missing/non-string/empty attribute, unparseable JSON, a parsed value that is not a plain object
  (including arrays and `null`), and a payload where no requested field is a non-empty string.
  **Never throws.** Task 2 consumes it.

- [ ] **Step 1: Write the failing test**

Create `<scratchpad>/t1.js`:

```js
const path = require('path');
const sink = require('E:/git/AlmogMaayan/ptp/scripts/ptp-otel-sink.js'.replace(/\//g, path.sep));
const { jsonAttrField } = sink;
let fails = 0;
function eq(label, actual, expected) {
  const ok = actual === expected;
  if (!ok) fails++;
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + label + ' -> ' + JSON.stringify(actual));
}
const real = '{"bash_command":"git","full_command":"git status --porcelain","description":"d"}';

eq('full_command from real payload', jsonAttrField({ tool_parameters: real }, 'tool_parameters', ['full_command']), 'git status --porcelain');
eq('head token from real payload', jsonAttrField({ tool_parameters: real }, 'tool_parameters', ['bash_command']), 'git');
eq('first present field wins', jsonAttrField({ p: '{"b":"x"}' }, 'p', ['a', 'b']), 'x');
eq('attribute absent', jsonAttrField({}, 'tool_parameters', ['full_command']), undefined);
eq('attribute empty string', jsonAttrField({ p: '' }, 'p', ['a']), undefined);
eq('attribute not a string', jsonAttrField({ p: 42 }, 'p', ['a']), undefined);
eq('unparseable json', jsonAttrField({ p: '{not json' }, 'p', ['a']), undefined);
eq('parsed value is array', jsonAttrField({ p: '["a"]' }, 'p', ['a']), undefined);
eq('parsed value is null', jsonAttrField({ p: 'null' }, 'p', ['a']), undefined);
eq('parsed value is scalar', jsonAttrField({ p: '"str"' }, 'p', ['a']), undefined);
eq('field missing', jsonAttrField({ p: '{"b":"x"}' }, 'p', ['a']), undefined);
eq('field empty string', jsonAttrField({ p: '{"a":""}' }, 'p', ['a']), undefined);
eq('field not a string', jsonAttrField({ p: '{"a":42}' }, 'p', ['a']), undefined);
eq('prototype key not reachable', jsonAttrField({ p: '{}' }, 'p', ['constructor']), undefined);

console.log(fails === 0 ? '\nALL PASS' : '\n' + fails + ' FAILURES');
process.exitCode = fails === 0 ? 0 : 1;
```

The last case matters: `obj['constructor']` on a plain object returns a **function**, not a string,
so the `typeof v === 'string'` guard is what makes prototype keys unreachable. Keep that guard.

- [ ] **Step 2: Run test to verify it fails**

Run: `node <scratchpad>/t1.js`
Expected: FAIL — `TypeError: jsonAttrField is not a function` (not yet defined or exported).

- [ ] **Step 3: Write minimal implementation**

Insert immediately after `firstDefined` in `scripts/ptp-otel-sink.js`:

```js
/**
 * Read one field out of a JSON-stringified attribute payload.
 *
 * Claude Code carries a tool's inputs as a JSON **string** in a single flat attribute, not as flat
 * scalar attributes — so `firstDefined`, which does a literal flat property lookup on the flattened map,
 * can never reach them however many key names it is given. Measured against Claude Code 2.1.220:
 * `tool_parameters` = `{"bash_command":"git","full_command":"git status --porcelain",…}`.
 *
 * Parsing is defensive by contract, not by taste: §12's "telemetry writes are fire-and-forget and
 * never fail a ptp command" means a malformed payload from a future CLI version may cost this one
 * record its command text and NOTHING else. Every failure — absent attribute, non-string attribute,
 * unparseable JSON, a parsed value that is not a plain object, a field that is absent or not a
 * non-empty string — yields `undefined` so the caller falls through to its next source. It never
 * throws.
 *
 * `isPlainObject` rather than `typeof === 'object'`: `typeof [] === 'object'` and
 * `typeof null === 'object'`, and the same trap is already guarded this way at `handleBatch` and in
 * the raw-store reader. The `typeof v === 'string'` field guard also keeps `Object.prototype` names
 * (`constructor`, `toString`) from resolving to a function.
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

Then add `jsonAttrField` to the `module.exports` object at the end of the file, on the first line
alongside `deriveToolClass`:

```js
  CSV_COLUMNS, deriveToolClass, jsonAttrField, projectSource, flattenTraces, flattenLogs,
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node <scratchpad>/t1.js`
Expected: `ALL PASS`, exit 0.

- [ ] **Step 5: Stage for review (do NOT commit)**

```bash
git -C E:/git/AlmogMaayan/ptp add scripts/ptp-otel-sink.js
```

---

## Task 2: Resolve the command from the real attribute shape

**Files:**
- Modify: `scripts/ptp-otel-sink.js:615` (the `const command = …` line inside `projectSource`)
- Test: `<scratchpad>/t2.js` (throwaway, not committed)

**Interfaces:**
- Consumes: `jsonAttrField` from Task 1; `firstDefined`, `retainCommand`, `deriveToolClass` (existing)
- Produces: no new export. `projectSource(source).record.bash_command.text` is now populated for
  Bash rows, and `.record.tool_class` derives from the full command text.

**Do not touch line 613.** `rec.tool_name = str(firstDefined(attrs, ['tool_name', 'tool.name']))` is
**correct** — `tool_name` is a genuine flat attribute, it populates in the live capture and in all
58 Bash rows of the reported store. It does not share line 615's defect. Verified, no change.

- [ ] **Step 1: Write the failing test**

Create `<scratchpad>/t2.js`. It drives the **real captured OTLP log body** through the module's
existing `flattenLogs` export — the same entry point the receiver uses — so this is an integration
test of the actual wire format, not a mock.

```js
const path = require('path');
const sink = require('E:/git/AlmogMaayan/ptp/scripts/ptp-otel-sink.js'.replace(/\//g, path.sep));
let fails = 0;
function eq(label, actual, expected) {
  const ok = actual === expected;
  if (!ok) fails++;
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + label + ' -> ' + JSON.stringify(actual));
}
const attr = (k, s) => ({ key: k, value: { stringValue: s } });
function logBody(attrs) {
  return { resourceLogs: [{ resource: { attributes: [attr('service.name', 'claude-code')] },
    scopeLogs: [{ logRecords: [{ timeUnixNano: '1769000000000000000', attributes: attrs }] }] }] };
}
const params = '{"bash_command":"cd","full_command":"cd . && git status --porcelain","description":"d"}';

// 1. tool_parameters.full_command is used, and tool_class derives from the FULL text.
let r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_decision'), attr('tool_name', 'Bash'), attr('tool_parameters', params),
]))[0];
eq('full command retained', r.extras.bash_command.text, 'cd . && git status --porcelain');
eq('tool_class from full text', r.record.tool_class, 'git');

// 2. tool_input.command is the fallback when tool_parameters is absent.
r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_result'), attr('tool_name', 'Bash'),
  attr('tool_input', '{"command":"npm test"}'),
]))[0];
eq('tool_input fallback', r.extras.bash_command.text, 'npm test');
eq('tool_class build_test', r.record.tool_class, 'build_test');

// 3. Head-token fallback when only bash_command is present.
r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_decision'), attr('tool_name', 'Bash'),
  attr('tool_parameters', '{"bash_command":"rg"}'),
]))[0];
eq('head-token fallback', r.extras.bash_command.text, 'rg');
eq('tool_class search', r.record.tool_class, 'search');

// 4. Legacy flat key still works — no regression.
r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_decision'), attr('tool_name', 'Bash'), attr('command', 'git log'),
]))[0];
eq('legacy flat key', r.extras.bash_command.text, 'git log');

// 5. Precedence: full_command beats tool_input beats legacy.
r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_result'), attr('tool_name', 'Bash'), attr('tool_parameters', params),
  attr('tool_input', '{"command":"WRONG"}'), attr('command', 'WRONG'),
]))[0];
eq('precedence', r.extras.bash_command.text, 'cd . && git status --porcelain');

// 5b. The REST of the chain, pairwise — case 5 alone only proves rung 1 wins. Success criterion 3
// claims the WHOLE order ("full_command beats tool_input.command beats the head token beats the
// legacy flat keys"), so each adjacent pair needs its own case or the claim is untested.
r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_result'), attr('tool_name', 'Bash'),
  attr('tool_parameters', '{"bash_command":"cd"}'),          // rung 3 present, rung 1 absent
  attr('tool_input', '{"command":"git status --porcelain"}'), // rung 2
  attr('command', 'WRONG'),                                   // rung 4
]))[0];
eq('precedence 2 over 3 and 4', r.extras.bash_command.text, 'git status --porcelain');

r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_decision'), attr('tool_name', 'Bash'),
  attr('tool_parameters', '{"bash_command":"git"}'),          // rung 3
  attr('command', 'WRONG'),                                   // rung 4
]))[0];
eq('precedence 3 over 4', r.extras.bash_command.text, 'git');
eq('head token still buckets', r.record.tool_class, 'git');

// 6. Malformed payload does not throw; degrades to empty (today's behavior).
r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_decision'), attr('tool_name', 'Bash'), attr('tool_parameters', '{oops'),
]))[0];
eq('malformed degrades', r.extras.bash_command.text, '');

// 6b. Malformed payload FALLS THROOUGH rather than terminating the chain. Case 6 has no
// lower-priority source, so on its own it cannot distinguish "fell through to nothing" from
// "stopped at the malformed rung" — which is exactly the spec's non-throwing fall-through rule.
r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_result'), attr('tool_name', 'Bash'),
  attr('tool_parameters', '{oops'),
  attr('tool_input', '{"command":"git status --porcelain"}'),
]))[0];
eq('malformed falls through to rung 2', r.extras.bash_command.text, 'git status --porcelain');

r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_decision'), attr('tool_name', 'Bash'),
  attr('tool_parameters', '[1,2,3]'),   // parses, but is an array — isPlainObject must reject it
  attr('command', 'git log'),
]))[0];
eq('array payload falls through to rung 4', r.extras.bash_command.text, 'git log');

// 7. Non-Bash rows still retain nothing.
r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_decision'), attr('tool_name', 'Read'), attr('tool_parameters', params),
]))[0];
eq('non-Bash unretained', r.extras.bash_command, null);
eq('non-Bash tool_class', r.record.tool_class, 'read');

// 8. CR/LF normalization and 512-char truncation still apply.
const long = 'git ' + 'x'.repeat(600);
r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_decision'), attr('tool_name', 'Bash'),
  attr('tool_parameters', JSON.stringify({ full_command: 'git a\nb' })),
]))[0];
eq('CRLF normalized', r.extras.bash_command.text, 'git a b');
r = sink.flattenLogs(logBody([
  attr('event.name', 'tool_decision'), attr('tool_name', 'Bash'),
  attr('tool_parameters', JSON.stringify({ full_command: long })),
]))[0];
eq('truncated length', r.extras.bash_command.text.length, 512);
eq('truncation flagged', r.extras.bash_command.truncated, true);

console.log(fails === 0 ? '\nALL PASS' : '\n' + fails + ' FAILURES');
process.exitCode = fails === 0 ? 0 : 1;
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node <scratchpad>/t2.js`
Expected: FAIL. Cases 1, 2, 3, 5, 5b (both), 6b (both), and both case-8 assertions fail with `""` (or a thrown
`TypeError` on `.length`) because line 615 still reads flat keys only. Cases 4, 6, 7 already pass —
that is the point: they are the non-regression guards.

- [ ] **Step 3: Write minimal implementation**

Replace line 615 (the single `const command = …` statement) with:

```js
  // The Bash command text is NOT a flat attribute. Claude Code carries it JSON-stringified inside
  // `tool_parameters` (on BOTH `tool_decision` and `tool_result`) and inside `tool_input`
  // (`tool_result` only) — and emits NEITHER unless `OTEL_LOG_TOOL_DETAILS` is truthy, which is why
  // §13.2's block writes it. Measured against Claude Code 2.1.220 with a captured live payload; the
  // four flat keys below were read for the life of this file and never once matched, which is why
  // every `bash_command.text` written before this change is empty.
  //
  // MIND THE NAME COLLISION: the payload's own `bash_command` field is the command's FIRST TOKEN
  // only ("cd" for `cd . && git status`), NOT this record's `bash_command` extra. Reading it would
  // silently defeat §10.6's ordered sub-rules, which split on `&&`/`||`/`;`/`|` and need the whole
  // line. `full_command` is the whole line and is therefore preferred; the head token is kept only
  // as a third-choice degradation, since a `git` or `rg` head still buys the right bucket.
  let command = jsonAttrField(attrs, 'tool_parameters', ['full_command']);
  if (command === undefined) command = jsonAttrField(attrs, 'tool_input', ['command']);
  if (command === undefined) command = jsonAttrField(attrs, 'tool_parameters', ['bash_command']);
  // Retained last, not removed: an emitter that does supply a flat key still works, and nothing
  // that reads today can regress.
  if (command === undefined) command = firstDefined(attrs, ['command', 'tool.command', 'tool_input.command', 'bash.command']);
```

Lines 616-617 are unchanged — `retainCommand`, the `tool_name === 'Bash'` guard, and
`deriveToolClass` all keep their current behavior.

- [ ] **Step 4: Run test to verify it passes**

Run: `node <scratchpad>/t2.js`
Expected: `ALL PASS`, exit 0.

- [ ] **Step 5: Re-run Task 1's test for regression**

Run: `node <scratchpad>/t1.js`
Expected: `ALL PASS`.

- [ ] **Step 6: Stage for review (do NOT commit)**

```bash
git -C E:/git/AlmogMaayan/ptp add scripts/ptp-otel-sink.js
```

---

## Task 3: The eighth `setup` key, and the documentation the single-source rule obliges

**Files:**
- Modify: `scripts/ptp-otel-sink.js` — the `desired` object in `setupPlan()` (~line 2334)
- Modify: `skills/ptp-telemetry/SKILL.md` — §10.4 mapping row, §13.2 key block, **§13.3 merge-semantics
  key count** (Steps 3b/3c/3d). §22.3's "exactly seven" is the Codex consent record — not touched.
- Modify: `README.md` — the `setup` walkthrough's "seven-key" phrasing (Step 3e); it enumerates no keys
- Test: `<scratchpad>/t3.js` (throwaway, not committed)

**Interfaces:**
- Consumes: nothing new.
- Produces: `setupPlan()`'s `env_diff` now carries an eighth entry, `OTEL_LOG_TOOL_DETAILS = "1"`.
  No writer change is needed — the diff renderer iterates `Object.keys(desired)` and `setupApply`
  assigns only `plan.env_diff`'s keys, so the key flows through the existing confirm-first path.

This is one task, not three: the spec states the mapping table "SHALL be defined in exactly one
file" and that changing the skill's table and the executable implementation "SHALL be treated as a
single change." Splitting them would produce a reviewable state where the two disagree.

- [ ] **Step 1: Write the failing test**

Create `<scratchpad>/t3.js`. `setupPlan` is not exported, so drive the CLI subcommand that wraps it.

```js
const { execFileSync } = require('child_process');
const repo = 'E:/git/AlmogMaayan/ptp';
const out = execFileSync('node', [repo + '/scripts/ptp-otel-sink.js', 'setup-plan'],
  { cwd: repo, encoding: 'utf8' });
const plan = JSON.parse(out);
const diff = plan.env_diff || [];
const keys = diff.map((d) => d.key);
let fails = 0;
function ok(label, cond, extra) {
  if (!cond) fails++;
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + label + (extra === undefined ? '' : ' -> ' + extra));
}
ok('eight keys', keys.length === 8, keys.length + ': ' + keys.join(','));
ok('OTEL_LOG_TOOL_DETAILS present', keys.indexOf('OTEL_LOG_TOOL_DETAILS') !== -1);
const row = diff.filter((d) => d.key === 'OTEL_LOG_TOOL_DETAILS')[0];
ok('value is "1"', Boolean(row) && row.new === '1', row && row.new);
ok('credential still redacted', diff.filter((d) => d.key === 'OTEL_EXPORTER_OTLP_HEADERS')[0].value_redacted === true);
console.log(fails === 0 ? '\nALL PASS' : '\n' + fails + ' FAILURES');
process.exitCode = fails === 0 ? 0 : 1;
```

If `setup-plan` returns `{"action":"refused",…}` rather than a plan (for example because
`.claude/settings.local.json` is tracked in this repo, or git cannot answer), the test cannot run
here. In that case record the refusal reason and verify the key by reading the `desired` object
directly instead — do **not** alter repo git state to make the test run.

- [ ] **Step 2: Run test to verify it fails**

Run: `node <scratchpad>/t3.js`
Expected: FAIL — `seven keys` (7), `OTEL_LOG_TOOL_DETAILS present` fails.

- [ ] **Step 3a: Add the key to `setupPlan`**

In the `desired` object, after the two exporter keys:

```js
    OTEL_LOGS_EXPORTER: 'otlp',
    OTEL_TRACES_EXPORTER: 'otlp',
    // The eighth key, added on MEASURED evidence exactly as the two exporter keys above were.
    // Without it Claude Code emits neither `tool_parameters` nor `tool_input` on any tool event, so
    // §10.4's Bash command text is not merely unread but ABSENT FROM THE WIRE — every
    // `bash_command.text` in the store was empty for this reason, and no sink-side change alone can
    // populate it. Paired control runs against 2.1.220 confirmed both directions.
    // Non-gating, like the delay and the two exporter keys: its absence costs one raw-only field,
    // not emission, so the auto-start preamble's gate stays exactly FOUR keys.
    // Scope note: this turns on tool PARAMETERS only. `OTEL_LOG_USER_PROMPTS`,
    // `OTEL_LOG_TOOL_CONTENT`, and `OTEL_LOG_RAW_API_BODIES` remain deliberately unset.
    OTEL_LOG_TOOL_DETAILS: '1',
```

Also update the `hasOwnProperty` comment immediately below `env_diff` if it says "the seven managed
keys" — it must read "the eight managed keys".

- [ ] **Step 3b: Update SKILL.md §10.4**

Replace the mapping row:

```
| the Bash command text (raw-only) | attribute `command`, else `tool.command`, `tool_input.command`, `bash.command` |
```

with:

```
| the Bash command text (raw-only) | the JSON payload in attribute `tool_parameters`, field `full_command`; else the JSON payload in `tool_input`, field `command`; else `tool_parameters`'s `bash_command` field (the command's **first token only** — a degraded last resort, not a synonym for this record's `bash_command` extra); else the flat attributes `command`, `tool.command`, `tool_input.command`, `bash.command`. The first two are **JSON strings**, not flat scalars, and are emitted **only when `OTEL_LOG_TOOL_DETAILS` is set** (§13.2) — without that key the text is absent from the wire and every Bash row's retained command is empty |
```

- [ ] **Step 3c: Update SKILL.md §13.2**

Retitle `### 13.2 The block — exactly seven keys` to `### 13.2 The block — exactly eight keys`, add
the row `| `OTEL_LOG_TOOL_DETAILS` | `"1"` |` to the table, and add after the existing "Why seven
and not the five" paragraph:

```markdown
**Why eight and not seven.** `OTEL_LOG_TOOL_DETAILS` was added on **measured evidence**, in the same
way and for the same class of reason as the two exporter keys. With the seven-key block in force,
Claude Code 2.1.220 emits **no** `tool_parameters` and **no** `tool_input` attribute on any tool
event — so §10.4's Bash command text is not merely unread by the sink, it never reaches it. Paired
control runs (identical but for this one key) confirmed both directions. The visible cost of its
absence was a store in which **every** `bash_command.text` was empty and **every** Bash row
classified `other`, silently emptying the `git` / `build_test` / `search` buckets §10.6 exists to
produce — a seven-key block that looks complete, passes every gate, and records a column of blanks.

It is **non-gating**, like the delay and the two exporter keys: its absence costs one raw-only field,
not emission, so the auto-start preamble's gate stays exactly **four** keys. A user whose block
predates this key keeps collecting spans and simply keeps getting an empty command — re-running
`setup` and restarting is the whole remedy.

**Scope, stated because it is a privacy decision and not a formatting one.** This key makes Claude
Code emit tool *parameters*, which for `Bash` is the full command line — and a command line can
carry a secret in an argument. That is why it is written through the same confirm-first diff as the
credential and never silently. It does **not** enable `OTEL_LOG_USER_PROMPTS`,
`OTEL_LOG_TOOL_CONTENT`, or `OTEL_LOG_RAW_API_BODIES`, which stay unset; the store remains
loopback-only, per-repository, and gitignored.
```

- [ ] **Step 3d: Update SKILL.md §13.3**

§13.3 ("Merge semantics") opens `Touch **only those seven keys**.` — change to **eight**. This is the
skill's statement of the same count the spec delta restates as "replace only these eight keys inside
`env`", so leaving it at seven contradicts the delta directly.

Do **not** touch §22.3's "**The managed keys — exactly seven**": that counts the **Codex consent
record's** seven keys and is unrelated to the telemetry `env` block.

- [ ] **Step 3e: Update README.md**

The `/ptp:telemetry setup` walkthrough does **not** enumerate the keys individually. It reads "It
renders the exact **seven-key** `env` block …" followed by a "(Seven, not five: …)" parenthetical.
Change both counts to eight and extend the parenthetical with a one-clause note that
`OTEL_LOG_TOOL_DETAILS` is what makes the Bash command text available for `tool_class` bucketing —
without it the CLI emits no tool-parameter attribute at all.

Locate with: `grep -n "seven-key\|Seven, not five" README.md` — the earlier
`OTEL_BSP_SCHEDULE_DELAY` mention is in the `status` section, not this walkthrough.

- [ ] **Step 4: Run test to verify it passes**

Run: `node <scratchpad>/t3.js`
Expected: `ALL PASS` (or the recorded-refusal path from Step 1).

- [ ] **Step 5: Verify no stale count survives**

Run: `grep -rn "seven-key\|seven keys\|seven managed\|exactly seven\|Seven, not five" README.md skills/ scripts/`

Expected: **exactly one match** — `skills/ptp-telemetry/SKILL.md` §22.3's "**The managed keys —
exactly seven**", which counts the **Codex consent record's** seven keys and is correct as-is.

The narrower `"seven keys\|exactly seven"` pattern is not usable for this sweep in either direction:
it misses the three real stale sites, phrased `seven-key` (README), `Seven, not five` (README's
parenthetical), and `seven managed keys` (the sink comment) — while still matching §22.3, so "no
matches" would be unsatisfiable. Any match other than §22.3 is a site this task missed.

- [ ] **Step 6: Stage for review (do NOT commit)**

```bash
git -C E:/git/AlmogMaayan/ptp add scripts/ptp-otel-sink.js skills/ptp-telemetry/SKILL.md README.md
```

---

## Task 4: Live end-to-end verification against a fresh Bash tool call

**Files:**
- Create: `<scratchpad>/verify-live.js` (throwaway, not committed)
- Read-only: the telemetry raw store

This is the task's actual success criterion. Unit tests prove the parser; only this proves the
whole pipe.

**Run against the CACHED copy**, which is what executes at runtime. Either copy the modified file
into `~/.claude/plugins/cache/ptp/ptp/<version>/scripts/ptp-otel-sink.js` for the duration of the
check, or bump/reinstall the plugin. Note the cache is CRLF-sensitive — the
`ptp-workflow-cache-heal` step exists for this.

- [ ] **Step 1: Put the eight-key env in force**

Run `/ptp:telemetry setup` in the target repo and confirm the diff (it will show the single new
`OTEL_LOG_TOOL_DETAILS` line), **then restart Claude Code** — an `env` block takes effect only at
process start. Confirm with: `node -e "console.log(process.env.OTEL_LOG_TOOL_DETAILS)"` inside the
restarted session, which must print `1`.

- [ ] **Step 2: Snapshot the raw store, then start the receiver and emit a real Bash call**

**Order matters — take the snapshot FIRST.** Every assertion in Steps 3 and 4 is defined relative to
it, so a snapshot taken after the call proves nothing. Record every raw file's byte length **and**
its SHA-256:

```bash
node -e "const fs=require('fs'),c=require('crypto'),d=process.argv[1];const o={};for(const f of fs.readdirSync(d).filter(x=>x.endsWith('.ndjson'))){const b=fs.readFileSync(d+'/'+f);o[f]={len:b.length,sha:c.createHash('sha256').update(b).digest('hex')};}fs.writeFileSync(process.argv[2],JSON.stringify(o));" "<telemetry.root>/<epic>/raw" "<scratchpad>/snapshot.json"
```

(Step 3's `verify-live.js` reads the `len` field to scope itself to newly appended bytes; Step 4 uses
the `sha` field.)

Then run `/ptp:telemetry start`, then run a Bash tool call whose **head token classifies differently
from the whole line** — this is the assertion that distinguishes the correct fix from the
head-token-only one:

```
cd . && git status --porcelain
```

Head token is `cd` (→ `other`); the full line contains `git` (→ `git`).

- [ ] **Step 3: Assert on the newly appended raw record**

Create `<scratchpad>/verify-live.js`:

```js
const fs = require('fs');
// NOTE the two different shapes — do not "correct" `o.record.bash_command` to `o.extras...`.
// In memory `flattenLogs` yields `{ record, extras }`, so t2.js reads `r.extras.bash_command`.
// On DISK `appendRawEntry` persists `record: Object.assign({}, record, extras)` — the extras are
// MERGED IN — so a raw NDJSON line carries `bash_command` under `record`, which is what this reads.
const dir = process.argv[2]; // <telemetry.root>/<epic>/raw  or  _unattributed/raw
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ndjson')).sort();
const rows = [];
// Only lines appended since the Step-2 snapshot count. `snapshot.json` maps filename -> byte length
// as recorded BEFORE the live Bash call (see Step 2), so a pre-existing row can never satisfy this.
const snap = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
for (const f of files) {
  // `.len` — the snapshot entry is `{len, sha}`, and passing the OBJECT to `slice` coerces to NaN,
  // which silently reads from byte 0 and re-admits every historical row this scoping exists to exclude.
  const prior = Object.prototype.hasOwnProperty.call(snap, f) ? snap[f].len : 0;
  const buf = fs.readFileSync(dir + '/' + f);
  for (const line of buf.slice(prior).toString('utf8').split('\n')) {
    if (!line.trim()) continue;
    let o; try { o = JSON.parse(line); } catch (_) { continue; }
    const r = o && o.record;
    if (r && r.tool_name === 'Bash') rows.push(r);
  }
}
// EXACT equality, not a substring match, and scoped to lines appended AFTER the snapshot taken in
// Step 2 — a substring search over the whole store can be satisfied by an unrelated longer command
// that merely contains this one, which would pass without the fresh call ever having been captured.
const EXPECT = 'cd . && git status --porcelain';
const hit = rows.filter((r) => r.bash_command && r.bash_command.text === EXPECT);
console.log('Bash rows total: ' + rows.length);
console.log('rows with non-empty command: ' + rows.filter((r) => r.bash_command && r.bash_command.text).length);
console.log('matching rows: ' + hit.length);
for (const r of hit) console.log('  text=' + JSON.stringify(r.bash_command.text) + ' tool_class=' + r.tool_class);
const pass = hit.length > 0 && hit.every((r) => r.tool_class === 'git');
console.log(pass ? '\nLIVE VERIFY PASS' : '\nLIVE VERIFY FAIL');
process.exitCode = pass ? 0 : 1;
```

Run: `node <scratchpad>/verify-live.js "<telemetry.root>/<epic>/raw" "<scratchpad>/snapshot.json"`

Expected:
- at least one **newly appended** row with `bash_command.text === "cd . && git status --porcelain"`
  (exact equality, asserted by the script — not merely printed)
- every such row's `tool_class === "git"`
- `LIVE VERIFY PASS`

The Step-2 snapshot, taken **before** the live call, is what makes this a real assertion rather than
a search of the whole store.

- [ ] **Step 4: Confirm no backfill and no rewriting**

Expected: rows written **before** this change still show `bash_command.text === ""` and
`tool_class === "other"`. The `rows with non-empty command` count is greater than zero but well
below `Bash rows total`.

The store is gitignored, so `git status` cannot answer this. **Byte size is not sufficient either** —
equal size does not prove byte identity, and the active file can be rewritten while also growing.
Compare against the Step-2 snapshot instead:

- every raw file **other than** the active day's: current SHA-256 equals the snapshot's SHA-256
  (byte-identical, not merely same-length);
- the active day's file: its first `snapshot[f].len` bytes are **byte-identical** to the snapshot
  (so nothing already written was rewritten) and its length has only **grown**.

The checker must walk the **union** of snapshotted and currently-present files — iterating the
snapshot alone would silently ignore a file created after it — and must **enforce** the "at most one
file grew" expectation rather than merely printing it, or it proves less than criterion 7 claims:

```bash
node -e "const fs=require('fs'),c=require('crypto'),d=process.argv[1],s=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const now=fs.readdirSync(d).filter(x=>x.endsWith('.ndjson'));const all=new Set([...Object.keys(s),...now]);let bad=0,grew=[];for(const f of all){const had=Object.prototype.hasOwnProperty.call(s,f),is=now.includes(f);if(had&&!is){console.log('DELETED: '+f);bad++;continue;}if(!had){console.log('NEW FILE: '+f);grew.push(f);continue;}const b=fs.readFileSync(d+'/'+f);if(b.length<s[f].len){console.log('TRUNCATED: '+f);bad++;continue;}if(c.createHash('sha256').update(b.slice(0,s[f].len)).digest('hex')!==s[f].sha){console.log('REWRITTEN: '+f);bad++;}else if(b.length>s[f].len){console.log('appended-only: '+f+' +'+(b.length-s[f].len)+'B');grew.push(f);}else{console.log('unchanged: '+f);}}if(grew.length>1){console.log('MORE THAN ONE FILE GREW: '+grew.join(', '));bad++;}console.log(bad?'APPEND-ONLY FAIL':'APPEND-ONLY PASS');process.exitCode=bad?1:0;" "<telemetry.root>/<epic>/raw" "<scratchpad>/snapshot.json"
```

Expected: `APPEND-ONLY PASS`, with **exactly one** file reported `appended-only` (the active day's)
and every other file `unchanged`. A `NEW FILE` line is legitimate only if the run crossed UTC
midnight — it still counts toward the one-file-grew limit, so investigate rather than waive it.

That establishes the bytes did not change. Criterion 7 also requires the old rows still **read back**
empty / `other`, which unchanged bytes alone do not show and which `verify-live.js` cannot show
either — it deliberately reads only the post-snapshot slice. Parse the **pre-snapshot prefix**:

```bash
node -e "const fs=require('fs'),d=process.argv[1],s=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));let n=0,bad=0;for(const f of Object.keys(s)){for(const line of fs.readFileSync(d+'/'+f).slice(0,s[f].len).toString('utf8').split('\n')){if(!line.trim())continue;let o;try{o=JSON.parse(line);}catch(_){continue;}const r=o&&o.record;if(!r||r.tool_name!=='Bash')continue;n++;const t=r.bash_command&&r.bash_command.text?r.bash_command.text:'';if(t!==''||r.tool_class!=='other'){console.log('CHANGED OLD ROW: '+JSON.stringify(t)+' '+r.tool_class);bad++;}}}console.log('pre-change Bash rows: '+n);console.log(n>0&&!bad?'NO-BACKFILL PASS':'NO-BACKFILL FAIL');process.exitCode=(n>0&&!bad)?0:1;" "<telemetry.root>/<epic>/raw" "<scratchpad>/snapshot.json"
```

Expected: `NO-BACKFILL PASS` with a **non-zero** pre-change Bash row count — zero would mean the
check vacuously passed over an empty store and proves nothing. Together the two commands demonstrate
proposal success criterion 7.

- [ ] **Step 5: Stop the receiver and restore the cache**

Run `/ptp:telemetry stop`. If the cached script was hand-patched in Step 0, restore it.

- [ ] **Step 6: Record the result in the change folder**

Append the observed `text` / `tool_class` values to `tasks.md`'s verification task so the evidence
lives with the change.

---

## Rollback

Every change is additive and confined to three tracked **implementation and documentation** files
plus one settings key. (The spec-delta file under `openspec/changes/…` has no row below because it is
a planning artifact carried by `openspec archive` rather than something a rollback reverts — and in
this repo it is not even tracked: `.gitignore` ignores `/openspec/` wholesale, so `git checkout --`
would not touch it in any case.)

| To undo | How |
|---|---|
| The sink change (Tasks 1-2) | `git checkout -- scripts/ptp-otel-sink.js`. The store is untouched by a revert: records already written keep whatever they had, since the raw store is append-only either way. |
| The docs (Task 3) | `git checkout -- skills/ptp-telemetry/SKILL.md README.md` |
| The eighth env key | Remove `OTEL_LOG_TOOL_DETAILS` from `<repo>/.claude/settings.local.json`'s `env` block and restart. Claude Code then stops emitting `tool_parameters`, and new rows return to an empty `bash_command` — the pre-change behavior exactly. |
| Partial rollback | The two halves are independent. Reverting only the env key leaves a correct parser with nothing to parse (harmless, `undefined` → `''`). Reverting only the sink leaves the attribute on the wire and unread (harmless). Neither half can throw or fail a ptp command in isolation. |

No migration, no data change, nothing to un-write.

---

## Self-Review

**1. Spec coverage.** Brainstorm §5.1 → Tasks 1-2. §5.2 → Task 3a. §5.3 → Tasks 3b-3d. §5.4 → the
spec-delta file, which is **already authored** as part of the OpenSpec change artifacts and listed in
File Structure — so there is no task that creates it. Its *verification* is `tasks.md` Task 7, which
runs strict validation **and** the baseline-fidelity check strict validation cannot do: OpenSpec
replaces a MODIFIED requirement wholesale, so anything dropped from the restatement is deleted from
the spec). §7 verification → Task 4 (all three levels: unit,
live end-to-end, non-regression). Risks 2, 3, 4, 7 → Task 1/2 test cases. Risks 1, 5, 6 → Task 3's
documentation text and the proposal. No gap found.

**2. Placeholder scan.** No TBD/TODO. Every code step carries literal code. Every test step carries
the full test source and the exact expected output. The one conditional branch (Task 3 Step 1's
`refused` path) states exactly what to do instead rather than deferring.

**3. Type consistency.** `jsonAttrField(map, attrKey, fields)` is defined in Task 1 and called with
that exact 3-arg shape four times in Task 2. `isPlainObject`, `firstDefined`, `retainCommand`,
`deriveToolClass`, `BASH_COMMAND_MAX` all pre-exist and are referenced by their real names, verified
against the file. `extras.bash_command` is `{ text, truncated }` or `null`, matching §10.5 and used
consistently in Tasks 2 and 4. The export list edit in Task 1 matches the real `module.exports`
line.

**Fixed inline during review:** the initial draft used `??` for the resolution chain; the file
contains zero `??` and zero `?.`, so it was rewritten as an explicit `if` chain and recorded as a
Global Constraint.
