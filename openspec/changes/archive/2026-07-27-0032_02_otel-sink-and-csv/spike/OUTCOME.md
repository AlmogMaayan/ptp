# Spike outcome — OTLP protocol (task 1, RISK-B)

**Verdict: the `http/json` branch ships.** Claude Code emits OTLP over **JSON**, so
`scripts/ptp-otel-sink.js` — the bundled Node receiver — is the sink this change ships. The
`otelcol-contrib` fallback is **not** taken; tasks 1.4a, 1.4b, 2.1e, and 2.1e1 are protobuf-branch-only
and therefore not applicable.

## How it was run (tasks 1.1, 1.2)

A throwaway Node listener bound `127.0.0.1:4318`, logged `Content-Type` and the first bytes of every
`POST` body without parsing, and wrote each body verbatim to disk. A headless Claude Code session was
then run in a scratch directory with:

```
CLAUDE_CODE_ENABLE_TELEMETRY=1
OTEL_EXPORTER_OTLP_PROTOCOL=http/json
OTEL_EXPORTER_OTLP_ENDPOINT=http://127.0.0.1:4318
OTEL_BSP_SCHEDULE_DELAY=5000
OTEL_LOGS_EXPORTER=otlp   OTEL_TRACES_EXPORTER=otlp   OTEL_METRICS_EXPORTER=otlp
```

performing one prompt that made a tool call (`Read`).

## What arrived (task 1.3)

| Question | Answer |
|---|---|
| Did bodies arrive? | **Yes** — four POSTs during one short session. |
| Content type | `application/json` (`user-agent: OTel-OTLP-Exporter-JavaScript/0.208.0`), no content encoding. |
| Do they parse with `JSON.parse`? | **Yes**, every body. |
| Endpoints hit | `POST /v1/logs` (2 bodies) and `POST /v1/metrics` (2 bodies). |
| `POST /v1/traces` | **No traffic at all** — see below. |
| Claude Code version | `2.1.220`; log scope `com.anthropic.claude_code.events`. |

**No spans were emitted.** This build carries no tracer: `claude_code.llm_request`,
`claude_code.tool`, and `claude_code.tool.execution` — the span names the change anticipated — did
**not** appear, and `/v1/traces` was never posted to even with `OTEL_TRACES_EXPORTER=otlp`. The
equivalent timing data arrives instead as **OTel log records (events)** on `/v1/logs`, each carrying
`event.name`, `event.timestamp`, and, where the event has a duration, `duration_ms`.

Event names observed: `api_request`, `tool_result`, `tool_decision`, `user_prompt`,
`assistant_response`, `mcp_server_connection`, `hook_execution_start`, `hook_execution_complete`,
`hook_registered`, `plugin_loaded`. Log records carried **no** `traceId` and **no** `spanId`.

This is exactly the case the closed `span_kind` set anticipated: `api_request` and `tool_result` are
members of it, so LLM time and tool time are both recorded, and every other event name maps to
`span_kind=other` with its raw name preserved in the raw NDJSON (`tasks.md` 2.3a).

Metrics (`/v1/metrics`: `claude_code.cost.usage`, `claude_code.token.usage`,
`claude_code.active_time.total`) are **out of scope** for this slice — the receiver accepts only
`/v1/traces` and `/v1/logs`, and a `/v1/metrics` POST is answered `404` and dropped.

## Fixtures persisted (task 1.3a)

| File | Endpoint | Provenance |
|---|---|---|
| `v1-logs.capture.json` | `POST /v1/logs` | **Real captured body**, complete, sanitized: `user.id`, `user.email`, `organization.id`, `user.account_uuid`, `user.account_id`, and `plugin_id_hash` replaced with `<sanitized>`; `session.id` replaced with the synthetic `11111111-2222-3333-4444-555555555555`. `prompt` / `response` were already `<REDACTED>` by Claude Code itself. Re-indented for readability; semantically identical to the wire body. |
| `v1-traces.handbuilt.json` | `POST /v1/traces` | **Hand-constructed**, because this Claude Code build emitted **no** `/v1/traces` traffic at all (see above). Protocol-correct OTLP/JSON `resourceSpans`, carrying one `claude_code.llm_request` span, one `claude_code.tool` span (`Bash git status --short`), one failing `claude_code.tool.execution` span (`Bash npm test -- --grep telemetry`), and one `claude_code.unknown_future_span` to exercise the `span_kind=other` rule. Ids, timestamps, and attribute shapes follow the observed event attributes. |

Both fixtures are what tasks 2.7 and 2.7a POST.

## Observed attribute shapes (task 1.3a — the input to the 2.3b mapping table)

Log record envelope: `timeUnixNano`, `observedTimeUnixNano`, `body.stringValue` (`claude_code.<event>`),
`attributes[]`, and **no** `traceId` / `spanId`.

| Event | Attributes carried (beyond the identity block) |
|---|---|
| `api_request` | `model`, `input_tokens`, `output_tokens`, `cache_read_tokens`, `cache_creation_tokens`, `cost_usd` (double), `cost_usd_micros`, `duration_ms` (int), `request_id`, `prompt.id`, `speed`, `query_source` |
| `tool_result` | `tool_name`, `tool_use_id`, `success` (`"true"`/`"false"` string), `duration_ms` (string), `tool_input_size_bytes`, `tool_result_size_bytes`, `prompt.id` |
| `tool_decision` | `tool_name`, `tool_use_id`, `decision`, `source`, `tool_source`, `prompt.id` |
| `assistant_response` | `model`, `response_length`, `request_id`, `message.uuid`, `prompt.id` |
| `user_prompt` | `prompt_length`, `prompt` (redacted), `message.uuid`, `prompt.id` |
| `mcp_server_connection` | `status`, `transport_type`, `server_scope`, `duration_ms` |
| every event | `session.id`, `event.name`, `event.timestamp` (ISO-8601 UTC ms), `event.sequence`, plus user/org identity attributes |

Two shapes matter for the flatten and are recorded here because nothing else could have discovered them:

1. **`duration_ms` is sometimes a string and sometimes an int** (`"5"` on `tool_result`, `5` on the
   `api_request` `intValue`), so the reader coerces numerically rather than by type.
2. **An event's timestamp is its *end*, not its start.** `api_request` at `18:50:06.468` carries
   `duration_ms=4752` while the prompt that triggered it was at `18:50:01.650` — the event is emitted
   when the request completes. So the flatten sets `end_ts` from the event timestamp and derives
   `start_ts = end_ts − duration_ms`; an event with no duration is instantaneous
   (`start_ts = end_ts`, `duration_ms` empty — never a fabricated zero).

No Bash `command` attribute appeared in this capture because the one tool call was a `Read`. The
receiver reads the command from `command` / `tool_input.command` / `tool.command` where the emitter
supplies one, and leaves the retained command text empty when it does not — a `Bash` row with no
command text classifies as `other`.

## Two further measured findings that changed the implementation

Both were discovered by running the real thing rather than reasoning about it, and both are recorded
here because they contradict an assumption the change was planned around.

### 1. The five-key `env` block does not emit — two exporter-selection keys are required

Running a headless Claude Code session with **exactly** the five keys `tasks.md` 6.2 specifies
(`CLAUDE_CODE_ENABLE_TELEMETRY=1`, `OTEL_EXPORTER_OTLP_PROTOCOL`, `OTEL_EXPORTER_OTLP_ENDPOINT`,
`OTEL_BSP_SCHEDULE_DELAY`, `OTEL_EXPORTER_OTLP_HEADERS`) against a logging listener produced
**zero POSTs**. Adding `OTEL_LOGS_EXPORTER=otlp` (and `OTEL_TRACES_EXPORTER=otlp`) to the same
session produced `/v1/logs` traffic immediately.

`CLAUDE_CODE_ENABLE_TELEMETRY=1` turns collection **on**; the OTel SDK still has to be told **which
exporter** to use, and its default is not OTLP. So `/ptp:telemetry setup` writes **seven** keys, not
five. This is a deliberate, evidence-backed deviation from `tasks.md` 6.2 / `design.md` §6: a
five-key block would have written a configuration that looks complete, passes every preamble gate,
starts a receiver, and records nothing — precisely the failure the gate exists to prevent.

`OTEL_METRICS_EXPORTER` is deliberately **left unset**: the receiver accepts only `/v1/traces` and
`/v1/logs`, and `/v1/metrics` is out of scope for this slice.

The two added keys are exporter *selection*, not telemetry *enablement*, and they do **not** join the
four-key preamble gate (`tasks.md` 7a.1 step 3 stays exactly four keys). `/ptp:telemetry status`
reports their drift alongside the non-gating `OTEL_BSP_SCHEDULE_DELAY` drift, which is where an
"every gate passes but the store is empty" symptom gets diagnosed.

### 2. Known emitter limitation — no `Bash` command text is emitted

A second headless session that made two `Bash` tool calls (`git --version`, `npm --version`) emitted
`tool_decision` and `tool_result` events carrying `tool_name`, `tool_use_id`, `success`,
`duration_ms`, `tool_input_size_bytes`, and `tool_result_size_bytes` — and **no command text at all**
(only its *size*). No other event carries the tool input either.

Consequence, stated plainly: with **this** Claude Code build, a `Bash` row's retained command text is
empty, so `tool_class` derives `other` for it. The name-keyed buckets are unaffected — `Read` →
`read`, `Grep` / `Glob` → `search`, `Write` / `Edit` → `write` — so LLM-vs-tool and
search-vs-read-vs-write remain answerable from real data today; the **`build_test` versus `search`
split for `Bash`** activates the moment an emitter supplies the command (verified against a
command-carrying OTLP body: `rg …` → `search`, `npm test -- --grep …` → `build_test`).

This costs nothing later and needs no re-collection: the derivation inputs live in the raw NDJSON,
and `/ptp:telemetry export` reclassifies the whole store from them once the emitter improves.

## Decision gate (task 1.4)

Bodies are JSON → **continue to task 2 with the bundled receiver**, `scripts/ptp-otel-sink.js`. No
protobuf decoder, no collector configuration, no flatten helper, no supervising process, and no
checkpoint/cursor: tasks 1.4a, 1.4b, 2.1e, and 2.1e1 are not applicable on this branch, and every
task, requirement, and success criterion naming `scripts/ptp-otel-sink.js` names the file that
actually ships.
