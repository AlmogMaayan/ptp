# Tasks — 0032_07_raw-record-service-name

**Goal:** persist the OTel resource attribute `service.name` as a third raw-only field on the telemetry
raw record, so `0032_06_codex-telemetry`'s blocking prerequisite BP-1 is satisfied.

**Architecture:** `scripts/ptp-otel-sink.js`'s `flattenTraces` / `flattenLogs` already compute the OTLP
resource attribute map (`resAttrs`) before merging it into the per-record attribute map. This change
passes that map through to `projectSource` **unmerged**, and `projectSource` adds one key,
`service_name`, to the `extras` object it already returns. `appendRawEntry` persists `extras` verbatim,
so no serialization code changes.

**Tech stack:** Node.js (CommonJS, no dependencies, no test framework in this repo — verification is a
scripted harness against the module's existing exports).

## Global constraints

- `spans.csv` stays **exactly the 26 documented columns**. `CSV_COLUMNS` is not touched.
- The raw extras stay an **enumerated closed set**: exactly three, never an open list.
- `RECORD_SCHEMA_VERSION` stays `1` — this is an additive raw-only field, not a breaking column change.
- Persistence only. No routing, no attribution change, no `cli` derivation, no consumer wiring —
  `0032_06_codex-telemetry` owns all of that.
- Do not modify any file under `openspec/changes/0032_01…/`, `0032_02…/`, `0032_04…/`, `0032_05…/`, or
  `0032_06…/`.
- Never commit. This repo's rule: no `git commit` without an explicit request.

---

## 1. Persist the discriminator in the receiver

**Files:**
- Modify: `scripts/ptp-otel-sink.js:376-379` (the `projectSource` doc comment)
- Modify: `scripts/ptp-otel-sink.js:380-382` (`projectSource` preamble)
- Modify: `scripts/ptp-otel-sink.js:458-461` (the `extras` object)
- Modify: `scripts/ptp-otel-sink.js:472-481` (`flattenTraces` call site)
- Modify: `scripts/ptp-otel-sink.js:502-511` (`flattenLogs` call site)

**Interfaces:**
- Consumes: `attrsToMap` (existing), `stripLineBreaks` via the local `str` helper (existing),
  `source.attrs` (existing).
- Produces: `projectSource(source)` gains an **optional** `source.resourceAttrs` map, and its returned
  `extras` gains a third key `service_name` (string, `''` when absent). `0032_06_codex-telemetry` reads
  that key off the raw record; nothing in this change reads it.

- [x] 1.1 Read `scripts/ptp-otel-sink.js` lines 369-516 in full before editing, so the edit lands against
  the shipped text rather than against this plan's excerpt of it. Confirm the three anchors are present:
  the `extras` object with exactly `bash_command` and `raw_span_name`; `flattenTraces` computing
  `const resAttrs = attrsToMap((rs.resource && rs.resource.attributes) || {});`; and `flattenLogs`
  computing the same from `rl.resource`.

- [x] 1.2 Write the failing verification harness **first**, at
  `<scratchpad>/verify-service-name.js` (a scratch file, **not** committed to the repo and **not** added
  under `scripts/`), with this exact content:

```js
const assert = require('assert');
const sink = require('E:/git/AlmogMaayan/ptp/scripts/ptp-otel-sink.js');

const kv = (k, v) => ({ key: k, value: { stringValue: v } });
const resource = (name) => ({ attributes: name === null ? [] : [kv('service.name', name)] });

const traceBody = (name, extraSpanAttrs = []) => ({
  resourceSpans: [{
    resource: resource(name),
    scopeSpans: [{
      spans: [{
        name: 'shell_command',
        traceId: 'aa', spanId: 'bb',
        startTimeUnixNano: '1000000', endTimeUnixNano: '2000000',
        attributes: [kv('tool_name', 'shell_command'), ...extraSpanAttrs],
        status: {},
      }],
    }],
  }],
});

const logBody = (name, extraLogAttrs = []) => ({
  resourceLogs: [{
    resource: resource(name),
    scopeLogs: [{
      logRecords: [{
        timeUnixNano: '2000000',
        attributes: [kv('event.name', 'codex.tool_result'), ...extraLogAttrs],
      }],
    }],
  }],
});

// 1. Codex-originated records carry the discriminator, on both signals.
assert.strictEqual(sink.flattenTraces(traceBody('codex_exec'))[0].extras.service_name, 'codex_exec');
assert.strictEqual(sink.flattenLogs(logBody('codex_exec'))[0].extras.service_name, 'codex_exec');

// 2. Claude-originated records carry their own value — the discriminator is a value, not a presence test.
assert.strictEqual(sink.flattenTraces(traceBody('claude-code'))[0].extras.service_name, 'claude-code');
assert.strictEqual(sink.flattenLogs(logBody('claude-code'))[0].extras.service_name, 'claude-code');

// 3. A resource with no service.name yields the empty string, never undefined.
assert.strictEqual(sink.flattenTraces(traceBody(null))[0].extras.service_name, '');
assert.strictEqual(sink.flattenLogs(logBody(null))[0].extras.service_name, '');

// 4. A record-level attribute of the same name does NOT shadow the resource attribute.
assert.strictEqual(
  sink.flattenTraces(traceBody('codex_exec', [kv('service.name', 'spoofed')]))[0].extras.service_name,
  'codex_exec');
assert.strictEqual(
  sink.flattenLogs(logBody('codex_exec', [kv('service.name', 'spoofed')]))[0].extras.service_name,
  'codex_exec');

// 5. The extras stay an enumerated closed set of exactly three.
assert.deepStrictEqual(
  Object.keys(sink.flattenTraces(traceBody('codex_exec'))[0].extras).sort(),
  ['bash_command', 'raw_span_name', 'service_name']);

// 6. The CSV projection is untouched: exactly 26 columns, and no service_name among them.
assert.strictEqual(sink.CSV_COLUMNS.length, 26);
assert.ok(!sink.CSV_COLUMNS.includes('service_name'));

// 7. The existing extras still behave exactly as before.
const t = sink.flattenTraces(traceBody('codex_exec'))[0];
assert.strictEqual(t.extras.raw_span_name, 'shell_command'); // span_kind === 'other'
assert.strictEqual(t.extras.bash_command, null);             // tool_name !== 'Bash'
assert.strictEqual(t.record.schema_version, 1);              // no schema bump

console.log('OK — all service_name persistence checks passed');
```

- [x] 1.3 Run it and confirm it **fails** before any source edit:
  `node <scratchpad>/verify-service-name.js`
  Expected: an `AssertionError` on check 1 (`undefined !== 'codex_exec'`), proving the field is dropped
  today exactly as BP-1 records.

- [x] 1.3b Capture the **pre-change export baseline** task 3.4 compares against. This must happen **now**,
  while the tree is still unmodified — once tasks 1.4-1.8 land there is no pre-change receiver left to
  run it on. Build the scratch legacy-store fixture exactly as task 3.4 describes (one hand-written raw
  line in the pre-change shape, with **no** `service_name` key), point `telemetry.root` at it, run
  `node scripts/ptp-otel-sink.js export`, and copy the resulting `spans.csv` to
  `<scratchpad>/baseline-spans.csv`. Keep both the fixture and the baseline for task 3.4; do not delete
  them with the harness in task 3.8.

- [x] 1.4 Replace the `projectSource` doc comment with:

```js
/**
 * Project one span/event onto the 26 record fields plus the three raw-only extras.
 * `source` is `{ rawName, traceId, spanId, parentSpanId, startMs, endMs, attrs, resourceAttrs, status }`.
 * `resourceAttrs` is the OTLP **resource** attribute map on its own, deliberately unmerged: `service.name`
 * is a resource-level attribute and is persisted from that scope, so a span- or log-level attribute of
 * the same name cannot shadow the origin discriminator. It is optional — an absent map yields `''`.
 */
```

- [x] 1.5 In `projectSource`, immediately after `const attrs = source.attrs || {};`, add:

```js
  const resourceAttrs = source.resourceAttrs || {};
```

- [x] 1.6 Extend the `extras` object to exactly three keys:

```js
  const extras = {
    bash_command: retained,
    raw_span_name: rec.span_kind === 'other' ? str(source.rawName) : '',
    // §10.5's third extra: the OTel resource attribute `service.name`, persisted as received so a later
    // consumer can tell a Codex-originated record (`codex_exec`) from a Claude-originated one
    // (`claude-code`) without reading the derived `cli` column. Empty when the resource supplies none.
    // `str()` is deliberate and not incidental: it is the same CR/LF-stripping coercion every other
    // field uses, so the entry stays one physical line. It is the ONLY transformation applied — do not
    // trim, lower-case, or map the value.
    service_name: str(resourceAttrs['service.name']),
  };
```

- [x] 1.7 In `flattenTraces`, add `resourceAttrs: resAttrs,` to the object literal passed to
  `projectSource` (alongside the existing `attrs,`). Leave the merged `attrs` computation untouched —
  the projected fields still read the merged map.

- [x] 1.8 In `flattenLogs`, make the identical addition: `resourceAttrs: resAttrs,` alongside `attrs,`.

- [x] 1.9 Run the harness again: `node <scratchpad>/verify-service-name.js`
  Expected: `OK — all service_name persistence checks passed`.

- [x] 1.10 Confirm nothing else in the file changed: `git diff --stat scripts/ptp-otel-sink.js` shows
  only `scripts/ptp-otel-sink.js` modified, and `git diff scripts/ptp-otel-sink.js` shows no edit to
  `CSV_COLUMNS`, `RECORD_SCHEMA_VERSION`, `csvHeader`, `csvRow`, `attributeRecords`, or the `export`
  path.

## 2. Update the authoritative raw-entry documentation

The telemetry spec states that the raw entry's exact key names are **stated once** in
`skills/ptp-telemetry/SKILL.md`, and that both the receiver and `export` read that one statement. So the
doc is not a courtesy update — leaving it saying "exactly two" would make the spec's single-source-of-truth
clause false.

**Files:**
- Modify: `skills/ptp-telemetry/SKILL.md:803-812` (§10.5 — line 803 is the heading task 2.1 rewrites,
  807 the count sentence task 2.2 rewrites, 810-812 the table task 2.3 amends; §10.6 begins at 824)

- [x] 2.1 Change the §10.5 heading from
  `### 10.5 The raw record is a superset — by exactly two fields` to
  `### 10.5 The raw record is a superset — by exactly three fields`.

- [x] 2.2 Rewrite the paragraph under it so the count and the reasoning stay correct:

```markdown
A raw entry's `record` carries the 26 projected fields **plus** a closed set of raw-only fields: the
derivation inputs the CSV has no column for, and the emitting CLI's own `service.name` observation —
which derives no projected column at all and is kept for a later consumer to route on. There is **no
second copy of `tool_name`** — the projected column *is* the value as received — so the extra fields are
exactly **three**:
```

- [x] 2.3 Amend the `bash_command` row so its parenthetical no longer asserts the old count, and add the
  third row, leaving the `raw_span_name` row untouched:

```markdown
| `bash_command` | the retained `Bash` command as `{ text, truncated }` — one field, not two — or `null` when the row is not a `Bash` row |
| `raw_span_name` | the raw source name, **only** when it mapped to `span_kind=other`; empty otherwise |
| `service_name` | the OTel **resource** attribute `service.name` as received — the emitter's own identifier (`claude-code` from Claude Code, `codex_exec` from Codex) — read from the resource scope so a record-level attribute of the same name cannot shadow it, carried through only the same CR/LF-stripping coercion every other field gets (§10.2) and otherwise uninterpreted, and empty when the resource supplies none |
```

- [x] 2.4 Add one sentence after the table stating what the field is for and what it is not, so a reader
  does not mistake it for a routing rule that already exists:

```markdown
`service_name` is persisted for **every** record, whatever the emitter — it is a value to compare, not a
Codex marker to test for presence. It is a routing **input** and deliberately has **no CSV column**: the
CSV stays exactly the 26 documented columns. Every record written from now on carries the key, empty when
the resource supplies no value; raw lines written **before** this field existed carry no such key at all
and are never rewritten, so a reader SHALL treat an **absent** `service_name` as equivalent to an empty
one and SHALL NOT use key presence as the test for whether a record carries a discriminator.
```

- [x] 2.5 Confirm no stale wording survives anywhere:
  `grep -rn "exactly two\|exactly \*\*two\*\*\|count stays two" skills/ scripts/ README.md commands/`
  Expected: no hit that refers to the raw-record extras. (Hits about unrelated pairs are fine — read each
  before dismissing it.)

- [x] 2.6 Confirm no other shipped doc enumerates the extras:
  `grep -rn "raw_span_name\|bash_command" --include=*.md . | grep -v openspec/changes`
  Expected: only `skills/ptp-telemetry/SKILL.md`. If a second file appears, update it here rather than
  leaving the enumeration split across two places.

## 3. Verification

- [x] 3.1 Re-run the harness from task 1.2 one final time against the finished tree:
  `node <scratchpad>/verify-service-name.js` → `OK — all service_name persistence checks passed`.
  This maps to `proposal.md > Success criteria` items 1-3 and 6.

- [x] 3.2 Confirm the CSV surface is byte-identical. In a Node one-liner, print
  `require('./scripts/ptp-otel-sink.js').CSV_COLUMNS.join(',')` and diff it against the column list in
  the spec's `Requirement: The span CSV has a fixed 26-column schema`. Expected: identical, 26 names,
  no `service_name`. Maps to success criterion 4.

- [x] 3.3 Confirm an end-to-end persisted line carries the field, not just the in-memory projection.
  **Note the constraint:** `appendRawEntry` is **not** in `module.exports` (which is `CSV_COLUMNS`,
  `deriveToolClass`, `projectSource`, `flattenTraces`, `flattenLogs`, `attributeRecords`,
  `buildLedgerIndex`, `resolveConfig`, `IDENTITY_PATH`), so it cannot be called from the harness and
  **must not** be exported to make this check easier — widening the module's public surface is not part
  of this change. Drive the real write path instead: point `telemetry.root` at a scratch directory, run
  `/ptp:telemetry setup` (or write the `.ptp-telemetry-credential` file by hand) so a credential exists,
  start the receiver (`node scripts/ptp-otel-sink.js serve`) with `telemetry.mode=on`, and `POST` the
  task-1.2 `traceBody('codex_exec')` to `/v1/traces` carrying the matching `x-ptp-store-token` header.
  Then read the written NDJSON line back with `JSON.parse`. Expected: the entry's nested record object
  contains `"service_name":"codex_exec"`, alongside the envelope's kind and version fields — confirming
  the envelope/record separation is unaffected. Maps to success criterion 5.

- [x] 3.4 Confirm backward compatibility with a store written before this change, using the fixture and
  the `<scratchpad>/baseline-spans.csv` captured in task **1.3b** before the source was touched. **Note
  the same constraint as 3.3:** neither `runExport` nor `collectRawRecords` is exported, so this must be
  driven through the CLI rather than by `require`. Do it exactly like this:
  - The fixture from 1.3b is a scratch store `<scratch>/telemetry/<epic>/raw/20260101.ndjson` holding
    **one** hand-written line in the pre-change shape — the typed envelope with `ptp_entry_kind` /
    `ptp_entry_version` and a nested `record` object carrying the 26 columns plus `bash_command` and
    `raw_span_name` and **no** `service_name` key at all.
  - Delete the `spans.csv` 1.3b produced (so this is a genuine rebuild, not a stale read), point
    `telemetry.root` at `<scratch>/telemetry` and run `node scripts/ptp-otel-sink.js export`
    (it takes no flag and no argument beyond the internal `--repo`).
  - Expected: the run reports success and rebuilds a `spans.csv` whose header is byte-identical to
    `CSV_COLUMNS.join(',')` and which carries **exactly one** data row of **26** fields. No error, no
    dropped record, no 27th column — the absent `service_name` key must be read as an empty value rather
    than as a malformed entry.
  - **Do not assert field-for-field equality with the hand-written record, and do not assume the row
    lands under `<epic>/`.** That would be asserting something this change does not own: `export`
    re-derives `tool_class` via `deriveToolClass` and re-runs `attributeRecords`, which rewrites the
    attribution columns and picks the output bucket — with no ledger in a scratch store the row is
    expected to land under `_unattributed/`. Both are pre-existing `0032_02` behavior. Assert only what
    this change is responsible for: the record is still **readable**, still projects **26** columns with
    an unchanged header, and the columns `export` does **not** recompute (`schema_version` aside, which
    it re-stamps to `RECORD_SCHEMA_VERSION` = `1`) are carried through from the raw line unchanged.
  - The decisive comparison is **before-vs-after**: diff this run's `spans.csv` against
    `<scratchpad>/baseline-spans.csv` from task 1.3b. The two MUST be **byte-identical** — that, not a
    hand-predicted row, is what proves a pre-existing store did not become unreadable. Maps to success
    criterion 7.

- [x] 3.5 Confirm the scope line held. **Do not expect a two-line `git status --short`** — read the tree
  as it actually is before asserting anything: this repo carries unrelated in-flight modifications, and
  `scripts/` and `skills/ptp-telemetry/` may still be **untracked** (`??`) rather than modified (`M`),
  since `0032_02`'s receiver is not necessarily committed yet. Neither fact is caused by this change.
  So assert the scoped version instead: **this task list touched only `scripts/ptp-otel-sink.js` and
  `skills/ptp-telemetry/SKILL.md`.** Check it by re-reading your own edits — for a tracked path,
  `git diff -- scripts/ptp-otel-sink.js skills/ptp-telemetry/SKILL.md` shows exactly the section-1 and
  section-2 edits and nothing else; for an untracked path, confirm the same by inspection against tasks
  1.4-1.8 and 2.1-2.4. Confirm also that no file under another 0032 change folder is modified and that
  this change's own OpenSpec folder (`.gitignore`d here) is the only other thing that grew. Then confirm
  no shipped consumer reads the field: `grep -rn "service_name" scripts/ skills/ workflows/ commands/ README.md`.
  Expected — and check each hit against this list rather than just counting them:
  - `scripts/ptp-otel-sink.js` — the **write** site only: the `extras` key, its comment, and the
    `projectSource` doc comment. No hit that *reads* `record.service_name` or branches on it.
  - `skills/ptp-telemetry/SKILL.md` — §10.5 **documentation** only.
  - `workflows/`, `commands/`, `README.md` — **no hits at all**.

  Any other hit means a consumer leaked in and belongs to `0032_06_codex-telemetry`, not here. The
  deliberately un-searched path is `openspec/changes/0032_07_raw-record-service-name/` — this change's
  own artifacts name the field throughout because they are the plan for it, not a consumer of it. Maps
  to success criterion 8.

- [x] 3.6 Run `npx -y openspec validate 0032_07_raw-record-service-name --strict`. Expected: passes.

- [x] 3.7 Record that BP-1 is now satisfiable, in exactly one named file:
  `openspec/changes/0032_07_raw-record-service-name/bp1-satisfied.md`. It SHALL state (a) that the
  discriminator `service.name` is present on the persisted raw record under the key `service_name`,
  (b) that it is readable without consulting the derived `cli` column, (c) the commit-free evidence —
  the task-3.3 NDJSON line and the task-3.1 harness output — and (d) that a consumer must read an absent
  key as an empty value, since raw lines written before this change carry none. Do **not** edit
  `0032_06_codex-telemetry`'s artifacts to unblock it — that slice re-reads its own prerequisite when it
  resumes. Verifiable by the file existing and naming those four points. Maps to success criterion 9.

- [x] 3.8 Delete the scratch harness, the 1.3b legacy-store fixture, and `baseline-spans.csv` — all of
  them live outside the repo. Confirm `git status --short` shows no new untracked file under `scripts/`.
