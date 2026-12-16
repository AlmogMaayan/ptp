# 0032_07_raw-record-service-name

## Why

`0032_06_codex-telemetry` is stopped by design at its own task 1.6: the Codex/Claude origin
discriminator its routing needs — the OTel resource attribute `service.name` — is established on the
wire but **dropped** by the shipped receiver, and `0032_05`'s decision record escalates that as **BP-1**,
a blocking prerequisite requiring **separate authorization**. This change is that authorization: it
persists `service.name` on the raw record so the prerequisite is met and 41 blocked tasks can resume.

## What Changes

- `scripts/ptp-otel-sink.js` persists a third raw-only field, `service_name`, carrying the OTLP
  **resource** attribute `service.name` as received — uninterpreted apart from the CR/LF-stripping
  coercion every record field already passes through — on every record of both signals.
- `projectSource` gains an **optional** `source.resourceAttrs` parameter, so the value is read from the
  resource scope rather than from the merged attribute map the projected columns use.
- `skills/ptp-telemetry/SKILL.md` §10.5 — the single authoritative statement of raw-entry key names —
  goes from "exactly two fields" to exactly three.
- The telemetry spec's enumerated closed set of raw extras goes from two to three, with the new field's
  scope, coverage, empty-when-absent, and no-CSV-column rules stated.
- Not breaking: no CSV column, no `RECORD_SCHEMA_VERSION` bump, no reader change required.

## Context

The telemetry receiver `scripts/ptp-otel-sink.js` flattens each OTLP span or log record into one raw
NDJSON entry and one CSV row. `flattenTraces` and `flattenLogs` (lines 465-516) each build the OTLP
resource attribute map and merge it into the per-record attribute map before calling `projectSource`,
which writes the 26 `CSV_COLUMNS` and returns exactly two raw-only extras: `bash_command` and
`raw_span_name` (lines 458-461). `service.name` is therefore parsed, held in memory, and then discarded —
it maps to no projected field and to neither extra.

`0032_05_codex-telemetry-scope-spike` established by paired capture (experiments E3/E6/E9 against E8) that
`service.name` is the one record-level discriminator that separates a Codex-originated record
(`codex_exec`) from a Claude-originated one (`claude-code`) at the same signal and the same structural
level. Its decision record §3a records the gap plainly — *"read and then dropped"* — and §Blocking
prerequisites raises **BP-1**, forbidding `0032_06_codex-telemetry` from routing around it via the
configuration path, a span-name catalogue, or a re-selection of the coarse outcome. `0032_06` is
correspondingly halted at 9/50 tasks with `design.md` §1a.5 and `tasks.md` recording BP-1 as UNMET.

The gap is small and entirely one-sided: nothing on the wire is missing, nothing needs re-capturing, and
no consumer needs to change. Only the projection step drops a value it already holds.

## Goals

- A raw NDJSON entry produced from a body whose resource carries `service.name = codex_exec` has that
  value readable from the persisted record, on `/v1/traces` and on `/v1/logs`.
- The same holds for `claude-code`, and a resource with no `service.name` yields an empty field.
- A span- or log-level attribute named `service.name` cannot change the persisted value.
- `spans.csv` still has exactly 26 columns with an unchanged header, and the raw extras are still an
  enumerated closed set — three, not an open list.
- `skills/ptp-telemetry/SKILL.md` §10.5 and the telemetry spec agree on the count and the key.
- `0032_06_codex-telemetry`'s BP-1 becomes satisfiable without reading the derived `cli` column.

## Non-goals

- **No routing, grouping, or attribution change.** `0032_06_codex-telemetry` owns the Codex join, the
  trace-group agreement rule, and every decision about what a value of the discriminator means. This
  change draws no conclusion from the field it persists.
- **No CSV column.** Adding a 27th column would break `Requirement: The span CSV has a fixed 26-column
  schema` and every consumer of it, including `0032_04_telemetry-report`.
- **No `RECORD_SCHEMA_VERSION` bump**, no migration, and no rewrite of existing raw stores — the raw
  store is append-only and immutable by requirement.
- **No other resource attribute.** `service.version`, `host.name`, `telemetry.sdk.*` and the rest stay
  dropped.
- **No change to `0032_01`/`0032_02`/`0032_04`/`0032_05`/`0032_06` artifacts**, including no edit that
  marks `0032_06`'s BP-1 resolved — that slice re-reads its own prerequisite when it resumes.

## Alternatives considered

| Alternative | Risk | Effort | Reversibility | Blast radius | Verdict |
|---|---|---|---|---|---|
| **A. One named raw-only field, read from the resource scope** *(chosen)* | low | ~6 lines across 3 sites | trivially revertible | one function, two call sites | **chosen** |
| A′. Same field, read from the **merged** attribute map | low-but-wrong | 1 line | trivial | same | rejected |
| B. Documented allowlist of persisted resource attributes | medium | new config/governance surface | harder — stores written under different allowlists | receiver + config + docs | rejected |
| C. Persist the whole resource attribute map | high | ~2 lines | hard once stores exist | privacy + closed-set guarantee | rejected |

**A′ (merged map)** is one line instead of six, and is rejected on meaning rather than cost:
`attrsToMap(span.attributes, {…resAttrs})` lets a record-level attribute named `service.name` shadow the
resource one, so the persisted field would mean "the resource attribute, unless some record overrode
it". `0032_06`'s routing is a positive trust decision on that value; a field it routes on must mean
exactly one thing. Three extra lines buy that.

**B (allowlist)** is rejected as over-engineering and as a direct contradiction of the property the
shipped spec protects — *"so the count is two and not an open list"*. It converts an enumerated closed
set into a configurable one and invents a governance question (who edits it, is it code or config, how
does a store written under one allowlist read under another) for a single known consumer. If a second
attribute is ever wanted, generalizing then is cheap and better informed.

**C (whole map)** is rejected on two counts: the closed-set guarantee disappears outright, and it is a
privacy regression — Codex's observed resource set includes the host-identifying `host.name`, and the
decision record's advisory **A-7** already flags Codex's privacy surface as something the receiver must
retain deliberately rather than by default.

## Design

`flattenTraces` and `flattenLogs` already compute `resAttrs` before merging. They pass it through
unmerged as `source.resourceAttrs`; `projectSource` reads `resourceAttrs['service.name']` through the
same `str()` sanitizer every other field uses (so the CR/LF-free single-physical-line rule holds) and
adds `service_name` to the `extras` object it already returns. `appendRawEntry` serializes
`Object.assign({}, record, extras)` inside the typed envelope, so persistence needs no serialization
change and the envelope/record separation is untouched.

The parameter is optional (`source.resourceAttrs || {}`), which keeps the exported `projectSource`
callable by any existing harness that omits it — yielding `''`, the same as a resource with no
`service.name`. The merged `attrs` map is left exactly as it is: the projected columns keep deriving
from it unchanged.

The field is persisted for **every** record, Claude's included. Persisting only `codex_exec` would bake
`0032_06`'s routing decision into the baseline, and the decision record's separability finding is a
**value comparison** (`codex_exec` vs `claude-code`), not a presence test. Full detail in `design.md`.

## Risks & edge cases

- **Shadowing** — a record-level `service.name` overriding the resource one. Handled by construction:
  the resource-scoped read. Covered by a scenario and by verification task 1.2 check 4.
- **Empty vs. absent** — two different cases that must read the same way, not two names for one case. A
  resource with no `service.name` yields a **present** key holding `''`; a raw line written *before* this
  change has **no such key at all** and reads back as `undefined`, because the raw store is append-only
  and old lines are never rewritten. Neither is an error and no record is rejected, but a consumer
  cannot use key presence as the test — the spec therefore states the reader-side rule (an absent key is
  read as equivalent to an empty field) alongside the writer-side one. Verification checks 3 and 3.4.
- **Doc drift** — the spec names `skills/ptp-telemetry/SKILL.md` as the single statement of raw-entry key
  names, so a stale "exactly two" there would make that clause false. Task 2 moves both together and
  task 2.5 greps for the stale wording.
- **Scope leak into `0032_06`** — mitigated by shipping no consumer; task 3.5 greps to confirm nothing in
  the tree reads `service_name` except the writer and its documentation.
- **Archive ordering** — this delta MODIFIES a requirement `0032_02` owns, and
  `openspec/specs/telemetry/spec.md` does not exist until `0032_02` archives. Same ordering `0032_02`'s
  own MODIFIED delta against `0032_01` already assumes; `--strict` validation is per-change and unaffected.
- **No test framework** — this repo has none. Mitigated by a scripted harness against the module's
  existing exports, written before the source edit and run to confirm it fails first.

## Impact

- **Capabilities:** `telemetry` — one MODIFIED requirement (`A local OTLP receiver flattens spans into
  the per-epic store`), restated in full per this epic's established pattern, in
  `openspec/changes/0032_07_raw-record-service-name/specs/telemetry/spec.md`. No other capability.
- **Backwards compatibility:** fully compatible. No CSV change, no schema-version change, no reader
  change; stores written before this change stay readable and are never rewritten.
- **Code:** `scripts/ptp-otel-sink.js` only.
- **Docs (shipped surface):** `skills/ptp-telemetry/SKILL.md` §10.5 only — no README or
  `commands/telemetry.md` change (neither enumerates the raw extras).
- **Change-folder bookkeeping (not a shipped surface):** task 3.7 writes
  `openspec/changes/0032_07_raw-record-service-name/bp1-satisfied.md`, the record that BP-1 is now
  satisfiable. It lives inside this change's own folder, which is `.gitignore`d in this repo, and ships
  to no consumer.
- **Downstream:** unblocks `0032_06_codex-telemetry`'s BP-1 and its remaining 41 tasks. That slice is not
  edited here.

## Success criteria

1. A `/v1/traces` and a `/v1/logs` body whose resource carries `service.name = codex_exec` each produce a
   persisted record carrying `codex_exec`.
2. The same for `claude-code`.
3. A resource with no `service.name` produces an empty field, not an omitted key or an error.
4. `CSV_COLUMNS` still has exactly 26 entries, `service_name` is not among them, and the CSV header is
   byte-identical to before.
5. A written NDJSON line parses back with the field inside the record object and the envelope's kind and
   version fields still structurally distinct.
6. A record-level attribute named `service.name` does not change the persisted value.
7. A pre-existing raw line with no such key still re-exports to an unchanged 26-column CSV row.
8. **No shipped consumer reads `service_name`.** Across the shipped plugin surface — `scripts/`,
   `skills/`, `workflows/`, `commands/`, `README.md` — the only occurrences are the **write** site in
   `scripts/ptp-otel-sink.js` (the `extras` key and its doc comment) and the **documentation** of that
   key in `skills/ptp-telemetry/SKILL.md` §10.5. Nothing anywhere reads the field back, branches on it,
   or routes by it. This change's own artifacts under
   `openspec/changes/0032_07_raw-record-service-name/` are excluded by construction: they are the plan
   that describes the field, not a consumer of it.
9. `npx -y openspec validate 0032_07_raw-record-service-name --strict` passes, and BP-1 is satisfiable —
   the discriminator is recoverable from a persisted raw record without reading the derived `cli` column.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0032_07_raw-record-service-name\brainstorm.md` — the brainstorm
  this proposal transcribes.
- `E:\git\AlmogMaayan\ptp\openspec\changes\0032_05_codex-telemetry-scope-spike\decision.md` — §3a, §3b,
  §3d, and §Blocking prerequisites (BP-1), the authorization this change answers.
- `E:\git\AlmogMaayan\ptp\openspec\changes\0032_06_codex-telemetry\design.md` §1a.4, §1a.5 — the shape of
  guarantee the blocked slice is waiting on.
- `E:\git\AlmogMaayan\ptp\openspec\changes\0032_02_otel-sink-and-csv\design.md` §2 and
  `specs\telemetry\spec.md` lines 205-222 — the closed-field-set guarantee this change extends without
  weakening.
- `E:\git\AlmogMaayan\ptp\scripts\ptp-otel-sink.js` and
  `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` §10.5 — the shipped code and its authoritative
  key-name statement.
