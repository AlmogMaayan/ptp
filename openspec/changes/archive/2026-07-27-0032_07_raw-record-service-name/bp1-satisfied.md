# BP-1 satisfied — `0032_07_raw-record-service-name`

`0032_05_codex-telemetry-scope-spike`'s decision record raised **BP-1**, a blocking prerequisite
requiring separate authorization before `0032_06_codex-telemetry` could resume: the Codex/Claude origin
discriminator, the OTel resource attribute `service.name`, was parsed on every batch but dropped by the
shipped receiver rather than persisted. This change is that authorization, and BP-1 is now satisfied.

## (a) The discriminator is present on the persisted raw record, under the key `service_name`

`scripts/ptp-otel-sink.js`'s `projectSource` now returns a third raw-only key, `service_name`, in the
`extras` object it has always returned alongside `bash_command` and `raw_span_name`. `flattenTraces`
and `flattenLogs` both thread the already-computed OTLP **resource** attribute map through to it
unmerged, as `source.resourceAttrs`, so the value is read from the resource scope specifically — a
span- or log-level attribute of the same name cannot shadow it. `appendRawEntry` persists `extras`
verbatim inside each entry's `record` object, so every batch ingested from now on carries the key.

## (b) Readable without consulting the derived `cli` column

`service_name` is a raw-only field with no CSV column and no relationship to the `cli` column `export`
derives. A consumer reads it directly off the persisted NDJSON record — `record.service_name` — with no
dependency on attribution, bucketing, or any column the receiver computes from other inputs.

## (c) Commit-free evidence

- **Task 3.3 (end-to-end persisted line):** a `codex_exec` resource posted to a live receiver (scratch
  store, `telemetry.mode=on`) produced a raw NDJSON line whose `record` object contained
  `"service_name":"codex_exec"`, alongside the envelope's `ptp_entry_kind` / `ptp_entry_version` fields
  staying structurally distinct from the record — confirming the envelope/record separation held.
- **Task 3.1 (harness output):** the scratch verification harness (`verify-service-name.js`, run against
  the module's exported `flattenTraces` / `flattenLogs` / `CSV_COLUMNS`) printed
  `OK — all service_name persistence checks passed` after covering: a `codex_exec` resource on both
  signals, a `claude-code` resource on both signals, a resource with no `service.name` (empty string, not
  `undefined`), a record-level `service.name` attribute failing to shadow the resource value, the extras
  staying an enumerated closed set of exactly three keys, `CSV_COLUMNS` staying at 26 with no
  `service_name` among them, and the pre-existing `raw_span_name` / `bash_command` / `schema_version`
  behavior staying unchanged.
- **Task 3.4 (backward compatibility):** a scratch store holding one hand-written raw line in the
  pre-change shape (no `service_name` key at all) re-exported to a `spans.csv` byte-identical to the
  pre-change baseline captured in task 1.3b — one data row, 26 columns, unchanged header, no error, no
  dropped record.

## (d) Absent-key reader rule

A consumer reading `service_name` off a persisted record MUST treat an **absent** key as equivalent to an
**empty** field, and MUST NOT use key presence as the test for whether a record carries a discriminator.
Every record written from now on carries the key (empty when the resource supplies no `service.name`),
but raw lines written **before** this change carry no such key at all — the raw store is append-only and
those lines are never rewritten. Both shapes mean the same thing: *carrying no discriminator*, not a
malformed entry.

## Scope note

This change is persistence only. It draws no conclusion from the field it persists, wires no consumer to
read it, and does not edit `0032_06_codex-telemetry`'s artifacts — that slice re-reads its own
prerequisite when it resumes.
