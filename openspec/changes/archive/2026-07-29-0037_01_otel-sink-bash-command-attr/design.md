# Design — 0037_01 Bash command capture

## The shape of the defect

`projectSource()` receives a **flat** attribute map. `attrsToMap()` walks the OTLP `attributes`
array, decodes each `{key, value:{stringValue|intValue|doubleValue|boolValue|arrayValue}}` through
`attrValue()`, and stores the scalar under its key. `firstDefined(map, keys)` then does a literal flat
property lookup — `map[k] !== undefined && map[k] !== ''`, plain property access rather than an
own-key test.

That pipeline decodes the OTLP *envelope*. It does not decode the *payload*. Claude Code puts a
tool's inputs through `JSON.stringify` and ships the result as a single `stringValue` — so after
`attrsToMap` the command sits one level in, inside a string, at
`attrs['tool_parameters']` → parse → `.full_command`.

Line 615 asked for `attrs['command']`, `attrs['tool.command']`, `attrs['tool_input.command']`,
`attrs['bash.command']`. All four are absent from every signal. The lookup was never wrong about the
*mechanism*; it was wrong about the *level*. This is why the fix is a new kind of reader rather than
a longer key list, and why alternative C in the proposal is impossible rather than merely inferior.

## Data flow, before and after

```
OTLP POST /v1/logs
  └─ resourceLogs[].scopeLogs[].logRecords[]
       ├─ attributes[]  ──attrsToMap──▶  attrs (flat)
       │                                   ├─ tool_name        = "Bash"          ← flat, works today
       │                                   └─ tool_parameters  = "{\"bash_command\":\"git\",
       │                                                          \"full_command\":\"git status\"}"
       │                                                        ▲ a JSON STRING, one level in
       └─ projectSource(source)
            ├─ rec.tool_name   ← firstDefined(attrs, ['tool_name','tool.name'])        UNCHANGED
            ├─ command         ← BEFORE: firstDefined(flat keys)            → undefined  ✗
            │                    AFTER:  jsonAttrField(...) chain           → "git status"
            ├─ retained        ← retainCommand(command)   (CR/LF → space, 512 cap)     UNCHANGED
            ├─ rec.tool_class  ← deriveToolClass(tool_name, retained.text)             UNCHANGED
            └─ extras.bash_command = retained
```

Only one binding changes. Everything downstream of `command` — retention, normalization,
truncation, segment splitting, the ordered `git` → `build_test` → `search` → `other` rules, the
`tool_name === 'Bash'` scoping, the raw-record projection — is untouched. That containment is the
main design property: the blast radius is one local variable's source.

## The new unit

```js
jsonAttrField(map, attrKey, fields) -> string | undefined
```

One responsibility: *read one field out of a JSON-encoded attribute, or say you couldn't.* It is a
sibling of `firstDefined` — same input (the flat map), same "first hit wins" contract, same
`undefined`-means-absent convention — and it lives beside it for that reason. It knows nothing about
Bash, tools, or classification.

Its total-ness is a contract, not a style preference. The spec requires telemetry writes to be
fire-and-forget and never fail a ptp command; a `JSON.parse` throwing inside `projectSource` would
propagate up through `flattenLogs` into `handleBatch` and take out an entire batch. Six guards make
it total:

| Input | Result |
|---|---|
| attribute absent, non-string, or `''` | `undefined` |
| unparseable JSON | `undefined` (caught) |
| parses to array, `null`, or a scalar | `undefined` (`isPlainObject`) |
| requested field absent or not a non-empty string | `undefined` |

`isPlainObject` rather than `typeof === 'object'` is deliberate and consistent with the file's
existing posture: `typeof [] === 'object'` and `typeof null === 'object'`, and the same trap is
already guarded this way in `handleBatch` and the raw-store reader. The `typeof v === 'string'` field
guard has a second effect worth keeping — it makes `Object.prototype` names (`constructor`,
`toString`) unreachable, since those resolve to functions.

## Resolution order, and why

| # | Source | Text | Events | Role |
|---|---|---|---|---|
| 1 | `tool_parameters` → `full_command` | full line | `tool_decision` **and** `tool_result` | primary — widest coverage |
| 2 | `tool_input` → `command` | full line | `tool_result` only | independent second source |
| 3 | `tool_parameters` → `bash_command` | **first token** | both | degraded; a `git`/`rg` head still buys the right bucket |
| 4 | flat `command`, `tool.command`, `tool_input.command`, `bash.command` | full line | — | non-regression / foreign emitters |

Preferring 1 over 3 is the load-bearing decision. `bashSegmentHeads()` splits on `&&`, `||`, `;`,
and `|` and inspects every segment head; the head token alone collapses that to one segment.
`cd . && git status` classifies `git` from the full line and `other` from `cd`. Choosing 3 would
narrow the bug rather than fix it — and because the raw store is append-only, the discarded text
would be unrecoverable.

Order 4 is kept purely so nothing that works today can stop working. It has never matched in
practice; it costs one comparison and removes an entire class of regression argument.

Written as explicit `if (command === undefined)` statements rather than `??` — the file contains zero
`??` and zero `?.` across 2,974 lines. Testing `=== undefined` rather than falsiness means only
"not found" advances the chain.

## The emission half

`setupPlan()` gains one entry in its `desired` object. Nothing else changes: the diff renderer
already iterates `Object.keys(desired)`, and `setupApply` already assigns only `plan.env_diff`'s
keys, so an eighth key flows through the existing confirm-first render → confirm → merge-write path
with no new writer code and no new confirmation surface.

Gate placement is the one judgment call. The key is **non-gating**: it does not join the four-key
auto-start preamble gate. The gate's stated purpose is the keys that decide whether spans are
emitted, where they go, and whether they are accepted; a missing `OTEL_LOG_TOOL_DETAILS` costs one
raw-only field while emission continues normally. Gating on it would refuse to start a receiver over
a partial-data condition and discard spans the exporter is still sending — the same reasoning that
already keeps `OTEL_BSP_SCHEDULE_DELAY` and the two exporter keys out of the gate. Four stays four.

`'1'` as the value: `Yt()` accepts `1`/`true`/`yes`/`on`, and `'1'` matches the shipped style of
`CLAUDE_CODE_ENABLE_TELEMETRY`.

## Boundaries deliberately not crossed

- **No new CSV column.** `bash_command` stays raw-only; the schema stays exactly 26 columns.
- **No `status` preflight line.** The status requirement enumerates its reported set once, by
  design, so that no reader assembles a different list from a different requirement. Adding to it
  from the `setup` requirement would break that; restating the ~200-line status requirement is
  disproportionate here. Documented as a follow-up candidate.
- **No Codex path.** Codex's command text lives in an `arguments` attribute; advisory **A-4**
  (`tool_class` derives `other` for every Codex record) is untouched.
- **No backfill.** No re-derivation input exists, and the store is append-only.

## Verification strategy

The repo has no test framework, no `package.json`, and no test file, so tests are throwaway Node
scripts driving the module's **existing** exports — no test harness is introduced and no export is
added except `jsonAttrField` itself.

- **Unit** — `jsonAttrField` against the two captured live payloads and the full malformed-input matrix.
- **Integration** — a synthesized OTLP log body through the exported `flattenLogs`, which is the same
  entry point the receiver uses, so the real wire format is exercised rather than a mock of it.
- **Config** — the `setup-plan` CLI subcommand, since `setupPlan` is not exported.
- **Live** — a real Bash call end-to-end. The single assertion that distinguishes this design from
  the rejected head-token alternative is `cd . && git status --porcelain` → `tool_class === "git"`,
  because the head token `cd` classifies `other`.
