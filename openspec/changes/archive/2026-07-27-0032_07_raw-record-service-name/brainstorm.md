# Brainstorm — 0032_07_raw-record-service-name

Persist the OTel resource attribute `service.name` on the raw telemetry record, so
`0032_06_codex-telemetry` has a record-level Codex/Claude origin discriminator to route by.

Autonomous brainstorm (run from `/ptp:plan`). No clarifying questions were asked; every ambiguity is
resolved below and recorded under **Assumptions**.

## Context

`0032_05_codex-telemetry-scope-spike`'s decision record
(`openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md`) selected outcome 1 — the
repository-scoped Codex OTel mechanism — and established a record-level origin discriminator on the
wire:

| Property | Value (record §3a, §3b) |
|---|---|
| Key | `service.name` |
| Value | `codex_exec` (Codex), `claude-code` (Claude Code) |
| Position | **resource attribute**, on both the log and the trace signal |
| Provenance | **emitter-set**, not ptp-set |
| Coverage | E6: 8/8 `resourceSpans` groups, 11/11 `resourceLogs` groups |
| Separability | paired comparison against a real Claude-originated record (E8, exit 0, 26 log records) |
| Recoverable from the persisted raw record | **NO** |

That last row is the problem this change exists to fix, and the record escalates it as **BP-1**, a
**blocking prerequisite** requiring **separate authorization**:

> **BP-1 — the routing discriminator is not persisted.** `service.name = codex_exec` is established and
> separable on the wire (§3b) but is **dropped** by `scripts/ptp-otel-sink.js`'s `projectSource`, which
> writes only the 26 projected fields plus `bash_command` and `raw_span_name` (§3a). Persisting it is a
> **change to the baseline raw record requiring separate authorization**, escalated here and **not
> authored here**.

`0032_06_codex-telemetry` is correspondingly **stopped at its task 1.6** (9/50 tasks done); its
`design.md` §1a.5 and `tasks.md` line 193 both record BP-1 as UNMET, and it is forbidden from working
around it (no config-path routing, no span-name-catalogue guessing, no re-selecting the coarse outcome).
This change is that separate authorization.

### What is actually shipped today

Read from the working tree, not from the design:

- `scripts/ptp-otel-sink.js:465-516` — `flattenTraces` and `flattenLogs` each build
  `resAttrs = attrsToMap(rs.resource.attributes)` and then hand `projectSource` a **merged** map,
  `attrsToMap(span.attributes, Object.assign({}, resAttrs))`. So `service.name` is already parsed and
  already in scope at projection time.
- `scripts/ptp-otel-sink.js:380-463` — `projectSource` writes `baseRecord()` (the 26 `CSV_COLUMNS`) and
  returns `extras = { bash_command, raw_span_name }`. `service.name` maps to no projected field and is
  read and then dropped, exactly as the decision record states.
- `scripts/ptp-otel-sink.js:249-256` — `appendRawEntry` serializes
  `record: Object.assign({}, record, extras)` inside the typed envelope, so an added extras key is
  persisted with no serialization change.
- `scripts/ptp-otel-sink.js:1503-1509` — `export`'s re-read copies only `CSV_COLUMNS` plus
  `bash_command` out of the raw object. `collectRawRecords` returns the whole merged object, so a new
  raw key is readable there without further change.
- `skills/ptp-telemetry/SKILL.md:804-813` — §10.5 *"The raw record is a superset — by exactly two
  fields"*, the single authoritative table of raw-entry extra keys.
- `openspec/changes/0032_02_otel-sink-and-csv/specs/telemetry/spec.md:205-222` — *"the additional fields
  are exactly two … so the count is two and not an open list"*, and *"The CSV SHALL remain exactly the
  26 documented columns"*, both inside `Requirement: A local OTLP receiver flattens spans into the
  per-epic store`.
- There is no test suite: `scripts/` contains only `ptp-otel-sink.js`, and the module exports
  `projectSource`, `flattenTraces`, `flattenLogs` for ad-hoc harnessing. Verification in this epic is
  scripted-by-hand against the exported functions.

## Goals

1. `service.name` survives into the persisted raw NDJSON record, for **every** record of both signals.
2. `0032_02`'s guarantees are not weakened: `spans.csv` stays exactly the 26 documented columns and the
   raw extras stay an **enumerated closed set** — three now, not an open list.
3. The change is persistence only. Routing, grouping, and the Codex join stay owned by
   `0032_06_codex-telemetry`.

## Non-goals

- No routing, no attribution change, no `cli` derivation. `0032_06` owns all of it.
- No CSV column. The discriminator is a routing input, not a reporting column, and adding a 27th column
  would break `Requirement: The span CSV has a fixed 26-column schema` and every consumer of it
  (`0032_04_telemetry-report` reads the CSV).
- No `RECORD_SCHEMA_VERSION` bump — see Assumptions.
- No change to `0032_01`/`0032_04`/`0032_05`/`0032_06` artifacts or to the ledger record.

## Options considered

### Option A — one named raw-only field, read from the **resource** attributes (recommended)

Add a third extras key, `service_name`, carrying the OTel resource attribute `service.name` as received
(empty string when absent). Thread the already-computed `resAttrs` into `projectSource` via the existing
`source` object so the value is read from the resource scope specifically, not from the merged map.

- **For:** smallest change that satisfies BP-1 exactly; keeps the extras an enumerated closed set, which
  is the property the spec's *"not an open list"* clause exists to protect; matches the existing pattern
  of the two extras (raw-only, empty-when-absent, no CSV column); the field means precisely what the
  decision record established — a **resource** attribute — so `0032_06` routes on the thing that was
  actually proven separable.
- **Against:** one more parameter threaded through `projectSource` (two call sites), versus reading the
  merged map in one line.

### Option A′ — same field, read from the **merged** attribute map

`extras.service_name = str(attrs['service.name'])`. Literally one line.

- **For:** minimal diff; no signature change.
- **Against:** `attrsToMap(span.attributes, {…resAttrs})` lets a **span- or log-level** attribute named
  `service.name` shadow the resource one. The persisted field would then silently mean "resource
  attribute, unless a record overrode it", which is not what §3a established and not what `0032_06`'s
  positive routing should trust. The cost of precision here is three lines. Rejected on that basis, and
  the shadowing hazard is recorded in `design.md` so the choice is legible rather than stylistic.

### Option B — a documented allowlist of persisted resource attributes

Persist any resource attribute whose key appears in a documented allowlist, into a nested
`resource_attrs` object.

- **For:** a future slice wanting `service.version` or `host.name` needs no schema change.
- **Against:** it replaces an **enumerated closed set** with a **configurable** one, which is precisely
  what the shipped spec argues against (*"so the count is two and not an open list"*). It also invents a
  governance surface — who edits the allowlist, is it config or code, does a store written under one
  allowlist read correctly under another — for a single known consumer. YAGNI: the only named need is
  `service.name`. Rejected as over-engineering; if a second attribute is ever wanted, generalizing then
  is a cheap, well-informed change rather than a speculative one now.

### Option C — persist the whole resource attribute map

- **For:** nothing is ever dropped.
- **Against:** unbounded field set (the closed-set guarantee is gone outright), and a privacy
  regression: Codex's observed resource set includes `host.name`, which is host-identifying, and the
  decision record's **A-7** already flags Codex's privacy surface as something the receiver must retain
  deliberately rather than by default. Rejected.

**Chosen: Option A.**

## Design sketch

```
flattenTraces / flattenLogs
  resAttrs = attrsToMap(rs.resource.attributes)          ← already computed today
  attrs    = attrsToMap(span.attributes, {…resAttrs})    ← unchanged (merged, for projected fields)
  projectSource({ …, attrs, resourceAttrs: resAttrs })   ← NEW: resource scope passed alongside
        │
        └─ extras = { bash_command, raw_span_name, service_name }   ← NEW third key
                       │
                       └─ appendRawEntry → record: {…record, …extras}   ← unchanged code path
```

`service_name` = `stripLineBreaks(String(resourceAttrs['service.name']))`, or `''` when the source
supplies no resource `service.name`. `source.resourceAttrs` is optional, so the exported
`projectSource` stays callable by an existing harness that omits it (yielding `''`).

Persisted **unconditionally**, for Claude records too — `claude-code` is as much a value of the
discriminator as `codex_exec`, and the decision record's separability finding is a **value comparison**,
not a presence test. Persisting only the Codex value would bake `0032_06`'s routing decision into the
baseline, which is exactly the scope line this change must not cross.

Documentation surfaces that must move with it, because the spec names them as authoritative:

- `skills/ptp-telemetry/SKILL.md` §10.5 — heading *"by exactly two fields"* → three, plus a table row.
- The spec's *"additional fields are exactly two"* clause → exactly three, enumerated.

## Assumptions (documented, not asked)

1. **Field name `service_name`.** Snake_case matches `bash_command` / `raw_span_name`; the dotted OTel
   key is preserved in prose and in the SKILL.md table rather than as a JSON key, so the record's key
   space stays uniform.
2. **Absent → `''`, not `null` or omitted.** `raw_span_name` already uses empty-string-when-absent;
   `bash_command`'s `null` is a different case (a structured value that is genuinely absent). Uniform
   empty-string keeps the reader trivial and makes pre-existing raw lines (written before this change)
   read back as "no discriminator" rather than as an error.
3. **No `RECORD_SCHEMA_VERSION` bump.** The spec ties the record version to *"a breaking column change"*.
   This is an additive raw-only field with no CSV column change, and a reader that does not know the key
   is unaffected. Bumping would falsely signal a breaking change to every store and to `export`'s
   re-read.
4. **Backward compatibility with existing raw stores.** Lines written before this change carry no
   `service_name`; readers treat that as `''`. No migration, no rewrite — the raw store is append-only
   and immutable by `Requirement: The raw store is append-only, immutable, and written only by the
   receiver`, so rewriting history is not an option and is not needed.
5. **`export` is unchanged.** It re-reads raw records and rebuilds the CSV, which stays 26 columns.
   `collectRawRecords` already surfaces the new key on the raw object, so `0032_06` can read it at export
   time without a further baseline change. Deliberately not consumed here.
6. **The spec delta is a `## MODIFIED Requirements` restatement** of `Requirement: A local OTLP receiver
   flattens spans into the per-epic store` with the one paragraph edited. That requirement is the unit of
   modification in OpenSpec, and an `## ADDED` requirement would leave the archived spec self-contradictory
   (*"exactly two"* alongside a third). `0032_02` itself already restates `0032_01`'s requirement this way,
   so the cross-slice pattern is established in this epic.
7. **Archive ordering.** `openspec/specs/telemetry/spec.md` does not exist yet (epic 0032 is unarchived),
   so this delta applies cleanly only after `0032_02` archives. That is the same ordering `0032_02`'s own
   MODIFIED delta against `0032_01` already assumes.

## Risks

- **Silent shadowing** if the merged map were used — mitigated by Option A's resource-scoped read.
- **Doc drift** between the spec clause and `skills/ptp-telemetry/SKILL.md` §10.5 — mitigated by treating
  both as one task and by a verification step that greps for the stale *"exactly two"* wording.
- **Scope creep into `0032_06`** — mitigated by an explicit non-goal and by shipping no consumer.
- **No test suite** — mitigated by a scripted verification against the exported `flattenTraces` /
  `flattenLogs` using OTLP bodies shaped like the decision record's captures (a `codex_exec` resource, a
  `claude-code` resource, and a resource with no `service.name`).

## Success criteria

1. A posted OTLP body whose resource carries `service.name = codex_exec` produces a raw NDJSON line whose
   record carries `service_name: "codex_exec"`, on both `/v1/traces` and `/v1/logs`.
2. The same for `claude-code`; and a resource without `service.name` yields `service_name: ""`.
3. `spans.csv` still has exactly the 26 documented columns and its header is byte-identical to before.
4. `skills/ptp-telemetry/SKILL.md` §10.5 and the telemetry spec both state **three** enumerated extras
   and neither retains the *"exactly two"* wording.
5. `0032_06_codex-telemetry`'s BP-1 is satisfiable: the discriminator is readable from a persisted raw
   record without reading the stored `cli` value.
