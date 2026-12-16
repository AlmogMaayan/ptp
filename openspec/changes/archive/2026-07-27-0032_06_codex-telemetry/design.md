# Design — 0032_06_codex-telemetry

Drill-down behind `proposal.md > Design`. Two things carry the weight here: the selector that makes this
change reviewable, and the epic's second attribution algorithm.

## 1. The selector, and why the change is built around it

```
openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md   ← the ONE authoritative input
  (fallback: openspec/changes/archive/<date>-0032_05_codex-telemetry-scope-spike/decision.md)
              │
              ├── "repository-scoped mechanism"  ──▶ Shape R (full fine-grained slice)   ◀── SELECTED
              ├── missing / "no outcome"         ──▶ STOP at task 1.1
              ├── shape R w/ no record-level
              │   origin discriminator           ──▶ STOP at task 1.1/1.4a (record self-inconsistent)
              └── unmet blocking prerequisite    ──▶ STOP at task 1.6
```

**Resolved (task 1.3).** The record selects **outcome 1 — the repository-scoped mechanism**, so **shape R
is live**. The coarse outcome was not selected and its clauses have been deleted from this document and
the other four forward-looking artifacts. The pinned `codex-cli 0.145.0` matches the installed version.

**✅ BP-1 satisfied — stopped at task 1.6, then resumed (see §3's resolution note and `tasks.md`).** The
record's **BP-1** — the established discriminator `service.name = codex_exec` is **not recoverable from
the persisted raw record** — is labelled a **blocking prerequisite** and was **unmet** on the first apply
run, which correctly stopped after §§1–2 and the §1a transcription. The prerequisite re-opened as the
separately authorized baseline change **`0032_07_raw-record-service-name`**, never by routing on a
substitute and never by re-opening the configuration-scope question. That change landed: `projectSource`
now persists the OTel **resource** attribute `service.name` as the raw-only field `service_name` on every
record of both signals, read from the resource scope so a record-level attribute cannot shadow it. The
discriminator is recoverable, so sections 3–6 are now implemented as described. **This change adds no
field** — it reads the one `0032_07` persisted — and honors that change's absent-key reader rule: an
absent `service_name` key on a pre-`0032_07` raw line is equivalent to an **empty** one, never a
malformed entry, and key presence is never the discriminator test.

**Two paths, one record.** The record lives with its change folder, so once that slice is archived the
same file must be read from the archive. Resolution is active path first, archived path second, and
"absent" only when neither exists — otherwise archiving the predecessor would make this slice stop for a
record that is right there.

The predecessor `0032_03_codex-telemetry` was **question-conditioned**: "if the spike finds X, then …",
where nobody knew whether X. No reviewer can check that, which is why its review capped out.

This change is **decision-conditioned**: "implement the shape the record selected". That is checkable
the moment the record exists, and at implementation time exactly one branch is live. The difference is
not prose quality; it is that the unknown has been moved into a change whose end state is knowable.

Consequently task group 1 is not ceremony. It reads the record, writes the live shape into these
artifacts, and deletes the unselected shape's clauses from them — so the change that gets implemented
and reviewed is single-shaped even though the change that got *planned* had to describe two.

**Version pinning matters here.** The record pins the Codex CLI version it tested. The re-fit compares
that against the installed version and reports a mismatch rather than proceeding, because an answer
about a different build is not an answer.

**Escalations carry their own label, and this slice obeys it.** The record labels each escalation either
an **advisory consequence** or a **blocking prerequisite**, and states that obligation imperatively —
precisely so a successor cannot file a prerequisite as an out-of-scope note and quietly continue. So:

| Label | What this slice does | Example |
|---|---|---|
| Advisory consequence | Note it as out of scope and proceed | Token/cost fields unobtainable; a span-name-mapping shortfall |
| Blocking prerequisite | **STOP and report** before implementing the dependent part | Origin discriminator present on the wire but not recoverable from the persisted raw record; an unresolved residual OTLP-encoding re-check |
| Unlabelled | Treated as **blocking** | — |

The asymmetry is not stylistic. A column shortfall leaves the feature working with an empty cell; a
non-recoverable discriminator leaves §3's positive routing with nothing to route on, so implementing
"around" it means falling back to the negative predicate this design forbids by name. And an unmet
prerequisite is never answered by re-opening the configuration-scope question — the outcome settled it
and stays binding; the prerequisite re-opens through a separately authorized change.

## 1a. Transcribed decision-owned facts (task 1.4)

Everything in this section is **owned by the decision record** and is reproduced here so the
implementation works from a recorded observation rather than a guess. Nothing here is derived: task 2.2 is
where this change derives and pins the canonical rendering from these facts. Section references are to
`openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md`.

### 1a.1 The selected configuration target

**Mechanism M1 — the Codex CLI's `-c` / `--config` per-invocation override, carrying dotted `otel.*`
keys, appended to the `codex exec` invocation** (record §Consequences, "Configuration target"). No file is
written anywhere, no environment variable is set, and **no `~/.codex/config.toml` write of any kind**
occurs.

*Observed configuration keys* (§1a, read from the binary's embedded serde metadata and then exercised on
the wire): the `[otel]` block carries `log_user_prompt`, `environment`, `exporter`, `trace_exporter`,
`metrics_exporter`, `span_attributes`, `tracestate`; `OtelExporterKind ∈ { none, statsig, otlp-http,
otlp-grpc }`; the `otlp-http` variant carries `endpoint`, `headers`, `protocol`, `tls`; and
`OtelHttpProtocol ∈ { binary, json }`.

*Observed precedence*, established by conflict rather than read (§1c):
**`-c` override > `-p` profile layer > `$CODEX_HOME/config.toml`** (E2, E5b, E7). The one recorded caveat:
the base layer in every conflict pair was a **scratch** `$CODEX_HOME/config.toml` rather than the user's
real `~/.codex/config.toml`, which the record states explicitly as a substitution.

*The shape exercised throughout the spike* (§Invariant accounting), reproduced because task 2.2 derives
the canonical rendering from it and not from a conceptual key list:

```
-c otel.environment="<ledger run_id>"
-c 'otel.exporter={"otlp-http"={endpoint="http://127.0.0.1:<port>/v1/logs",protocol="json",headers={"x-ptp-store-token"="<store credential>"}}}'
```

### 1a.2 The mechanism's **form**, and what sections 2, 5 and 6 must be re-fit to

M1 is a **purely per-invocation mechanism with no Codex configuration file of its own**. Task 1.4's third
form therefore binds, and this is **not** a reason to stop — refusing it would be a criterion invented
after the decision. Concretely:

| Where the plan says "the selected target" | What it means here |
|---|---|
| §4 / tasks 2.1–2.7 file-shaped clauses — parse-refusal, managed-key replacement, absent-file creation | bind to the **repository-scoped ptp telemetry-consent record under `<telemetry.root>`**, not to a Codex configuration file; there is no Codex file to preserve, parse, or create |
| the thing `setup` consents to and writes | that consent record, written **only** on confirmation; declining writes nothing, and the absence of an affirmative record is what withholds the wiring |
| what makes the wiring take effect | the `codex exec` construction appends the recorded `-c otel.*` arguments **only while that record says consent was given** — never inferred from the credential file, never appended unconditionally |
| §6 / task 5.1 check 2 "configuration present" | the telemetry-consent record; checks 3 and 4 read the endpoint and credential of the wiring that record authorizes |
| §6 / tasks 6.1–6.2 documentation | the README and `commands/telemetry.md` document the telemetry-consent record, the credential source, and the per-invocation wiring — **not** a configuration file, which would misdescribe what shipped |
| task 2.7 "protect the credential at rest" | no file carries it, so the ignored-and-untracked precondition has no target; what replaces it is disclosure of the **real** residual exposure the record names — the `-c` arguments are visible in any process listing and in Codex's own session record |

That consent record is **not** the run gate the invariant forbids: it governs only whether telemetry
wiring is appended to an invocation `codex.mode` has already decided to make, so it cannot disagree with
`codex.mode` about whether Codex ran. A run without consent produces no Codex rows and is otherwise
identical. Exactly one contract is implemented; never both.

### 1a.3 The attribution mechanism

The record satisfies **both** routes and names them as alternatives (§Decision):

- **Foreign-Codex exclusion** was met **via Q1's scoping route** — E3 (5 captures with the `-c` overrides)
  against the negative control E4 (0 captures without them), same repository and working directory. This
  is what makes window containment trustworthy rather than merely plausible.
- **The join key** is the **Q2 correlation value**, carried into the consequences as the join key rather
  than as a selection criterion: the ledger run's **existing `run_id`**, set as
  `-c otel.environment="<run_id>"`, arriving as the **resource attribute `env`** on every record of both
  signals (E6: 8/8 `resourceSpans` groups, 11/11 `resourceLogs` groups; E9 with a run-id-shaped value).

So section 3 implements the **correlated branch** as the primary join — `run_id` match with the ledger
window as a consistency check — with the scoping route independently established as the reason a
containment fallback is admissible at all.

**One reconciliation section 3 must settle before it is implemented**, recorded here rather than silently
resolved: the record states that "the baseline's existing ledger-window attribution remains the fallback
for records that carry no correlation value" (§2c), while this design's correlated branch sends a group in
which **no** member carries a correlation value to `_unattributed/` rather than matching it by window.
Both are defensible under proven scoping and they are not the same rule. It is flagged, not decided here.

### 1a.4 The correlation value's extraction, at ingest and on re-export

The record treats re-resolvability as decisive and qualifies it under task 3.3 **case (a)** — *no new
field on either record* (§2c):

- **At ingest.** `scripts/ptp-otel-sink.js`'s `flattenTraces` / `flattenLogs` already merge **resource
  attributes into the per-record attribute map** they project from — `attrsToMap(span.attributes,
  {…resourceAttrs})` — so resource `env` is readable from the incoming payload with no new plumbing. Its
  value is resolved into the raw record's **existing** `run_id` field.
- **On a later `export`.** `run_id` is itself a **ledger key** (`0032_01`'s open and close lines are
  paired by it), so a persisted record carrying it is re-joinable against `runs.ndjson` by that key alone.
- **The behavior change this slice owns.** The record is explicit that this is *not* inherited working:
  the baseline's `attributeRecords` pass today **overwrites** `run_id` from the ledger-window join and
  **blanks** it when no window contains the record, so a transported `run_id` arriving in resource `env`
  is currently discarded. Making it survive is a behavior change to `scripts/ptp-otel-sink.js`'s
  attribution pass that `0032_06_codex-telemetry` must implement. It is **not** a schema change, which is
  why case (a) holds and M1 is not a no-go.
- **The persisted raw record's field set is closed:** the 26 projected fields plus exactly two raw-only
  extras, `bash_command` (a `{text,truncated}` value) and `raw_span_name`.

### 1a.5 The record-level origin discriminator, and its durability

| Property | Value (§3a, §3b) |
|---|---|
| Key | **`service.name`** |
| Value | **`codex_exec`** |
| Position | **resource attribute**, on **both** the log and the trace signal |
| Provenance | **Codex-emitted** — not ptp-set, so `setup` writes nothing for it to appear |
| Coverage | E6: 8/8 `resourceSpans` groups and 11/11 `resourceLogs` groups; present on every record of every group captured |
| Separability | established by **paired comparison against a real Claude-originated record** (route (a), experiment E8, exit 0, 26 log records): Claude Code emits `service.name = claude-code` on 26/26 records of the **same OTLP signal** at the **same structural level** |
| **Recoverable from the persisted raw record** | **NO** — `projectSource` writes only the 26 fields plus `bash_command` and `raw_span_name`; `service.name` maps to none of them and is read then dropped (§3a) |

The recorded fallback, should a future Codex build change `service.name`, is ptp-set
`-c otel.span_attributes={"ptp.cli"="codex"}` → span attribute `ptp.cli` — **spans only**, and with its
separability against Claude **not determined** (§3c), so the record calls it a starting point the
successor must itself establish, never a ready substitute. `otel.environment` → resource `env` is
explicitly **not** a fallback: it is a single scalar already committed to carrying the `run_id` join key.

The non-recoverability is escalated by the record as **BP-1, a blocking prerequisite**; task 1.6 acts on
it.

**Post-record fact, not a transcription.** The table row above is what the decision record observed and
is left as the record wrote it. It has since been **overtaken by
`0032_07_raw-record-service-name`**: `projectSource` now returns `service_name` as a third raw-only
`extras` key, read from the OTLP **resource** attribute map threaded through as `source.resourceAttrs`
(unmerged, so a span- or log-level `service.name` cannot shadow it) and persisted verbatim by
`appendRawEntry`. Recoverability is therefore **YES** as of that change, and §3 routes on it. The one
reader obligation `0032_07` attaches: an **absent** `service_name` key — every raw line written before it
— is equivalent to an **empty** field, and key presence is never the test.

### 1a.6 The `span_kind` catalogue and the per-column sources

*Log events* (§7a — the signal carrying Codex's timing data):

| `event.name` | Class | Observable ground truth |
|---|---|---|
| `codex.sse_event` | **LLM** | `input_token_count` / `output_token_count` / `reasoning_token_count`; `event.kind = response.completed` |
| `codex.tool_result` | **tool** | `tool_name`, `call_id`, `duration_ms`, `success` |
| `codex.tool_decision` | **tool** | `tool_name`, `decision`, `call_id` |
| `codex.api_request` | **other** | deliberately not LLM — its `endpoint` is `/models`, an HTTP metadata/auth call |
| `codex.turn_ttft`, `codex.websocket_request`, `codex.websocket_connect`, `codex.startup_phase`, `codex.user_prompt`, `codex.conversation_starts`, and one unnamed exporter-housekeeping record | **other** | classification would rest on the name alone |

*Spans* (§7b — emitted only when `otel.trace_exporter` is configured):

| Span name | Class | Observable ground truth |
|---|---|---|
| `session_task.turn` | **LLM** (turn aggregate) | `codex.turn.token_usage.*` plus `model` |
| `shell_command` | **tool** | `tool_name = shell_command`, `call_id`, `aborted` |
| `handle_responses` | **other** | **mixed per instance** — 6 instances carry `gen_ai.usage.*`, 10 carry `tool_name`; the name carries no single class, so `span_kind` must key off per-record attributes, which the baseline's name-keyed `spanKindFor` cannot do |
| `run_sampling_request`, `try_run_sampling_request`, `model_client.stream_responses_websocket`, `get_model_info`, `built_tools` | **other** | a `model` attribute and nothing else discriminating |
| every other observed name (`append_items`, `persist_rollout_items`, `receiving`, `auth`, `handle_tool_call`, `dispatch_tool_call_with_terminal_outcome`, `codex.exec`, `run_turn`, and the remaining Rust `tracing` internals) | **other** | by the record's stated **rule**: any name carrying no `model`, `tool_name`, or token attribute is `other`. The classification is complete; only the low-count enumeration is partial |

*Per-column sources* (§7c, §Q6) — **noted individually, because availability is per column**:

| Column | Availability | Source path recorded |
|---|---|---|
| `model` | **available** | log attribute `model` (observed `gpt-5.6-sol`) on most Codex log events; span attribute `model` on several spans. The baseline reads `model` first, so it populates |
| `tool_name` | **available** | log attribute `tool_name` on `codex.tool_result` / `codex.tool_decision`; span attribute `tool_name` on `shell_command` and `handle_responses`. Observed value `shell_command`. The baseline already reads the key `tool_name` |
| `tool_class` | **derives `other` for every Codex record** | not emitted; the baseline derives it from `tool_name` plus retained `Bash` command text, and Codex's command text sits in an `arguments` attribute the baseline neither reads nor retains outside `tool_name === 'Bash'` (**A-4**, advisory) |
| `input_tokens` | **available in the source data** | span `gen_ai.usage.input_tokens` (`handle_responses`, 6 occurrences); span `codex.turn.token_usage.input_tokens` (`session_task.turn`); log `input_token_count` (`codex.sse_event`, 7). The baseline already aliases `gen_ai.usage.input_tokens`, so the **span-side** key needs no mapping change; the **log-side** `input_token_count` is not read at all |
| `output_tokens` | **available in the source data** | symmetric: `gen_ai.usage.output_tokens`, `codex.turn.token_usage.output_tokens`, log `output_token_count` |
| `cost_usd` | **UNAVAILABLE — no source at all** | an exhaustive key sweep for `/token\|cost\|usage\|price/i` over every captured span and log record returned no cost-bearing key. Codex emits token counts and no cost (**A-3**, advisory) |

Both token columns are gated behind **A-2**: the baseline's `spanKindFor` strips only the
`claude_code.` prefix, so **every** Codex name falls through to `span_kind = other` today, and the LLM
columns are gated on `LLM_KINDS = { llm_request, api_request }` — which no Codex record currently reaches.
Extending that mapping is what task 3.7 does.

### 1a.7 Advisory consequences, transcribed (task 1.6 handling: note and proceed)

- **A-1 — the endpoint path is used verbatim.** Codex does **not** append `/v1/logs` or `/v1/traces`;
  `scripts/ptp-otel-sink.js` accepts only those two exact paths. `setup` must configure **full paths**:
  `otel.exporter.otlp-http.endpoint = "http://127.0.0.1:<port>/v1/logs"` and, if traces are wanted,
  `otel.trace_exporter.otlp-http.endpoint = "http://127.0.0.1:<port>/v1/traces"`. Demonstrated in E9.
- **A-2 — `span_kind` is `other` for every Codex record today**, and the LLM columns are gated on
  `LLM_KINDS`; extending the mapping is routed through a separately authorized change.
- **A-3 — `cost_usd` has no Codex source.**
- **A-4 — `tool_class` derives `other` for Codex.**
- **A-5 — `otel.span_attributes` reaches spans only** (932/932 spans, 0/35 log records); any per-record
  value wanted on the **log** signal must go through `otel.environment` → resource `env`.
- **A-6 — trace volume.** `otel.trace_exporter` produced 932 spans (~2.4 MB across 6 POSTs) for one
  trivial turn, almost all Rust `tracing` internals; treat the trace exporter as opt-in and default to the
  **log** signal, which carries the timing data the epic wants.
- **A-7 — privacy surface.** Codex log events carry `user.email`, `user.account_id`, a `prompt` attribute
  on `codex.user_prompt`, and `arguments` / `output` on `codex.tool_result` — the last two **even with**
  `otel.log_user_prompt = false`. What the receiver retains is a deliberate decision.
- **A-8 — the header name arrives lower-cased** (`x-ptp-store-token`); the receiver's credential check
  must match on the lower-cased name.

## 2. What is unconditional

These do not depend on the decision, so they are stated once and hold however the slice is implemented:

| Invariant | Why it is unconditional |
|---|---|
| No user-global Codex configuration is ever written | This is the exact defect that killed the predecessor: one global file holds one endpoint and one credential while stores, ports, and credentials are per repository, so repository B's setup redirects repository A and A's spans are *accepted* into B's store on B's own credential |
| `codex.mode` is the only authority over whether Codex **runs** | A second *run* authority can disagree with the first, and the resulting failure is a report confidently showing zero Codex time when Codex ran fine. Telemetry-wiring opt-ins — the user's exporter block, or the consent record under a no-configuration-file mechanism — are not that: they change the row set, never whether Codex ran |
| Telemetry never fails, blocks, or alters a ptp command's terminal outcome | The epic's founding constraint; the interactive `setup` write is the baseline's existing carve-out and may non-fatally refuse, always leaving files intact |
| No field is added to the baseline raw record or the ledger record | Those contracts belong to `0032_01_agent-telemetry-tracking` and `0032_02_otel-sink-and-csv`; a need for one is escalated, not authored here |
| The `codex exec` command line changes only by the relaxation the decision record explicitly decided | Deciding a trade in the open is the point; a silent exception is what review rejects |

Note the shape of the first row: shape R satisfies it by writing a *repository-scoped* target — never by
disclosure and never by a documented caveat.

### 2a. The invariant accounting, transcribed (task 1.5)

The decision record **explicitly decided one relaxation**, and this slice inherits it as a decided trade
rather than a silent exception (record §Invariant accounting).

**The invariant relaxed:** *"no telemetry flag, environment variable, or argument is added to any
`codex exec` invocation"* — the rule carried by the deleted `0032_03_codex-telemetry`, whose point was
that a constructed command line is byte-identical with telemetry on or off.

**Exactly what is added:** repeated `-c` arguments on the `codex exec` command line, **confined to the
`otel.*` key space**, in the shape exercised throughout the spike:

```
-c otel.environment="<ledger run_id>"
-c 'otel.exporter={"otlp-http"={endpoint="http://127.0.0.1:<port>/v1/logs",protocol="json",headers={"x-ptp-store-token"="<store credential>"}}}'
```

**No environment variable and no configuration file is added.** The alternative mechanisms that would
have required those — M2 (`CODEX_HOME`) and M3 (`--profile`) — were demonstrated to work and were not
selected.

**The bound on the relaxation, as the record wrote it:** this slice may append `-c otel.*` arguments to a
`codex exec` invocation, **only** those keys, and **only when telemetry is on** — so the command line
stays byte-identical whenever `telemetry.mode` is off, which is the property the invariant was really
protecting. Under the live form a second condition stacks on top: the wiring is appended only while the
repository-scoped telemetry-consent record says consent was given (§4), so a declined or absent consent
also leaves the command line byte-identical.

**Where it is implemented:** the canonical flag-append rule in `skills/ptp-codex-mode/SKILL.md` — by this
slice, not by the spike, which changed no call site. The record's recorded case *for* the relaxation is
that `otel.*` changes only where Codex sends telemetry and nothing about the model, prompt, sandbox,
approval policy, or tool surface, and is per-invocation so it cannot leak into a developer's own session
(E4); its recorded case *against* is that the flags are visible in any process listing and in Codex's own
session record, and that a byte-identical command line is cheap to keep and expensive to recover.

## 3. Shape R — the second join

Slice 2's join asks: *which run's `(session_id, window)` contains this span?* For Codex that fails at the
first term — a separate OS process has its own session identity and its own trace roots.

**Routing is positive, and decided at trace-group scope.** The tempting cheap answer — "whatever matches
no ledger run is Codex" — is wrong in a way that fails silently: a Claude session in this same store that
never ran a ptp command also matches no run, and its spans would be handed to the Codex join and
attributed to whichever Codex window overlapped them in wall-clock time. So routing uses the positive
Codex-origin discriminator the decision record established, applied per trace group before either join, so a
per-record decision cannot split a trace. Group scope means **unanimity**, normalized exactly as the
correlation value is: a group goes to the Codex join only where every member carries the discriminator
and every value agrees. Differing values, and partial presence — some members carrying it, some carrying
none — both send the whole group to `_unattributed/` with the observed values and the missing-member count
in `notes`. Routing on "any positive member" is the tempting shortcut and is wrong for the same reason the
negative predicate is: a group holding one record that is not demonstrably Codex-originated is precisely
the unknown-origin case. Anything neither positively Codex-identified nor Claude-attributable goes to
`_unattributed/` — never to a window it merely overlaps.

**Two live shape-R cases, and a third state that is not one.** The spike's record separates the
discriminator's two failure states because only one of them is repairable — and only one of the three
states below leaves shape R with routing to implement:

| Record says | Routing | Why |
|---|---|---|
| Record-level discriminator established by paired comparison **and** recoverable from the persisted raw record | Route by it | The straightforward case, and the only one shape R implements |
| Established by paired comparison but **not** recoverable from the persisted raw record | **STOP** — blocking prerequisite | Persistence can be repaired, but only by a separately authorized baseline change |
| **No** record-level discriminator at all | Not a shape-R case at all — the repository-scoped outcome would not have been selected | No baseline change can persist an attribute that was never emitted, so the predecessor folds this into the coarse outcome rather than opening a third route |

> **Resolved (task 1.4a): the SECOND case is live.** The record establishes the discriminator
> `service.name = codex_exec` by paired comparison against a real Claude-originated record (§3b,
> experiment E8) — so the record is **not** self-inconsistent and shape R was legitimately selected — but
> §3a records it as **not recoverable from the persisted raw record**: `scripts/ptp-otel-sink.js`'s
> `projectSource` writes only the 26 projected fields plus `bash_command` and `raw_span_name`, and
> `service.name` maps to none of them, so it is read and then dropped. The record escalates this as
> **BP-1, a blocking prerequisite**, and states imperatively that this slice *"SHALL stop and report
> before implementing the routing that depends on it, and SHALL NOT file this as an out-of-scope note,
> SHALL NOT route on the configuration path or on the span-name/attribute catalogue instead, and SHALL
> NOT re-select the coarse outcome to work around it."*
>
> **Consequence at the time, for §3 and for task 3.1: section 3 was not implemented.** Task 1.6 acted on
> the label. Persisting the discriminator is a change to the baseline raw record requiring separate
> authorization, and it is not authored here.
>
> **Superseded — the FIRST case is now live.** `0032_07_raw-record-service-name` is that separately
> authorized change and it landed: `service.name` is persisted as the raw-only `service_name` field
> (resource-scoped read; `bp1-satisfied.md`). The discriminator is now **established by paired comparison
> AND recoverable from the persisted raw record**, which is the first row of the table above — the only
> state in which shape R's routing is implemented. §3 therefore routes by
> `record.service_name === 'codex_exec'`, with an **absent** key read as an **empty** value per
> `0032_07`'s absent-key reader rule.

Merging the two failure states would be the silent failure: "not recoverable" invites a baseline fix,
"never emitted" does not. But neither does "never emitted" open a shape-R route. The
predecessor makes the discriminator's **existence and separability** a selection criterion in its own
right — one that its invocation-level scoping explicitly does *not* satisfy, since scoping excludes a
*foreign Codex* session while the discriminator is what tells a Codex record from a **Claude** record once
both flow through one shared receiver into one store. A record that found no such discriminator would
therefore never have selected the repository-scoped outcome in the first place.

That closes the route this design once contemplated: shape R on proven invocation scoping alone, with the
observed Codex span-name/attribute catalogue standing in as the Codex-versus-Claude separator. It is
foreclosed, and rightly. The configuration path is *invocation-level* evidence about how a process was
launched and puts nothing on a record. The catalogue is a mapping of *kinds of Codex work* to `span_kind`;
it was never established against a real Claude-originated record, so nothing rules out a Claude span
sharing a name or attribute shape with it. Routing on it would be exactly the "successor invents the
separator the record never established" outcome the predecessor's criteria exist to prevent.

Consequently a decision record that names shape R while recording **no** record-level discriminator is
internally inconsistent — the selection contradicts its own criteria — and this slice stops and reports
rather than picking a route. It does not quietly re-open the configuration-scope question either: the
recorded outcome is the one binding answer to it, and a contradiction in the record is re-opened against
the predecessor, not patched here.

The catalogue keeps its real job. Under shape R with a discriminator in hand, origin is already settled
per group; the catalogue then maps span names to `span_kind` so Codex rows separate LLM time from tool
time. A discriminator-bearing group whose name falls outside the catalogue is still Codex — it maps to
`other` with its raw name retained, which is the baseline's own unknown-name rule and an **advisory
mapping gap**, not a stop. What the catalogue never does is decide whether a record is Codex's at all.

**A positive discriminator is necessary and not sufficient.** It proves the telemetry is *Codex's*, not
that it is *the `codex exec` ptp launched*. That gap is exactly what
`0032_05_codex-telemetry-scope-spike` closed, in one of two ways, and shape R uses whichever it recorded:

- **Correlated branch.** The correlation value is normalized at *group* scope first — a group carries one
  value, the one every member carrying a value agrees on — because the never-split-a-trace guarantee
  means the decision cannot be made per record. A group whose members disagree, or where some carry a
  value and some do not, goes wholly to `_unattributed/` with every observed value in `notes`; so does a
  group where none carries one. Only a single-agreed-value group is matched, to the run that `run_id`
  names, with that run's window required to contain the group's usable timestamps as a consistency check.
  Disagreement between the two goes to `_unattributed/` with both recorded — one of them is wrong and
  guessing which is the thing this design forbids. The correlation value is the ledger's **existing
  `run_id`**; a mechanism needing a new field was a no-go at the spike, not something to add here.
- **Scoped-configuration branch.** Window containment alone, permitted **only** where the record proved
  the configuration is readable solely by ptp-launched invocations — which is what makes containment
  trustworthy rather than merely plausible.

**Inherited versus replaced**, stated explicitly because summarizing it as "unchanged" would hide the
one substitution. *Inherited:* trace grouping, missing-`start_ts` handling, the total ordering, and
resolution when exactly one candidate window contains the group — with the candidate set drawn from
`cli=codex` windows. *Replaced:* on the uncorrelated branch, the innermost-window tiebreak. That tiebreak
resolves *nested* windows within one session; `codex exec` shell-outs are serialized within one ptp
session but nothing serializes concurrent sessions in the same repository, and applying it across
sessions would hand one session's Codex time to the other with no trace of the mistake. A group contained
by more than one window therefore goes to `_unattributed/` with the competing `run_id`s in ascending
order. Under the correlated branch this situation does not arise: the `run_id` names the owner.

**Near-miss set.** The baseline defines it with a `session_id`-matching term no Codex run can satisfy, so
a literal reuse would always record an empty set and discard the one debugging artifact a miss leaves
behind. For a Codex group it is the `cli=codex` runs whose window contains at least one usable-timestamp
member, in ascending `run_id` order.

**`agent_role` comes from the ledger, never the span.** Codex appears at two sites with two meanings:

| Site | Sandbox | Owner | `agent_role` |
|---|---|---|---|
| Read-only reviewer | `-s read-only` | `skills/ptp-codex-mode/SKILL.md` | `codex` |
| `main=codex` implementer | `-s workspace-write` | `skills/ptp-run-at-model/SKILL.md` | `main` |

Nothing in a Codex span distinguishes them; the ledger does, because slice 1 recorded the role at the
call site. Collapsing them makes "how long does the reviewer take?" unanswerable — one of the questions
the epic exists to answer.

**`session_id`** carries Codex's own session identity as received, empty when absent. It is recorded
because the fixed 26-column schema has the column, and never joined on; borrowing the shelling-out
Claude session's id would make one column mean two things in one file.

**What a later `export` recovers.** Attribution tests `start_ts`, not arrival time. A span flushed after
its window closed still has a start inside it and attributes normally. A span whose `start_ts` genuinely
lies outside every window resolves identically forever and is **permanently unattributed**. The genuine
misses are those where the *ledger* was incomplete at join time — an open line not yet visible, or a torn
trailing line — and those `export` re-resolves. A missing *close* line is not among them: the baseline
treats an open run as extending to the present, so it attributes immediately.

## 4. Shape R — the configuration write

**The live form (§1a.2): M1 has no Codex configuration file of its own.** The record selected the
per-invocation `-c` override, so nothing is written to a Codex configuration file and the
file-preservation rules below — parse-refusal, managed-key replacement, absent-file creation — bind to the
**repository-scoped ptp telemetry-consent record under `<telemetry.root>`** instead. They are kept in
their general form here because they are the same rules either way; wherever the text below says "the
target", read the consent record.

A mechanism with **no Codex configuration file of its own** needs one extra thing, and it is not a reason
to stop — the record is entitled to select it, and refusing would be a criterion invented after the
decision. What it needs is somewhere for the consent to live: `setup` asks once, and the answer has to
survive to govern a later `codex exec` construction and to be readable by `status`. So `setup` records it
in a repository-scoped ptp telemetry-consent record under `<telemetry.root>`, written only on
confirmation, and the call-site construction appends the wiring only while that record says yes. The two
shortcuts are both wrong: inferring consent from the credential file configures a user who declined, and
wiring unconditionally makes declining meaningless.

That record is **not** the second gate the no-gate invariant forbids, and the distinction is worth being
precise about. The invariant is about *whether Codex runs*, and `codex.mode` alone still decides that.
This record decides only whether telemetry wiring is appended to an invocation that has already been
decided on, so it cannot disagree with `codex.mode` about whether Codex ran — a run without consent just
produces no rows, which is rung 2 of the ladder. The contracts are alternatives, never both.

Every rule below is about not damaging what the user already has, applied to the consent record as the
written target:

- **Separate consent**, not folded into the Claude-side `settings.local.json` confirmation. Declining
  leaves the Claude side fully working and the target byte-identical.
- **Gated on the credential file, not the Claude-side answer.** The step proceeds whenever
  `<telemetry.root>/.ptp-telemetry-credential` exists — including on a re-run where the Claude-side write
  is declined, since the baseline mints the credential once and reuses it. Only when no credential file
  exists does it report that it cannot produce a working configuration, write nothing, and mint nothing.
- **Diff against what is actually there**, so an existing exporter is never silently repointed.
- **Managed-key replacement, not block replacement.** The change enumerates the keys it owns, replaces
  exactly those, and preserves every other key — *including unmanaged keys inside the same block*.
  Whole-block replacement would delete options the user set there, which is the same destruction the
  diff rule exists to prevent.
- **Refuse rather than overwrite** a file that does not parse; **create** an absent file and any missing
  parent directory only on confirmation.
- **Carry the credential, redacted — and protect it at rest.** The store's existing `x-ptp-store-token`
  is reused and never re-minted, and shown in the diff as present-but-redacted. Redaction covers the
  *display*, not the artefact. **Under the live form (§1a.2) the credential is never written to a Codex
  configuration file at all** — it travels on the `codex exec` command line inside the `-c otel.exporter=…`
  argument — so the ignored-and-untracked precondition has no target and is replaced by disclosure of the
  exposure the record actually names: those arguments are visible in any process listing and in Codex's
  own session record. Where a future mechanism does write a file inside the repository, the file rules
  return in full: use credential indirection where the mechanism offers one, otherwise require the target
  to be both ignored **and untracked** — ignore rules do nothing for a file already in the index — refuse a
  tracked target with remediation guidance rather than untracking a user's file for them, and state
  plainly in the consent text that a store credential is going to that path in cleartext. Treating
  redacted output as the protection would be the same category error as treating disclosure as scope
  control. The credential is
  load-bearing, not hardening: of the batches that survive the baseline's `telemetry.mode` and port-drift
  gates — which accept-and-discard ahead of it — the receiver rejects every credential-less one before
  writing anything.
- **Claim only what a write can establish.** `setup` starts no Codex process, so it never claims the
  installed Codex will transmit the header; where the version or documented schema makes that
  determinable it may say so, otherwise the result is *written but unverified end to end*. Here the record
  **does** make it determinable — §2d observed `x-ptp-store-token` on every captured request from
  `codex-cli 0.145.0`, lower-cased (**A-8**) — so `setup` may state header support for that pinned version
  while still not claiming delivery.

The rendering is pinned **once** in `skills/ptp-telemetry/SKILL.md` as a single canonical block that the
writer, the `status` parser, and the README example all consume. A conceptual key list is insufficient
for the same reason the baseline pins its wire contract: writer and reader are separate contracts, and
two renderings that both satisfy the prose can fail to parse each other.

## 5. Shape R — the degradation ladder, and why still no gate

`skills/ptp-codex-mode/SKILL.md` already resolves `codex.mode` ∈ `auto | required | off`, already decides
whether a Codex phase runs, and already forbids a silent skip. The ladder is a consequence of that, not a
new design:

1. **`off`, or `auto` with the CLI absent** — no process, nothing to attribute, no rows; the existing
   non-silent-skip rule already guarantees the absence is stated.
2. **Codex runs, telemetry unconfigured** — the ledger still brackets the process, so wall time survives
   for `0032_04_telemetry-report` to present. This slice defines no presentation surface of its own for
   it.
3. **Configured but credential-rejected** — the same outcome as rung 2, and the dangerous one: from
   outside it looks like success, because the receiver rejects those batches without leaving even an
   unattributed record. Hence the credential belongs in what `setup` writes and in what `status` checks.
4. **`required` with the CLI absent** — the existing mode resolution's own behavior, wholly unchanged;
   listed because a ladder claiming to enumerate the states cannot skip one of the three modes.
5. **`codex mcp-server`** — ptp does not use it and configures no telemetry for it; out of scope, and
   nothing stronger is asserted about it.

Metrics are deliberately not a rung: the baseline receiver serves `/v1/traces` and `/v1/logs` and
nothing answers `/v1/metrics`, so no metrics exporter is configured at all. Calling that a degradation
would imply a signal is being collected and lost.

Every rung degrades a row set or nothing. None degrades a ptp command.

## 6. Shape R — the status preflight

Four read-only checks, none of which invoke Codex: is `codex` on `PATH`; is the configuration present at
the selected target; does its endpoint match the resolved `telemetry.port`; does its credential match the
store's. Checks 2–4 read whichever durable artifact the selected form provides. A directly-selected file:
that file. Wiring that *names* a file: both halves must hold — the wiring points at the expected
repository-scoped path **and** that file holds the managed block, since wiring aimed elsewhere and an
orphaned correct file each yield zero rows — with endpoint and credential read from that file. No
configuration file of its own: the telemetry-consent record, plus the endpoint and credential source of
the wiring that record authorizes. Same count, same verdicts, same redaction — the last a verdict with neither value printed, mirroring the credential verdict `status`
already reports for the Claude side.

**Under the live form (§1a.2)** the third case is the one that binds: check 2 reads the repository-scoped
ptp telemetry-consent record under `<telemetry.root>`, and checks 3 and 4 resolve the endpoint and the
credential the `-c otel.*` wiring that record authorizes would carry — the endpoint being the full
`http://127.0.0.1:<port>/v1/logs` path A-1 requires, and the credential being
`<telemetry.root>/.ptp-telemetry-credential`.

Checks 3 and 4 exist because of one silent failure reached two ways — a `telemetry.port` change after
setup leaving a stale endpoint, or a stale credential the receiver will reject — and either way Codex
spans simply stop arriving with no error anywhere.

The verdict is scoped honestly: all four read `PATH` and a file, so a fully-matching result reports
**configured; delivery not verified**, never that Codex is emitting or the receiver is accepting. It
detects a configured value that *will* be rejected, which is a weaker and different statement from
detecting rejected batches — conflating them would let a green preflight coexist with an empty store.

## 8. Testing approach

**Unconditional:** no user-global Codex configuration exists anywhere after the change; no telemetry
gate exists in config, skills, or commands; no field was added to the baseline raw record or the ledger
record; `status` reports the Codex state; the artifacts name the live shape and carry no clause of the
unselected one.

**Shape R:**

1. **Setup, declined:** the target is byte-identical and the Claude-side setup still completed.
2. **Setup, pre-existing block:** the diff targets it, and unrelated keys survive — including an
   unmanaged key *inside* the block, byte-for-byte.
3. **Setup, malformed file:** refused without overwrite. **Absent file:** created on confirmation only.
4. **Credential:** the written configuration carries the store's existing credential, the diff redacts
   it, and a batch sent without it is rejected by the receiver with no row and no unattributed record.
5. **Join:** with a synthetic `runs.ndjson` holding one `cli=codex` window, a Codex-shaped group inside
   it carries that run's epic, change id, command, and `agent_role=codex`.
6. **Foreign Codex:** telemetry that overlaps a ptp window but carries no valid invocation proof is left
   unattributed — with the correlated branch additionally covering missing, wrong, and
   window-inconsistent `run_id` values.
7. **Routing:** a record not carrying the record-level origin discriminator the decision established goes
   to `_unattributed/` even when a Codex window overlaps it in time and even when its span name matches
   the recorded catalogue; a group whose records disagree is not split.
8. **Concurrent windows (uncorrelated branch):** a group contained by two windows goes to
   `_unattributed/` with both `run_id`s, not to an innermost-window pick.
9. **Recovery:** a span whose `start_ts` is genuinely outside every window is still unattributed after a
   later `export`; one missed only because the run's open line was not yet visible is attributed by it.
10. **Roles:** a `main=codex` window yields `agent_role=main`; a reviewer window yields `codex`.
11. **Mapping:** Codex rows' `span_kind` separates LLM from tool time; an unmapped name in a group
    identified as Codex by the record-level origin discriminator still maps to `other` with the raw name
    retained, while a group the discriminator did not identify stays unattributed and yields no row —
    a catalogue hit never substitutes for the discriminator.
12. **Preflight:** deliberate port and credential mismatches are each reported, no credential value is
    printed, and no Codex process starts.

## 9. Rollback

Restore the configuration target to the state the consent diff showed before the write —
which is *not* the same as deleting the block, since setup may have modified a block the user already had
for their own tooling, and a blanket removal would destroy their configuration rather than reverse ours.
Where the block did not exist beforehand, removing it is the restoration. If the selected mechanism added
per-invocation wiring, rolling back also removes that wiring while leaving every unrelated user setting
intact. Either way Codex rows stop arriving, ledger wall time continues, and every other slice is
unaffected — there is no gate, no schema change, and no report dependency to unwind.
