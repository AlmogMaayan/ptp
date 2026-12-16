# TLDR — 0032_07_raw-record-service-name

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** The telemetry receiver already reads the OTel resource attribute `service.name` —
the value that tells a Codex-emitted record apart from a Claude-emitted one — and then throws it away;
this change persists it as a third raw-only field so `0032_06_codex-telemetry` can stop being blocked.

## What changes

- The raw NDJSON record gains one field, `service_name`, holding `service.name` as the emitter sent it
  (`codex_exec`, `claude-code`, or empty) — uninterpreted, apart from the same CR/LF-stripping every
  record field already gets so the entry stays one physical line.
- It is read from the OTLP **resource** attributes specifically, so a span- or log-level attribute of the
  same name cannot shadow it.
- It is stored for every record, whatever the emitter — the receiver records what it saw and draws no
  conclusion from it.
- `spans.csv` is untouched: still exactly 26 columns, still the same header. No schema-version bump, no
  migration, existing stores stay readable.
- The raw record's documented extras go from "exactly two" to "exactly three" — still an enumerated
  closed set, not an open list — in both the telemetry spec and `skills/ptp-telemetry/SKILL.md` §10.5.
- Nothing consumes the new field here. Routing stays entirely with `0032_06_codex-telemetry`, whose
  blocking prerequisite BP-1 this change exists to satisfy.

## Surface area

**Files**
- `scripts/ptp-otel-sink.js` — modified — persists the new field and threads the resource attribute map
  into the projection step.
- `skills/ptp-telemetry/SKILL.md` — modified — §10.5, the single authoritative table of raw-entry key
  names, goes from two extras to three.
- `openspec/changes/0032_07_raw-record-service-name/specs/telemetry/spec.md` — added — the spec delta
  restating the receiver requirement with the enumerated set at three.
- `openspec/changes/0032_07_raw-record-service-name/bp1-satisfied.md` — added — the task-3.7 record that
  `0032_06_codex-telemetry`'s BP-1 is now satisfiable. Change-folder bookkeeping, not a shipped surface.

**Classes / components**
- None. No class, module, or component is added, removed, or renamed.

**Methods / functions**
- `projectSource(source)` — modified — accepts an optional `source.resourceAttrs` and returns a third
  extras key. Signature-compatible: an existing caller that omits it gets an empty value.
- `flattenTraces(body)` — modified — passes its already-computed resource attribute map through.
- `flattenLogs(body)` — modified — the identical one-line addition.

**Models / data**
- The raw NDJSON span/event record — modified — one added string field, `service_name`, empty when the
  source supplies none. Additive and backward-compatible; the CSV projection and the record's
  `schema_version` are both unchanged.
