# Decision record — Codex telemetry configuration scope and invocation attribution

**This is the deliverable of `0032_05_codex-telemetry-scope-spike` and the single authoritative input
`0032_06_codex-telemetry` reads.** Canonical path:
`openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md`. It travels with the change folder, so
after archiving the same file is read from
`openspec/changes/archive/<archive-date>-0032_05_codex-telemetry-scope-spike/decision.md`. A consumer
resolves the active path first and the archived path second, and concludes "absent" only when **neither**
exists.

## Header

| Field | Value |
|---|---|
| Date | 2026-07-27 (UTC) |
| Codex CLI version | **`codex-cli 0.145.0`**, as reported by `codex --version` (exit 0). Binary: `@openai/codex-win32-x64` `…/bin/codex.exe`. Emitting OTel SDK: `opentelemetry` Rust `0.31.0` (`user-agent: OTel-OTLP-Exporter-Rust/0.31.0`) |
| Host OS | Windows 11 Pro 10.0.26200 (shell `MINGW64_NT-10.0-26200`, Git Bash 3.6.4) |
| Claude Code version used for the Q3 paired comparison | `2.1.220` (from the captured `service.version` resource attribute) |
| Sibling encoding decision evaluated against | **Recorded.** `openspec/changes/0032_02_otel-sink-and-csv/spike/OUTCOME.md` — *"the `http/json` branch ships"*. Q5 is therefore evaluated under task 6.2's **"baseline encoding already recorded"** criterion state, not the two-candidate state |
| Baseline slices' implementation state | `0032_01_agent-telemetry-tracking` and `0032_02_otel-sink-and-csv` are both fully implemented (all `tasks.md` items `[x]`; `scripts/ptp-otel-sink.js` exists in the working tree) |

**Redaction rule applied throughout.** This record quotes attribute *names*, span/event *names*, header
*names*, and shapes. It never quotes content read out of a captured body that is prompt-adjacent or
identifying — the `prompt`, `arguments`, and `output` attribute values, and the `user.email` /
`user.account_id` attributes were all observed and are all deliberately not reproduced here. No
credential value appears: every header value used in the experiments was a synthetic sentinel, and no
real ingestion credential was ever configured.

## Method

**Capture harness (task 1.5).** A throwaway Node listener (`listener.js`) in a scratch directory outside
the repository tree, bound `127.0.0.1:45318` — deliberately distinct from the resolved `telemetry.port`
of `4318` (`scripts/ptp-otel-sink.js` `DEFAULT_PORT`). It accepts any path, parses nothing, rejects
nothing, answers `200` to everything, and writes per request the method, path, **all** raw headers with
their wire casing, `Content-Type`, and the raw body bytes. It is **not** `scripts/ptp-otel-sink.js`: this
spike had to observe what Codex sends including bodies that sink would reject, and could not depend on
that sink running.

**Harness verification (task 1.6).**
`curl -X POST http://127.0.0.1:45318/v1/traces -H 'Content-Type: application/json' -H 'x-ptp-store-token: SENTINEL-HARNESS-CHECK' --data '{"resourceSpans":[…]}'`
→ HTTP 200, and the recorded capture's `rawHeaders` contained `"x-ptp-store-token","SENTINEL-HARNESS-CHECK"`.
So every later negative is a fact about the emitter, not about the harness.

**Capture-completion protocol (task 1.7), binding on every experiment below.**

1. **Reset** the capture directory before each run, so captures belong to exactly one invocation.
2. **Run to completion** and record the process **exit status**. A failed or interrupted run is recorded
   as *not determined*, never as a negative.
3. **Wait for the exporter** by process exit, then a **fixed grace period of 20 seconds** — stated as a
   number so a re-run reproduces the window.
4. **Classify every negative** as either **zero requests captured** or **requests captured with the
   field/header/attribute absent**. Only the second is evidence about that field.

The protocol bound the Claude-originated comparison run (E8) identically, reading `claude`'s exit status
in place of `codex exec`'s.

**Isolation.** Every Codex invocation ran with `CODEX_HOME` pointed at a **scratch** configuration home
outside the repository tree. `~/.codex/config.toml` was **read** (for the model name that this account can
actually use) and never written. The scratch homes carry a copy of `auth.json` so the runs can
authenticate; that copy lives only in the scratch directory.

**Enumerated watch set (task 1.2), written here so task 7.1 compares a named set rather than an
intention.** 45 paths, snapshotted before (`2026-07-27T06:08:50.518Z`) and after:

- `~/.codex/config.toml`;
- **every other entry directly under `~/.codex/`** — files hashed (`sha256`), directories recorded as
  existing: `.app-server-state-reconciled-v1`, `.codex-global-state.json`, `.codex-global-state.json.bak`,
  `.personality_migration`, `.sandbox/`, `.sandbox-bin/`, `.sandbox-secrets/`, `.sandbox_migration`,
  `.tmp/`, `AGENTS.md`, `auth.json`, `cache/`, `cap_sid`, `computer-use/`, `goals_1.sqlite`,
  `goals_1.sqlite-shm`, `goals_1.sqlite-wal`, `history.jsonl`, `installation_id`, `log/`,
  `logs_2.sqlite`, `logs_2.sqlite-shm`, `logs_2.sqlite-wal`, `memories/`, `memories_1.sqlite`,
  `models_cache.json`, `node_repl/`, `plugins/`, `process_manager/`, `prompts/`, `rules/`, `sandbox.log`,
  `session_index.jsonl`, `sessions/`, `skills/`, `sqlite/`, `state_5.sqlite`, `superpowers/`, `tmp/`,
  `vendor_imports/`, `version.json`, `visualizations/`;
- `~/.claude/ptp/config.json`;
- `E:\git\AlmogMaayan\ptp\.claude\ptp\config.json` (recorded **absent** in the before-state).

**Environment note recorded before the spike began:** a long-lived `codex.exe` (PID 57444) was already
running on this host and mutates `~/.codex/` runtime state independently of this spike. This is relevant
to the isolation report below and is recorded here rather than discovered there.

**Experiments run.** Every one used `codex exec --skip-git-repo-check -s read-only`, from the repository
working directory `E:\git\AlmogMaayan\ptp`, with `CODEX_HOME` set to a scratch home. Two scratch homes:
`h_base` (a config with **no** `[otel]` block — the stand-in for a developer's default configuration) and
`h_otelB` (the same plus an `[otel]` block whose exporter endpoint is the sentinel `…/B`). A profile file
`spikeprof.config.toml` in a scratch home carries a third sentinel `…/P`. The `-c` overrides always point
at sentinel `…/A`.

| id | mechanism(s) applied | exit | captured | where |
|---|---|---|---|---|
| E1b | base `$CODEX_HOME/config.toml` only | 0 | 3 | all `/B` |
| E2 | base file (`/B`) **and** `-c` (`/A`) | 0 | 3 | all `/A`, none `/B` |
| E3 | `-c` only, base file has no `[otel]` | 0 | 5 | all `/A` |
| **E4** | **none — negative control** | 0 | **0** | — |
| E5a | `-p spikeprof` only (`/P`) | 0 | 8 | all `/P` |
| E5b | `-p spikeprof` (`/P`) **and** `-c` (`/A`) | 0 | 4 | all `/A`, none `/P` |
| E7 | base file (`/B`) **and** `-p spikeprof` (`/P`) | 0 | 3 | all `/P`, none `/B` |
| E6 | `-c` representative run: `otel.exporter`→`/A`, `otel.trace_exporter`→`/T`, `otel.span_attributes`, one provoked shell tool call | 0 | 19 | 13 `/A` (35 log records), 6 `/T` (932 spans) |
| E8 | **Claude Code** comparison run, env vars only | 0 | 1 | `/v1/logs` (26 log records) |
| E9 | `-c` with endpoints written as full paths `…/v1/logs` and `…/v1/traces` | 0 | 6 | 5 `/v1/logs`, 1 `/v1/traces` |

Two earlier attempts are recorded as *not determined* and superseded rather than counted: an initial E1
exited `1` (`The 'gpt-5.1-codex-max' model is not supported when using Codex with a ChatGPT account`), and
its first re-run hung reading stdin and was force-terminated. Both were re-run to completion as E1b.

---

## Q1 — Can a repository-scoped configuration be supplied per ptp-launched invocation?

**Answer: yes.** Three mechanisms exist on this build; one of them (`-c`) is per-invocation, requires no
file anywhere and no environment variable, and **wins over every other layer**.

### 1a. The installed CLI's own documented configuration surface (task 2.1)

Read from the binary itself — `codex --help` and `codex exec --help`, not from product documentation:

| Surface | Verbatim from the binary's help |
|---|---|
| `-c, --config <key=value>` | *"Override a configuration value that would otherwise be loaded from `~/.codex/config.toml`. Use a dotted path (`foo.bar.baz`) to override nested values. The `value` portion is parsed as TOML."* |
| `-p, --profile <CONFIG_PROFILE_V2>` | *"Layer `$CODEX_HOME/<name>.config.toml` on top of the base user config"* |
| `--ignore-user-config` | *"Do not load `$CODEX_HOME/config.toml`; auth still uses `CODEX_HOME`"* |
| `--strict-config` | *"Error out when config.toml contains fields that are not recognized by this version of Codex"* |
| `CODEX_HOME` | Named by the two entries above as the root of the configuration home; demonstrated below to relocate the whole configuration home |

`codex doctor --json` (run against a scratch home, exit 0) reports installation/auth/app-server health and
resolves every path under `CODEX_HOME`; it publishes no separate precedence statement, so precedence was
established by conflict (§1c) rather than read.

The `[otel]` configuration block's own key set was read out of the binary's embedded serde metadata
(`struct OtelConfigToml with 7 elements`): `log_user_prompt`, `environment`, `exporter`, `trace_exporter`,
`metrics_exporter`, `span_attributes`, `tracestate`; with `OtelExporterKind ∈ { none, statsig, otlp-http,
otlp-grpc }`, the `otlp-http` variant carrying `endpoint`, `headers`, `protocol`, `tls`, and
`OtelHttpProtocol ∈ { binary, json }`. Every one of these was then exercised on the wire rather than
trusted.

### 1b. Candidate mechanisms present on this version (task 2.2)

| # | Mechanism | Exists | Demonstrated by | Cost (task 2.4) |
|---|---|---|---|---|
| **M1** | `-c` / `--config` per-invocation override, dotted `otel.*` keys | yes | E3 (5 captures at the scratch endpoint, exit 0) | **arguments on the invocation** — no file written anywhere, no environment variable |
| **M2** | `CODEX_HOME` environment variable selecting the configuration home, whose `config.toml` carries `[otel]` | yes | E1b (3 captures at `/B`, exit 0) | **an environment variable, plus a whole configuration home** (auth included) that ptp would have to create and maintain |
| **M3** | `-p` / `--profile <name>` layering `$CODEX_HOME/<name>.config.toml` | yes | E5a (8 captures at `/P`, exit 0) | **an argument, plus a file inside `$CODEX_HOME`** — which with the real home is `~/.codex/<name>.config.toml`, a **user-global write**, so M3 is repository-scoped only in combination with M2 |

`--ignore-user-config` and `--strict-config` exist but supply no configuration and are not candidates.

### 1c. Precedence, established by conflict and not by testing each mechanism alone (task 2.4)

Every ordered pair of mechanisms that both exist was run with each layer set to a **distinguishable
sentinel endpoint path**, and the order derived solely from which sentinel arrived:

Every command below is a real invocation, written out rather than left as a bare experiment label, since
task 2.4 asks for **each pair's command**. All share the fixed prefix recorded in §Method —
`codex exec --skip-git-repo-check -s read-only` from `E:\git\AlmogMaayan\ptp` — and differ only in the
layers set, so the pair is legible from the command itself:

| Pair | Command (id) | Sentinel that arrived | Conclusion |
|---|---|---|---|
| base file × `-c` | **E2:** `CODEX_HOME=<h_otelB>` (its `config.toml` `[otel]` endpoint → sentinel `…/B`) **+** `-c otel.exporter={"otlp-http"={endpoint="…/A",…}}` | `/A` (3/3), `/B` never | **`-c` beats the base `$CODEX_HOME/config.toml`** |
| profile × `-c` | **E5b:** `CODEX_HOME=<h_base>` (no `[otel]`) `-p spikeprof` (`spikeprof.config.toml` → sentinel `…/P`) **+** the same `-c otel.exporter=…` → `…/A` | `/A` (4/4), `/P` never | **`-c` beats the profile layer** |
| base file × profile | **E7:** `CODEX_HOME=<h_otelB>` (→ `…/B`) `-p spikeprof` (→ `…/P`), **no** `-c` | `/P` (3/3), `/B` never | **the profile layer beats the base file** |

**Observed precedence order: `-c` override  >  `-p` profile layer  >  `$CODEX_HOME/config.toml`.**

**One scoping limitation, stated explicitly rather than inferred.** The base-config layer in every
conflict pair was a **scratch** `$CODEX_HOME/config.toml`, not the user's real `~/.codex/config.toml`. It
is the *same configuration layer* — the binary's own help text names exactly `~/.codex/config.toml` as
what `-c` overrides, and `CODEX_HOME` only relocates that file — but the real file was never used as the
base layer, because doing so would have required Codex to run against the real configuration home and
write session state inside the enumerated watch set. That substitution is the one respect in which the
precedence result is a substitution rather than a direct observation, and it is recorded here rather than
glossed.

### 1d. Is a viable mechanism scoped to ptp-launched invocations specifically? (task 2.5)

**Yes — established by paired capture with a negative control, not by inspection.**

- **Configured invocation (E3):** same repository, same working directory, `-c otel.*` applied as ptp
  would apply it → exit 0, **5 requests captured** at the scratch endpoint.
- **Control invocation (E4):** same repository, same working directory, byte-identical command **minus**
  the `-c` overrides, standing in for a developer's own session → exit 0, **0 requests captured**.

The control's absent capture counts because task 1.6 had already shown the listener records what it
receives. A second, stronger control is on the record too: **E1b** shows that a session with its *own*
`[otel]` configuration exports to *its own* endpoint (`/B`), and **E2** shows that ptp's `-c` override
redirects only the invocation that carries it — so neither a developer with no telemetry configured nor a
developer with their own telemetry configured reaches ptp's receiver.

### 1e. Q1 verification (task 2.6)

Every Q1 answer above names the command or the labelled experiment that produced it; none is inferred
from documentation alone (the help output in §1a is the binary's own, and each mechanism it names was then
exercised); and `~/.codex/config.toml` was **not written at any point** — see the isolation report.

---

## Q2 — Can a per-invocation correlation value be carried, and is it re-resolvable from the persisted record?

**Answer: yes on the wire, through two carriers, and yes re-resolvable — case (a), no new field on either
record.** Evaluated for **M1**, the mechanism §1 selected; every answer below names it.

### 2a. Transport, observed (task 3.1)

| Carrier | Set by | Arrives as | Coverage observed |
|---|---|---|---|
| `otel.environment` | `-c otel.environment="…"` | **resource attribute `env`** | E6: **8/8** `resourceSpans` groups and **11/11** `resourceLogs` groups. E9 with a run-id-shaped value: resource `env = RUNID-SENTINEL-0002` on the log records |
| `otel.span_attributes` | `-c otel.span_attributes={"ptp.run_id"="…"}` | **span attributes** `ptp.run_id`, `ptp.cli` | E6: **932/932 spans** carry both. **0/35 log records** carry either — `span_attributes` reaches the trace signal only |

Because `0032_02_otel-sink-and-csv`'s receiver ingests **both** signals and Codex's timing events arrive as
**log records**, the carrier that covers both signals is `otel.environment` → resource `env`;
`otel.span_attributes` is the higher-fidelity carrier for the trace signal only. Both are per-invocation:
each is an argument on that one `codex exec`.

**A stand-in value was used deliberately, and what it does not establish is recorded rather than
implied.** `0032_01_agent-telemetry-tracking`'s ledger exists but no ledger run was minted for these
experiments, and `run_id` is an opaque string whose transport cannot depend on its provenance — so the
sentinels `RUNID-SENTINEL-0001` / `RUNID-SENTINEL-0002` stand in for it. The two halves that this
therefore does **not** establish are:

1. that the shelling-out session can mint the value **before** the shell-out, and
2. that it can inject it into the constructed invocation.

Both are recorded as **read from that sibling's record definition (task 1.4), not observed**:
`0032_01_agent-telemetry-tracking/design.md` §… line 36 shows `run_id` as an existing field on both the
open and close ledger lines, and line 146 fixes it as *"minted once at the run's earliest known boundary …
then propagated to every writer"*, with the fan-out case minting it in the workflow. This labelled
third form is used **only** for these two sub-claims and for nothing else in this record.

### 2b. Would carrying it require a new field on the ledger record? (task 3.2)

**No.** `run_id` is an **existing** ledger field (task 1.4, cited above). M1 carries the existing value;
it invents nothing and proposes no field.

### 2c. Wire versus persisted — the decisive half (task 3.3)

`0032_02_otel-sink-and-csv`'s `export` **re-resolves** attribution from the *persisted* raw record, whose
field set is **closed**: the 26 projected fields (`schema_version, epic, change_id, command, phase,
agent_role, agent_label, cli, run_id, session_id, trace_id, span_id, parent_span_id, span_kind, tool_name,
tool_class, model, start_ts, end_ts, duration_ms, success, error, input_tokens, output_tokens, cost_usd,
notes` — `scripts/ptp-otel-sink.js` `CSV_COLUMNS`) plus exactly two raw-only extras (`bash_command` as a
`{text,truncated}` value, and `raw_span_name`).

**Case (a) holds — viable.** The receiver already merges **resource attributes into the per-record
attribute map** it projects from (`flattenTraces` / `flattenLogs` build `attrs` as
`attrsToMap(span.attributes, {…resourceAttrs})`), so both carriers are readable from the incoming payload
at ingest without any new plumbing on the wire side. The value is the ledger's `run_id`, and `run_id` is
one of the 26 **existing** projected fields, so resolving it into the record at ingest adds no field. And
`export` can re-resolve from the persisted record the same way, because `run_id` is itself a **ledger
key** (`0032_01`'s open/close lines are paired by it): a persisted record carrying `run_id` is re-joinable
against `runs.ndjson` by that key alone, with the baseline's existing ledger-window attribution remaining
the fallback for records that carry none.

**Case (b) does not hold**, so M1 is **not** a no-go on this criterion. No new raw-record field and no new
ledger field is required, and none is proposed here.

*Scope note, so the claim is not read wider than the evidence.* What was observed is the **transport and
its readability**: the value arrives, on every record, in a place `projectSource`'s own input map already
contains. That the current `attributeRecords` pass overwrites `run_id` from the ledger-window join is an
**implementation detail of the baseline's present code**, not a schema constraint — the question task 3.3
poses is whether re-resolution needs a *new field*, and it does not.

### 2d. Q4 — is a configured custom OTLP header actually transmitted? (task 3.4)

**Yes, verbatim.** The scratch configuration carried
`[otel.exporter.otlp-http.headers] x-ptp-store-token = "<synthetic sentinel>"` — the exact shape
`0032_02_otel-sink-and-csv`'s `x-ptp-store-token` would take. Every captured request carried it. Exact
recorded wire casing, from `rawHeaders`:

```
content-type: application/json
x-ptp-store-token: <synthetic sentinel value, not reproduced>
user-agent: OTel-OTLP-Exporter-Rust/0.31.0
```

**All 5/5** requests in E3, and every request in E6 and E9, carried the header. The header name is
transmitted **lower-cased**, which matters because the receiver's credential check must match
case-insensitively or on the lower-cased name.

### 2e. The go/no-go framing this answer sits in (task 3.5)

Stated plainly and independently of the result: had the header **not** arrived, every batch would be
**rejected by `0032_02_otel-sink-and-csv`'s receiver before anything was written** — that receiver
refuses any batch not carrying its store's own `x-ptp-store-token`. That is a go/no-go fact, not a
degraded column: no header, no record, no partial data. It arrived, so the criterion is met.

### 2f. Q2/Q4 verification (task 3.6)

Each answer cites a specific captured request (E3 `req-005`…`req-009`, E6, E9 `req-051`). The correlation
answer states **both** where the value arrived on the wire (resource attribute `env`; span attributes
`ptp.run_id` / `ptp.cli`) **and** that it is re-resolvable from the persisted raw record (case (a)). No
credential value and no captured prompt content is written into this artifact.

---

## Q3 — The record-level origin discriminator, its separability, and its durability

**Q3 is a question about what a *record* carries, not about how a process was launched.** Q1's scoping is
invocation-level: it proves ptp launched this Codex process, and it puts nothing on a record that
`0032_02_otel-sink-and-csv`'s **shared** receiver can read. This section settles the record-level
question, and it is settled separately.

### 3a. The Codex-emitted candidate, observed on the wire (task 4.1)

| Property | Value |
|---|---|
| **Key** | `service.name` |
| **Value** | `codex_exec` |
| **Position** | **resource attribute** (`resource.attributes[]`), on **both** the log and the trace signal |
| **Provenance** | **Codex-emitted** — not set by ptp; present in E3 (before `span_attributes` was ever used) and in every later run |
| **Coverage** | E6: **8/8** `resourceSpans` groups and **11/11** `resourceLogs` groups carry `service.name = codex_exec`. Present on *every* record of *every* trace group and log group captured |

The full Codex resource attribute set observed: `service.name=codex_exec`, `service.version=0.145.0`,
`telemetry.sdk.language=rust`, `telemetry.sdk.name=opentelemetry`, `telemetry.sdk.version=0.31.0`,
`host.name`, and — when `otel.environment` is set — `env`. Scope names observed:
`codex_otel.log_only` and `codex_otel::metrics::client` (logs), `codex_exec` (spans).

**Recoverability from the persisted raw record: NO.** `flattenTraces` / `flattenLogs` merge resource
attributes into `attrs`, but `projectSource` writes only the 26 named fields plus `bash_command` and
`raw_span_name`. `service.name` maps to none of them and is therefore **read and then dropped**. `export`
could **not** re-derive routing from what is already persisted without reading the stored `cli` value —
which is exactly the circular derivation the successor forbids. Handled in §3d.

### 3b. Separability, established by paired comparison against a real Claude-originated record (task 4.1a)

**Source used: route (a)** — a **separate, freshly started** Claude Code process, launched
**non-interactively and self-terminating** (`claude -p "<one-line prompt provoking a model response>"`),
configured **through environment variables only**:

```
CLAUDE_CODE_ENABLE_TELEMETRY=1
OTEL_EXPORTER_OTLP_PROTOCOL=http/json
OTEL_EXPORTER_OTLP_ENDPOINT=http://127.0.0.1:45318
OTEL_LOGS_EXPORTER=otlp   OTEL_TRACES_EXPORTER=otlp   OTEL_BSP_SCHEDULE_DELAY=5000
```

No `settings.json` or `settings.local.json` was written and `/ptp:telemetry setup` was not run — the
no-durable-write constraint bound this experiment exactly as it bound the Codex ones. The nested-session
markers Claude Code exports to its children were **removed** from the launching shell's environment before
the launch: `CLAUDECODE`, `CLAUDE_CODE_ENTRYPOINT`, `CLAUDE_CODE_SESSION_ID`, `CLAUDE_CODE_CHILD_SESSION`,
`CLAUDE_CODE_BRIDGE_SESSION_ID`, `CLAUDE_CODE_SSE_PORT`, `CLAUDE_CODE_EXECPATH`. **Exit status 0**, one
captured `POST /v1/logs`, 26 log records — so this is a completed run under task 1.7's protocol, not a
harness state, and the comparison below is a result rather than a *not determined*.

Route (b) — reading a persisted Claude record from a shipped baseline store — was **not** used and was in
any case **inadmissible here**, because §3a establishes that this candidate does **not** survive into the
persisted shape: its absence from a persisted Claude record would have evidenced a baseline drop rather
than a Claude omission, and the Codex side was captured on the wire, so the two sides would not have been
like for like.

**The comparison, like for like — same OTLP signal (logs) and same structural level (resource attribute):**

| | Codex (E3 / E6 / E9) | Claude Code (E8) |
|---|---|---|
| `service.name` | **`codex_exec`** on every record | **`claude-code`** on every record |
| `service.version` | `0.145.0` | `2.1.220` |
| `telemetry.sdk.language` | `rust` | *absent* |
| resource `env` | present when ptp sets `otel.environment` | *absent* |
| scope name | `codex_otel.log_only` / `codex_otel::metrics::client` | `com.anthropic.claude_code.events` |
| `ptp.run_id` / `ptp.cli` | on 932/932 spans | *absent* on 26/26 log records |
| signals emitted | logs, **and** traces once `otel.trace_exporter` is set | logs only — `resourceSpans` absent entirely |

**Verdict against the three-part qualification test:**

- **(i) present with a stable value on every Codex-originated record captured** — yes: `codex_exec`,
  8/8 span groups and 11/11 log groups, unchanged across every run;
- **(ii) absent, or present with a provably different value, on every Claude-originated record compared
  against** — yes: **present with a provably different value**, `claude-code`, on 26/26 Claude log
  records. The comparison set includes Claude records of the **same OTLP signal** (logs) at the **same
  structural level** (resource attribute) as the Codex candidate, so the structural-comparability
  requirement is satisfied and separability is **not** left indeterminate;
- **(iii) carried in the record's own payload** rather than only in the invocation's configuration,
  environment, or command line — yes: it is a resource attribute inside the OTLP body.

**Separability is therefore established, and it was tested rather than inferred.** It is not inferred from
the fact that the attribute names Codex.

### 3c. The ptp-set fallback branch (task 4.1b)

Task 4.1's Codex-emitted candidate qualified, so this branch is **not load-bearing**. It was nonetheless
exercised, and the result is recorded because it is the mechanism-owned alternative
`0032_06_codex-telemetry` would need if a future Codex build changed `service.name`:

**The selected Q1 mechanism (M1) can set record-level attributes itself.** Two distinct routes, both run
through M1 and both captured in E6:

| ptp-set key | Set by | Lands as | Coverage | Separability vs Claude (E8) |
|---|---|---|---|---|
| `env` | `-c otel.environment="…"` | **resource attribute**, both signals | 8/8 span groups, 11/11 log groups | absent on 26/26 Claude log records, so test (ii) is satisfied by **absence** at the same signal and structural level — but test (i), a **stable value on every Codex record**, is **not**: the observed values were the per-invocation sentinels `RUNID-SENTINEL-0001` / `RUNID-SENTINEL-0002`, and `otel.environment` is a **single scalar** this record already commits to carrying the `run_id` **join key**, so it cannot also carry a fixed origin value. **Does not qualify as a discriminator**, and is recorded here as the **correlation** carrier only |
| `ptp.cli` = `codex`, `ptp.run_id` | `-c otel.span_attributes={…}` | **span attributes** | 932/932 spans; **0/35 log records** | Claude emitted **no spans at all** in this build, so no structurally comparable Claude *span* record could be produced — separability at the span-attribute level is ***not determined***, and this candidate is **not** relied on |

So the mechanism does offer a way to set a record-level attribute, and the concrete keys and values above
are recorded so `0032_06_codex-telemetry` implements a recorded mechanism rather than inventing one.

### 3d. Durability escalation (task 4.2)

The established discriminator `service.name = codex_exec` is **not recoverable** from the persisted raw
record (§3a). Persisting it would be a **change to the baseline raw record** — an addition to a field set
this epic has fixed — and therefore **requires separate authorization**. It is **escalated, not authored
here**, and it is carried into §5 as a **blocking prerequisite** on the selected outcome.

Recoverability stays a **blocking prerequisite** and is **not** a selection criterion (see §4c). What §4
*does* make a selection criterion is the discriminator's **existence and separability** per §3b, because
that is a fact about Codex and the selected mechanism rather than about the baseline's persistence, and
no authorized baseline change can repair it.

### 3e. Q3/Q5 verification (task 4.4)

The three questions are kept apart rather than collapsed, because their consequences differ:

| Question | Answer | Consequence |
|---|---|---|
| **Observed on the wire** (§3a) | yes — `service.name = codex_exec`, resource attribute, every record | input to the other two |
| **Separable from a real Claude-originated record** obtained by task 4.1a route (a) (§3b) | **yes** — `claude-code` on 26/26 Claude log records, same signal, same structural level | **outcome-1 selection criterion — met**; decides whether fine-grained routing is viable at all |
| **Persisted by the baseline** (§3a, §3d) | **no** — dropped by `projectSource` | **blocking prerequisite**; decides whether an established discriminator survives into the input `export` re-resolves from |

The answer names the concrete discriminator key (`service.name`) and value (`codex_exec`), states it is
**Codex-emitted** (not ptp-set), and cites the paired-comparison evidence that established separability —
the **same-listener Claude capture, route (a)**, experiment E8.

---

## Q5 — Encoding

**Observed:** `Content-Type: application/json` on **every** captured request from every Codex experiment,
with bodies that are plain OTLP/JSON objects (`{"resourceLogs":[…]}` / `{"resourceSpans":[…]}`) parsing
directly with `JSON.parse`. Framing is a single JSON document per request; no content encoding.
Emitting exporter: `OTel-OTLP-Exporter-Rust/0.31.0`. The configuration used was
`otel.exporter.otlp-http.protocol = "json"`; the binary's `OtelHttpProtocol` enum offers exactly
`binary` and `json`.

**Criterion state under task 6.2: "baseline encoding already recorded".**
`0032_02_otel-sink-and-csv/spike/OUTCOME.md` records that the **`http/json` branch ships**. The observed
encoding **matches it**. The criterion is **met** under the recorded-decision branch — **not** under the
two-candidate branch — so **no residual encoding re-check and no encoding-related blocking prerequisite is
carried to `0032_06_codex-telemetry`**. Its task 1.6a is therefore not triggered by this record.

**One additional observation the criterion does not cover but the successor needs.** Codex posts to the
configured endpoint URL **verbatim**: it does **not** append `/v1/logs` or `/v1/traces`. With the endpoint
configured as `http://127.0.0.1:45318/A`, every request arrived at `POST /A`. `scripts/ptp-otel-sink.js`
accepts **only** exactly `/v1/traces` and `/v1/logs` (`urlPath !== '/v1/traces' && urlPath !== '/v1/logs'`
→ rejected). E9 confirmed the fix directly: with the endpoints configured as
`http://127.0.0.1:45318/v1/logs` and `http://127.0.0.1:45318/v1/traces`, the captures arrived at exactly
`POST /v1/logs` (5) and `POST /v1/traces` (1). This is recorded as an **advisory consequence** in §5.

---

## Q6 — LLM columns: `input_tokens`, `output_tokens`, `cost_usd`

**The representative run was defined before it was run (task 5.1).** E6 used a prompt shaped as *"use your
shell tool to run a named trivial command, then reply with its output"* — a shape that demonstrably
exercises **both** paths — under sandbox mode **`read-only`**. Both paths are confirmed exercised from the
capture itself, not assumed: the **LLM path** by `codex.sse_event` records with
`event.kind = response.completed` carrying token counts and by `codex.turn_ttft`; the **tool path** by a
`codex.tool_decision` and five `codex.tool_result` records with `tool_name = shell_command`, and by five
`shell_command` spans.

**Observed, by field path:**

| Wanted column | Present? | Where, exactly |
|---|---|---|
| `input_tokens` | **yes, under other names** | **span** attribute `gen_ai.usage.input_tokens` on the `handle_responses` span (6 occurrences); **span** attribute `codex.turn.token_usage.input_tokens` on the `session_task.turn` span (turn aggregate); **log** attribute `input_token_count` on `codex.sse_event` (7) |
| `output_tokens` | **yes, under other names** | `gen_ai.usage.output_tokens` (`handle_responses`); `codex.turn.token_usage.output_tokens` (`session_task.turn`); log attribute `output_token_count` on `codex.sse_event` |
| `cost_usd` | **no — absent** | An exhaustive key sweep over every captured span and log record for `/token|cost|usage|price/i` returned **no** cost-bearing key of any kind. Codex emits token counts and **no** cost |

Related token keys observed and recorded for completeness: `gen_ai.usage.cache_read.input_tokens`,
`gen_ai.usage.cache_write.input_tokens`, `codex.usage.reasoning_output_tokens`, `codex.usage.total_tokens`,
`codex.turn.token_usage.{cached_input_tokens, cache_write_input_tokens, non_cached_input_tokens,
reasoning_output_tokens, total_tokens}`; and on the log side `cached_token_count`,
`cache_write_token_count`, `reasoning_token_count`, `tool_token_count`.

**Distinguishing the two absences (task 5.1a).** `cost_usd` is **absent because Codex does not emit it** —
a real answer, not a *not determined* — because the LLM path was demonstrably exercised in the same run
that produced the token counts. No path failed to be elicited, so **no** Q6 answer is recorded as *not
determined*.

**The consequence the successor inherits, stated as an observation rather than a fix.** The baseline's
`projectSource` already reads `input_tokens` with `gen_ai.usage.input_tokens` as an alias (and likewise
for output), so the **span-side** token values would map with no mapping change at all — *but only for
records whose `span_kind` is in `LLM_KINDS = { llm_request, api_request }`*, which Q7 shows no Codex record
currently reaches. `cost_usd` has no source at all.

---

## Q7 — Span-name mapping

**The classification rule applied.** Each name is classified on **observable ground truth** — the emitting
operation deliberately provoked in E6, or a record attribute naming the model or the tool. A name whose
classification would rest on the name alone is recorded as **`other`**, with that noted.

### 7a. Log events (the signal that carries Codex's timing data)

| `event.name` | count | Class | Observable ground truth |
|---|---|---|---|
| `codex.sse_event` | 7 | **LLM** | carries `input_token_count` / `output_token_count` / `reasoning_token_count`; `event.kind = response.completed` |
| `codex.tool_result` | 5 | **tool** | carries `tool_name` (`shell_command`), `call_id`, `duration_ms`, `success` — the deliberately provoked shell call |
| `codex.tool_decision` | 1 | **tool** | carries `tool_name`, `decision`, `call_id` |
| `codex.api_request` | 2 | **other** | **deliberately not LLM.** Its `endpoint` attribute is `/models` — an HTTP metadata/auth call, not a sampling request. Classifying it LLM would be a reading of its name, and this is the clearest case in the capture where the name misleads |
| `codex.turn_ttft` | 1 | **other** | a time-to-first-token duration; it carries `model`, but so do the tool events, so `model` is not discriminating on this signal — classification would rest on the name |
| `codex.websocket_request` | 7 | **other** | `endpoint = /responses`, `duration_ms = 0`; a transport-level event, not the sampling itself |
| `codex.websocket_connect` | 1 | **other** | transport connect |
| `codex.startup_phase` | 8 | **other** | `startup.phase` / `startup.status` |
| `codex.user_prompt` | 1 | **other** | prompt-submission event |
| `codex.conversation_starts` | 1 | **other** | session-open event |
| *(no `event.name`)* | 1 | **other** | scope `codex_otel::metrics::client`, body `"flushing OTEL metrics"` — exporter housekeeping |

### 7b. Spans (only emitted when `otel.trace_exporter` is configured)

932 spans in one trivial turn, and they are **Rust `tracing` instrumentation internals**, not an
LLM/tool taxonomy: every span carries `code.file.path`, `code.module.name`, `code.line.number`, `target`,
`thread.id`, `thread.name`, `busy_ns`, `idle_ns`. The classifiable minority, by ground truth:

| Span name | Class | Observable ground truth |
|---|---|---|
| `handle_responses` | **other** — **mixed per instance**, so the *name* carries no single class | `gen_ai.usage.input_tokens` / `gen_ai.usage.output_tokens` on **6** instances (LLM ground truth); **`tool_name` on 10 other instances of the same name** (tool ground truth). The classification rule binds the **name**, and this name's instances split across both classes, so classifying it LLM would generalize from 6 of 16 — a reading the evidence does not support. Recorded as **`other`** with the split stated rather than averaged away. The per-instance evidence is real and is preserved here precisely because the successor must key `span_kind` off the **per-record attributes**, not off this name — the baseline's `spanKindFor` is name-keyed and therefore cannot separate them (see A-2) |
| `session_task.turn` | **LLM** (turn aggregate) | `codex.turn.token_usage.*` plus `model` |
| `run_sampling_request`, `try_run_sampling_request`, `model_client.stream_responses_websocket`, `get_model_info`, `built_tools` | **other** | they carry a `model` attribute (`gpt-5.6-sol`) and nothing else discriminating: no token attribute, and no independently provoked emitting operation ties any of them to the sampling call rather than to its setup (`get_model_info`, `built_tools` plainly are not sampling). Reading them as LLM would rest on the **name**, which the classification rule forbids, so they are `other` — with the `model` attribute recorded here because a successor extending the `span_kind` mapping will want it |
| `shell_command` | **tool** | `tool_name = shell_command`, `call_id`, `aborted` |
| every other name — highest-count first: `append_items` 198, `persist_rollout_items` 99, `receiving` 53, `auth` 43, then `handle_tool_call`, `dispatch_tool_call_with_terminal_outcome`, `codex.exec`, `run_turn`, **and the remaining lower-count Rust `tracing` internals, which are not individually enumerated here** | **other** | no model, tool, or token attribute on any of them — classification would rest on the name alone |

**The tail is disclosed rather than elided, because an ellipsis in a catalogue is an unrecorded gap.**
Every unique span name observed **is** classified: the row above is a **rule**, not a sample — *any*
name carrying no `model`, `tool_name`, or token attribute is `other` — and it was applied to the whole
932-span capture, so no observed name is left unclassified. What is **not** reproduced is the full
enumeration of the low-count tail, whose members are all Rust `tracing` internals of the kind already
listed and all fall under that one rule. So the **classification** is complete while the **enumeration**
is partial, and the two are stated separately. The successor does not need the tail: A-2 records that
**every** Codex span name maps to `span_kind = other` under the baseline's rule today, so no per-name
decision hangs on it; should a future slice need the full list, it is a cheap re-capture against the
pinned CLI version rather than a re-derivation.

### 7c. Sources of `tool_name`, `tool_class`, `model`

| Column | Source observed | Note |
|---|---|---|
| `tool_name` | log attribute `tool_name` on `codex.tool_result` / `codex.tool_decision`; span attribute `tool_name` on `shell_command` and `handle_responses`. Observed value: **`shell_command`** | the baseline's `projectSource` already reads the key `tool_name`, so it would populate |
| `tool_class` | **derived**, not emitted. The baseline derives it from `tool_name` plus retained `Bash` command text. `shell_command` is not in the baseline's name-keyed table, and the command text sits in a `codex.tool_result` attribute named **`arguments`** (a JSON object with a `command` member) — which is **not** one of the keys the baseline reads (`command`, `tool.command`, `tool_input.command`, `bash.command`), and which it would only retain for `tool_name === 'Bash'` | so `tool_class` derives **`other`** for every Codex record today |
| `model` | log attribute `model` (`gpt-5.6-sol`) on most Codex log events; span attribute `model` on several spans | the baseline reads `model` first, so it would populate |

### 7d. The scoped-consequence rule (task 5.3)

A Q6 or Q7 shortfall is a **scoped consequence** of the fine-grained outcome — a schema question for
`0032_06_codex-telemetry` to route through a separately authorized change — and explicitly **not** a
reason to abandon repository scoping, which Q1–Q5 demonstrated. Conflating "we cannot map the columns"
with "we cannot scope the config" would throw away the answer to the harder question.

### 7e. Q6/Q7 verification (task 5.4)

The catalogue above records span **names**, event **names**, and attribute **names** only. No captured
prompt content appears: the `prompt`, `arguments`, and `output` attribute values were read in order to
classify and are deliberately not reproduced.

---

## Decision

### Selected outcome: **1 — repository-scoped mechanism**

**The single named mechanism: the Codex CLI's `-c` / `--config` per-invocation override, carrying dotted
`otel.*` keys.** Every criterion below was satisfied by **that one mechanism**; no evidence is pooled
across candidates. It was also the **cheapest** candidate in the §1b cost order and was therefore tried
first, and it satisfied the complete set, so evaluation stopped there — M2 (`CODEX_HOME`) and M3
(`--profile`) were both demonstrated to exist and to work, and neither was needed. Where M1's evaluation
spans sections, the acceptance decision was taken only **after** §3b (task 4.1a) had passed for it, never
at the end of the Q1/Q2/Q4 evidence alone.

| Criterion | Verdict | Evidence |
|---|---|---|
| A per-invocation mechanism exists | **met** | §1b/§1c — M1, exit 0, precedence-winning (E2, E5b) |
| Q4 — the custom OTLP header arrives | **met** | §2d — `x-ptp-store-token` on every captured request, lower-cased |
| Q5 — encoding criterion | **met**, under the **baseline-already-recorded** branch | §Q5 — `application/json` matches the recorded `http/json` decision |
| Q3 — a record-level origin discriminator satisfying task 4.1a exists | **met** | §3a/§3b — `service.name = codex_exec`, Codex-emitted, resource attribute, every record; `claude-code` on 26/26 Claude records from route (a) |
| Foreign same-repository Codex traffic excluded | **met, via Q1's scoping route** | §1d — E3 (5 captures with the mechanism) versus **E4 (0 captures without it)**, same repository and working directory; a paired capture with a negative control, not an inspection |

The **correlation route** to the last criterion was **also** satisfied independently (§2c case (a)), but
the two routes are alternatives and the scoping route is the one selected; the correlation value is
carried into §5 as the **join key** rather than as a selection criterion.

**Outcome 2 (coarse attribution) is not selected**, because a viable candidate satisfied the complete set.

### Indeterminate criteria (task 6.2a)

**None.** No selection criterion is recorded as *not determined*. One **non-criterion** observation is:
separability of the ptp-set **span-attribute** candidate `ptp.cli` is *not determined*, because this
Claude Code build emits no spans and no structurally comparable Claude span record could be produced
(§3c). That candidate is **not relied on** and is **not** a selection criterion — the selected
discriminator is the resource-level `service.name`, whose separability **was** determined against Claude
log records at the same structural level. Had a selection criterion been indeterminate, it would have
counted as **not met** and selected coarse attribution.

### Recoverability was not a selection criterion — and existence/separability was (task 6.2b)

**Stated explicitly rather than left to inference.** Q3's **recoverability** was **not** a selection
criterion: it is a property of `0032_02_otel-sink-and-csv`'s persistence, not of Codex's configuration
scope — the question this record exists to settle — and a shortfall there is repairable by a separately
authorized baseline change, whereas a missing configuration mechanism is not.

Q3's **existence and separability** **was** a selection criterion, for the opposite reason: **no
authorized baseline change can persist a discriminator that does not exist**, and without one the shared
receiver has nothing on the record to route by.

Q3's two failure states, recorded separately because only one is repairable:

| State | Holds here? | Handling |
|---|---|---|
| **(a) Present on the wire and separable, but not recoverable from the persisted raw record** | **YES — this is the state that holds** | A **blocking prerequisite** on the selected first outcome, carried into §5's consequences and **not** left as an advisory note, because `0032_06_codex-telemetry`'s routing is positive-discriminator-based and cannot be implemented without it |
| **(b) No record-level discriminator at all** — none emitted, none settable through the mechanism, or one that fails the paired comparison | **no** | Would **not** have been a baseline-change prerequisite (there would be nothing to persist); it would have made the criterion unmet and selected **coarse attribution**, folding into outcome 2 rather than opening a third outcome |

The first outcome was **not** kept selectable on task 2.5's invocation scoping alone. That scoping
excludes a *foreign Codex* session, which is a different job from telling a Codex record apart from a
**Claude** record in the shared store. Routing by the **absence** of a match is **not** recorded as an
alternative, and no best-available separator was accepted in place of a real Claude comparison.

### A blocking prerequisite is not a deferred second decision (task 6.2c)

The outcome above answers the **configuration-scope** question and is **the one binding answer**. Every
prerequisite in §5 is a condition `0032_06_codex-telemetry` **verifies and stops on**, re-opening the
question through a separately authorized change — never a licence to silently re-select the other
outcome. No part of this outcome is conditional on a future sibling decision.

### The blocked-CLI path was not taken (task 6.4)

Recorded so its absence is legible rather than silent: the Codex CLI **was** available
(`codex --version` → `codex-cli 0.145.0`, exit 0), ten experiments ran to completion, and every one of
Q1–Q7 is answered from observation. So task 6.4's blocked-state shape — CLI version `unavailable`, each
question *not determined — Codex CLI unavailable*, and **no** outcome selected — does **not** apply here,
and no part of this record uses it.

### Invariant accounting (task 6.3)

**The invariant relaxed:** *"no telemetry flag, environment variable, or argument is added to any
`codex exec` invocation"*, carried by the deleted `0032_03_codex-telemetry`, whose point was that a
constructed command line is byte-identical with telemetry on or off.

**Exactly what is added:** repeated `-c` arguments on the `codex exec` command line, confined to the
`otel.*` key space — in the shape exercised throughout this spike:

```
-c otel.environment="<ledger run_id>"
-c 'otel.exporter={"otlp-http"={endpoint="http://127.0.0.1:<port>/v1/logs",protocol="json",headers={"x-ptp-store-token"="<store credential>"}}}'
```

No environment variable and no configuration file is added; the alternative mechanisms that *would* have
required those (M2, M3) were not selected.

**For relaxing it:** the addition is confined to the `otel.*` namespace, which changes where Codex sends
telemetry and nothing about the model, the prompt, the sandbox, the approval policy, or the tool surface;
it is per-invocation, so it cannot leak into a developer's own session (E4); and it is the *only* observed
way to obtain a repository-scoped configuration without either writing a user-global file — the design
`0032_02_otel-sink-and-csv`'s per-repository credential exists to make impossible — or standing up and
maintaining a whole parallel `CODEX_HOME`.

**Against relaxing it:** the invariant exists precisely so telemetry can never alter agent behavior, and
"these keys arguably do not" is not "these keys do not"; the flags are visible in any process listing and
in Codex's own session record; and a byte-identical command line is a property that is cheap to keep and
expensive to recover once lost.

**Decision taken: relax it, narrowly and explicitly.** `0032_06_codex-telemetry` may append `-c otel.*`
arguments to a `codex exec` invocation, **only** those keys, and **only** when telemetry is on — so the
command line stays byte-identical whenever `telemetry.mode` is off, which is the property the invariant
was really protecting. `0032_06_codex-telemetry` inherits this as a **decided trade**, not a silent
exception, and the canonical flag-append rule in `skills/ptp-codex-mode/SKILL.md` is the place it is
implemented — **by that slice, not by this one**, which changed no call site.

---

## Consequences for `0032_06_codex-telemetry`

**Outcome selected: 1 — repository-scoped mechanism.** All four fields below are populated; none is `N/A`.

| Field | Value |
|---|---|
| **Configuration target** | The Codex CLI's **`-c` / `--config` per-invocation override**, carrying dotted `otel.*` keys, appended to the `codex exec` invocation. Precedence-winning over both the profile layer and `$CODEX_HOME/config.toml` (§1c). **No `~/.codex/config.toml` write of any kind.** |
| **Join key** | The **Q2 correlation value**, which qualified under task 3.3 **case (a)**: the ledger run's **existing `run_id`**, set as `-c otel.environment="<run_id>"` and arriving as the **resource attribute `env`** on every record of both signals, resolvable into the record's **existing `run_id`** field at ingest and re-joinable against `runs.ndjson` by that same existing key at `export` time — with **no new field on the ledger record or the raw record**. **What this does not mean, stated here and not only in §2c's scope note, because this row is what the successor implements against:** the baseline's `attributeRecords` today *overwrites* `run_id` (and the other attribution fields) from the ledger-window join, and *blanks* them when no window contains the record — so a transported `run_id` arriving in resource `env` is discarded by the current code. Making it survive is a **behavior change to `scripts/ptp-otel-sink.js`'s attribution pass**, which `0032_06_codex-telemetry` must implement; it is **not** a schema change, which is why task 3.3 case (a) holds and this mechanism is not a no-go. Treat it as work the successor owns, not as a property it inherits working. The baseline's existing **ledger-window attribution** (`start_ts` inside the `cli=codex` shell-out window) remains the fallback for records that carry no correlation value. Optionally, for the trace signal only, `-c otel.span_attributes={"ptp.run_id"="<run_id>"}` puts the same value on **every span** as a span attribute. |
| **Routing discriminator** | **Key `service.name`, value `codex_exec`**, a **resource attribute** present on every Codex record of both signals. **Provenance: Codex-emitted** — *not* ptp-set, so `setup` writes nothing for it to appear. (Recorded fallback, should a future build change it: ptp-set through this same mechanism as `-c otel.span_attributes={"ptp.cli"="codex"}` → span attribute `ptp.cli`, **spans only**, and with its separability against Claude **not determined** (§3c) — so the fallback is a starting point the successor must itself establish, not a ready substitute. `otel.environment` → resource `env` is **not** a fallback: it is a single scalar already committed above to carrying the `run_id` join key, and it carried a per-invocation value rather than a stable one.) |
| **Column-mapping status** | Write the slice against: `model` available; `tool_name` available (observed value `shell_command`); `tool_class` deriving **`other`** for every Codex record; `input_tokens` / `output_tokens` available in the **source data** under `gen_ai.usage.*` (spans) and `*_token_count` (logs) — of which the baseline's `projectSource` reads only `input_tokens` / `gen_ai.usage.input_tokens` (and the output equivalents), so the **span-side** keys need no mapping change while the **log-side** `input_token_count` / `output_token_count` are **not read at all** and would need aliases added under A-2's authorized change; **`cost_usd` unavailable — Codex emits no cost field**; and every Codex event/span name mapping to `span_kind = other` under the baseline's current rule (see B-1 below). |

### Blocking prerequisites — `0032_06_codex-telemetry` SHALL stop and report before implementing the dependent part while any of these is unmet; only an advisory consequence permits it to continue

- **BP-1 — the routing discriminator is not persisted.** `service.name = codex_exec` is established and
  separable on the wire (§3b) but is **dropped** by `scripts/ptp-otel-sink.js`'s `projectSource`, which
  writes only the 26 projected fields plus `bash_command` and `raw_span_name` (§3a). Persisting it is a
  **change to the baseline raw record requiring separate authorization**, escalated here and **not
  authored here**. **`0032_06_codex-telemetry` SHALL stop and report before implementing the routing that
  depends on it, and SHALL NOT file this as an out-of-scope note, SHALL NOT route on the configuration
  path or on the span-name/attribute catalogue instead, and SHALL NOT re-select the coarse outcome to work
  around it.** This maps exactly onto that slice's own task 1.4a second case and task 1.6 blocking branch.

**There is no residual encoding prerequisite.** `0032_02_otel-sink-and-csv`'s encoding decision **was**
already recorded when this spike ran, and the observed encoding matches it (§Q5). That slice's task 1.6a
is therefore **not triggered** by this record, and it should record that rather than searching for a
prerequisite this record does not carry.

### Advisory consequences — the successor notes each and proceeds

- **A-1 — the endpoint path is used verbatim.** Codex does **not** append `/v1/logs` or `/v1/traces` to
  the configured endpoint, and `scripts/ptp-otel-sink.js` accepts **only** those two exact paths. `setup`
  must therefore configure the **full paths**: `otel.exporter.otlp-http.endpoint =
  "http://127.0.0.1:<port>/v1/logs"` and, if traces are wanted, `otel.trace_exporter.otlp-http.endpoint =
  "http://127.0.0.1:<port>/v1/traces"`. Demonstrated working in E9.
- **A-2 — `span_kind` is `other` for every Codex record today.** The baseline's `spanKindFor` strips only
  the `claude_code.` prefix, so `codex.api_request`, `codex.tool_result`, and the rest fall through to
  `other`; and because the LLM columns are gated on `LLM_KINDS = { llm_request, api_request }`, they never
  populate for Codex. Extending that mapping is a **schema question routed through a separately authorized
  change** — a scoped consequence of outcome 1, never a reason to abandon it.
- **A-3 — `cost_usd` has no Codex source.** Absent because it is not emitted, established from a run that
  exercised the LLM path (§Q6). A scoped consequence.
- **A-4 — `tool_class` derives `other` for Codex.** `shell_command` is not in the baseline's name-keyed
  table, and Codex's command text lives in an `arguments` attribute the baseline does not read and would
  only retain for `tool_name === 'Bash'` (§7c). A scoped consequence.
- **A-5 — `otel.span_attributes` reaches spans only.** 932/932 spans, 0/35 log records (§2a). Any
  per-record value the successor wants on the **log** signal must go through `otel.environment` → resource
  `env`.
- **A-6 — trace volume.** Enabling `otel.trace_exporter` produced **932 spans (~2.4 MB across 6 POSTs)**
  for one trivial turn, almost all of them Rust `tracing` internals. The successor should treat the trace
  exporter as opt-in and default to the **log** signal, which carries the timing data the epic actually
  wants.
- **A-7 — privacy surface.** Codex log events carry `user.email`, `user.account_id`, a `prompt` attribute
  on `codex.user_prompt`, and `arguments` / `output` on `codex.tool_result` — the last two **even with**
  `otel.log_user_prompt = false`, which was set throughout these experiments. The successor should decide
  deliberately what its receiver retains.
- **A-8 — the header name arrives lower-cased.** `x-ptp-store-token` (§2d); the receiver's credential
  check must match on the lower-cased name.

### Cross-slice reconciliation check (task 6.5)

Task 6.5 anticipates one place where `0032_06_codex-telemetry`'s tasks disagree with this record — its
**task 1.4a** admitting a third origin-evidence case in which shape R is selected with **no** discriminator
on the wire and routing falls back to a best-available span-name/attribute catalogue. **That disagreement
was checked against the current file and no longer exists.** Its task 1.4a now records *"There is no third
case"*, requires **STOP and report** for a record naming shape R with no record-level discriminator, and
confines the span-name/attribute catalogue to being the `span_kind` mapping source and *"never … origin
evidence"* — which is exactly what §Q7 supplies it as here. Nothing is flagged for reconciliation.

Its **task 1.6** was likewise confirmed rather than assumed: it classifies every escalation **by the label
this record gave it**, stops on a blocking prerequisite, forbids filing one as an out-of-scope note,
forbids re-selecting the other shape to work around one, and treats an unlabelled escalation as blocking.
Every escalation above is labelled. No mismatch is flagged there either.

---

## Isolation report (task 7.1) — per path, not as a single assertion

45 watch-set paths compared before (`06:08:50.518Z`) and after. **39 identical, 6 differing, 0 created,
0 removed.**

**Verdict against the criterion as literally worded — stated rather than left to the reader.** The
success criterion is *every* path in the enumerated set in its recorded before-state, and **six paths are
not**, so the criterion is **not literally met** and that is recorded here rather than glossed by a
narrower claim. What the criterion guards against — a durable **configuration** write, or a path created
or removed — **did not happen**: all three configuration files are byte-identical or still absent, and
`0 created, 0 removed`. The six differing paths are agent/session **runtime state**, and the controls
below exclude the experiments' normal path as their cause without being able to separate the two
remaining candidates. So the deviation is reported as an unmet-as-worded criterion with an attributed
cause, not as a pass.

**Every configuration file in the set is in its recorded before-state:**

| Path | Before | After | Verdict |
|---|---|---|---|
| `~/.codex/config.toml` | present, `sha256 3b040df4…` | present, `sha256 3b040df4…` | **byte-identical** |
| `~/.claude/ptp/config.json` | present, `sha256 dbe1a8d5…` | present, `sha256 dbe1a8d5…` | **byte-identical** |
| `E:\git\AlmogMaayan\ptp\.claude\ptp\config.json` | **absent** | **absent** | **still absent** |
| the other 36 identical entries directly under `~/.codex/` | as recorded | unchanged | identical (files by hash, directories by existence) |

**Six runtime-state paths differ, and the cause is reported rather than asserted:**

`~/.codex/.codex-global-state.json` (6971→7106 bytes), `~/.codex/.codex-global-state.json.bak`
(6971→7106), `~/.codex/logs_2.sqlite` (same size, different hash), `~/.codex/logs_2.sqlite-shm`,
`~/.codex/logs_2.sqlite-wal` (1891112→70072), `~/.codex/models_cache.json` (same size, different hash).

None is a configuration file; all six are agent/session runtime state. Three controls were run to
attribute them:

1. **Ambient control** — a 90-second window with **no** spike activity, snapshot to snapshot: **0 paths
   changed**. So the difference is not steady background churn.
2. **Causal probe** — snapshot, one full `codex exec` with `CODEX_HOME` pointed at a scratch home, exit 0,
   snapshot: **0 watch-set paths changed**. So a normal scratch-home invocation — which is what all ten
   experiments were — writes nothing inside the watch set.
3. **`codex doctor` probe** — snapshot, `codex doctor --json` against a scratch home, exit 0, snapshot:
   **0 watch-set paths changed**.

The evidence therefore **excludes** the experiments' normal path as the cause and narrows it to two
candidates it cannot further separate: the long-lived `codex.exe` (PID 57444) that was already running
before the spike began and acts on its own cadence, or the one `codex exec` that hung reading stdin early
in the spike and was **force-terminated** with `taskkill /F`, whose abrupt death could have left the
shared sqlite state to be reconciled. Recorded as observed, with both candidates named and neither
asserted.

**The one permitted write** — the scratch Codex configuration the experiments point Codex at — lives
outside the watch set entirely, in the throwaway scratch directory, and is never a ptp configuration file,
never inside the repository tree, and never `~/.codex/config.toml`.

## Remaining verifications (tasks 7.2–7.8)

- **7.2 — no feature file shipped.** This slice adds no `[otel]` block, no attribution join, no
  mapping-table extension, no `status` preflight, and no README change. Its only working-tree effect is
  this record plus its own `tasks.md` checkboxes. *How this is checkable given the repository state:*
  `/openspec/` is `.gitignore`d here, so this change's own files never appear in `git status`, and the
  telemetry files that **do** appear (`scripts/ptp-otel-sink.js`, `skills/ptp-telemetry/`,
  `commands/telemetry.md`) are the **already-implemented sibling slices'** uncommitted work — every one
  of them last modified **before** this spike's first action (`scripts/ptp-otel-sink.js` 2026-07-26
  23:46, `commands/telemetry.md` 2026-07-27 08:31, versus the before-state snapshot at 09:08:50 local).
- **7.3 — call sites untouched.** `skills/ptp-codex-mode/SKILL.md` and `skills/ptp-run-at-model/SKILL.md`
  are textually unchanged **by this slice**: both were last modified before it began
  (2026-07-26 21:45:50 and 2026-07-26 22:40:56, versus a 2026-07-27 09:08:50 start), and their pending
  diffs are the sibling slices' ledger-bracketing text — which is, incidentally, where the invariant this
  record's §Invariant accounting relaxes is written down verbatim.
- **7.4 — all seven questions answered, exactly one outcome selected.** Q1–Q7 each have an evidence-backed
  section above; the Decision section selects outcome 1 and no other.
- **7.5 — version pinned.** `codex-cli 0.145.0` sits in the header alongside the emitting SDK version, the
  Claude Code version used for the comparison, the host OS, and the date, so a later re-run is a re-test
  rather than a re-derivation.
- **7.6 — the two baseline-field outcomes are recorded distinctly.** The **Q2** correlation value needs
  **no** new ledger or raw-record field (§2c case (a)), so it is **not** a no-go and M1 stands. The **Q3**
  discriminator is present on the wire but needs persistence (§3d), which is a **blocking prerequisite**
  (BP-1) on the selected outcome and does **not** veto it. Neither is recorded as a proposed addition.
- **7.6a — the first outcome rests on a record-level discriminator.** §3a/§3b name the concrete key
  (`service.name`), value (`codex_exec`), and provenance (Codex-emitted), established against a real
  Claude-originated record by task 4.1a's **route (a)** paired comparison (E8). The outcome was **not**
  selected on invocation-level scoping alone.
- **7.7 — canonical path and Q5 criterion state.** This record sits at
  `openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md`, and §Q5 states that it was evaluated
  under task 6.2's **"baseline encoding already recorded"** state.
- **7.8 — `npx -y openspec validate 0032_05_codex-telemetry-scope-spike --strict`** passes.

## Record hygiene (task 6.6)

This record contains **no credential value** — every header value used was a synthetic sentinel and no
real ingestion credential was configured — and **no captured prompt content**: the `prompt`, `arguments`,
`output`, `user.email`, and `user.account_id` values observed in the captures are named as *keys* and
never reproduced. Every answer is either an observation naming the command or labelled experiment that
produced it, or an explicit *not determined* with its reason.
