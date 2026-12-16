# TLDR — 0032_02_otel-sink-and-csv

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add the Claude-side span source — a local OTLP receiver that flattens every LLM
call and tool call into slice 1's per-epic store and dual-writes a 26-column `spans.csv` as the spans
arrive — so "LLM time versus build/test time versus repo-search time" becomes readable in Excel.

## What changes

- Spike `http/json` support first; if Claude Code only speaks protobuf, ship the documented
  `otelcol-contrib` sink instead of writing a decoder.
- New `scripts/ptp-otel-sink.js` receiver on `127.0.0.1:4318` **on the `http/json` branch**, writing
  `raw/<date>.ndjson` and `spans.csv` in the same breath; on the protobuf branch that script is not
  shipped at all and the job is done by the recorded collector configuration plus its continuous flatten
  helper and a supervising process — the latter two possibly one recorded `.js` file under `scripts/`.
- New `/ptp:telemetry setup` — confirm-first `settings.local.json` `env` writer, and the single named
  exception to ptp's never-write-a-Claude-Code-setting rule.
- New `/ptp:telemetry start` / `stop` with a pid lockfile and idempotent, port-probing start.
- The receiver **auto-starts** from a shared preamble in `ptp-run-at-model` whenever `telemetry.mode=on`
  and the telemetry env is in force in the running process (the block takes effect at process start, so
  the session that ran `setup` is told to restart rather than given a receiver it cannot feed). It
  covers the 37 commands whose main work routes through `ptp-run-at-model` — `/ptp:analyze` is the one
  substantive command outside that funnel, and `/ptp:telemetry` is outside it by design — so `/ptp:telemetry start` is not needed per epic and
  `start` / `stop` / `status` stay as the manual override. `setup` is deliberately *not* automated: it
  writes a Claude Code setting, so it stays manual and confirm-first.
- New `/ptp:telemetry export` — one command, no flag and no selector. Always a global, deterministic
  re-derivation of every `spans.csv` from the raw store plus the ledgers. It requires the receiver to be
  **stopped** and refuses while one is live, which is what removes the need for any live-rewrite
  coordination. Run it directly after `/ptp:telemetry stop` — any ptp command in between auto-starts the
  receiver again and `export` refuses.
- New `tool_class` column — the one that separates repo search from builds and tests.
- `scripts/` becomes a packaging surface, brought under the LF pin and the CRLF cache self-heal.
- New `telemetry.port` config key.

## Surface area

**Files**
- `scripts/ptp-otel-sink.js` — added **on the `http/json` branch** — the OTLP receiver; flattens,
  joins, dual-writes. On the protobuf branch it is not shipped and its place is taken by the recorded
  collector config plus the continuous flatten helper and the supervising process — those two possibly
  a single recorded `.js` file, and every such executable lives under `scripts/`.
- `scripts/` — added — new packaging surface.
- `.gitattributes` — modified — pins `scripts/*.js` to `eol=lf`.
- `skills/ptp-workflow-cache-heal/SKILL.md` — modified — self-heal glob extended to `scripts/*.js`.
- `skills/ptp-telemetry/SKILL.md` — modified — gains `setup`, `start`, `stop`, `export`, the span
  record, the CSV schema, the `tool_class` table, the join rules, and the single definition of the
  telemetry auto-start preamble.
- `commands/telemetry.md` — modified — extends the accepted subcommand set from slice 1's `status`
  alone to `status`, `setup`, `start`, `stop`, and `export`.
- `skills/ptp-run-at-model/SKILL.md` — modified — the never-write-a-setting rule gains one named
  exception, and the spawn boundary gains the telemetry auto-start preamble (referenced, not restated).
- `skills/ptp-config/SKILL.md`, `commands/config.md` — modified — register `telemetry.port`.
- `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — walkthrough,
  column reference, alternative sink, lockstep version bump.
- `openspec/changes/0032_02_otel-sink-and-csv/specs/{telemetry,workflow-packaging,run-at-model,config,plugin-docs}/spec.md`
  — added — five spec deltas.

**Classes / components**
- OTLP receiver — new — HTTP listener, flattener, attribution joiner, dual writer.
- Sink lifecycle — new — start / stop / stale-lockfile state machine over a pid + port lockfile.
- Telemetry auto-start preamble — new — shared, referenced-once step, invoked at `ptp-run-at-model`'s
  spawn boundary. Fixed order: mode gate → port-migration check → live-env agreement over four keys
  (enable flag, endpoint matching the resolved port, protocol, ingestion credential) → identity probe →
  idempotent start + capped readiness wait. The migration
  check precedes the env check deliberately: a port change is exactly when the endpoint stops matching,
  so the reverse order would make that branch unreachable.
- `tool_class` mapping table — new — single-source derivation of the tool bucket.

**Methods / functions**
- Receiver internals: request handler for `/v1/traces` and `/v1/logs`, identity/health responder, span
  flattener, `tool_class` deriver, ledger-window resolver, NDJSON appender, CSV appender, and the
  deterministic global re-deriver `export` uses. All new, all inside `scripts/ptp-otel-sink.js`
  **on the `http/json` branch** — on the
  protobuf branch the same components live in the collector configuration plus a continuously running
  flatten step under a supervising process, and `scripts/ptp-otel-sink.js` is not shipped at all.

**Models / data**
- Span record — added — 26 projected fields (`schema_version` … `notes`), one per span or event, plus
  two raw-only fields the CSV has no column for: the retained Bash command as a structured
  `{ text, truncated }` value, and the raw OTel span
  name when it mapped to no known `span_kind`. `tool_name` is *not* raw-only — the projected column
  already carries the value as received.
- `spans.csv` — added — the flat 26-column materialized view of that record.
- `raw/<YYYYMMDD>.ndjson` — added — the authoritative day-rotated raw store; a superset of the CSV row.
  Append-only, immutable, and written only by the receiver: nothing ever appends a re-derived copy or a
  marker for a record already stored, so there is no record identity, supersession, or dedup rule. That
  binds the writer, not the wire — OTLP delivery is at-least-once, so a retried batch is appended twice
  (not necessarily identically) and a consumer that must not double-count dedups on the emitter's own
  `(trace_id, span_id)` where both are present. Events carrying neither are an accepted limit.
- `<telemetry.root>/.ptp-otel-sink.pid` — added — lockfile recording the receiver's pid, port, start
  time, whether the start was `manual` or `auto`, a per-start launch token, the repository root and
  `telemetry.root` it was started with (those three are what let `start` / `stop` tell "my sink"
  from "some process on 4318"), and the OS-reported process start time plus executable path, which are
  the pid-reuse guard. The receiver rebuilds the file with every one of those fields if it is deleted or
  goes stale.
- `<telemetry.root>/.ptp-telemetry-credential` — added — the per-store ingestion token, created once by
  `setup`, sent as the `x-ptp-store-token` header, and gitignored; the receiver rejects any batch that
  reaches its write path without it (a batch stopped earlier by the mode or port-drift gate is
  accepted and discarded instead — nothing is written either way), which is what stops a second
  repository's exporter polluting this store. Distinct from the lockfile's per-start launch token.
- `telemetry.port` — added — integer config key, default `4318`.
