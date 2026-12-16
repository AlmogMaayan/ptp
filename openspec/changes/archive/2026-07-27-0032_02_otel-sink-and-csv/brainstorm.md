# Brainstorm — 0032_02_otel-sink-and-csv

Autonomous brainstorm (run inline from `/ptp:plan-multiple` → `/ptp:plan`; **no clarifying questions
were asked** — every assumption is tagged **[ASSUMPTION]**). Slice-scoped: derived from the epic-wide
brainstorm at `openspec/changes/0032_01_agent-telemetry-tracking/brainstorm.md`, specifically its
design question 2 (the local sink), design question 4 (CSV as a first-class output), and the Option A
vs Option C comparison. Nothing here re-litigates the epic-level choice of OpenTelemetry.

## Scope of this slice

Slice 2 of 4. It adds the **Claude-side span source**: an OTLP receiver, the Claude Code telemetry
opt-in, and the 26-column `spans.csv` dual-written as spans arrive. Slice 1 already shipped the
attribution spine (config, per-epic store, append-only run ledger, `runs.csv`, `/ptp:telemetry
status`); this slice joins spans onto it. Codex (slice 3) and the report (slice 4) are out.

## Assumptions

- **[ASSUMPTION]** Binding `127.0.0.1:4318` is acceptable on the user's Windows development machine.
  The port is configurable via `telemetry.port` so a conflict is recoverable without code changes.
- **[ASSUMPTION]** Node is already a hard prerequisite — every ptp flow shells out to `npx openspec` —
  so a bundled Node script adds no new prerequisite.
- **[ASSUMPTION]** Excel on Windows is the primary CSV consumer, which is what drives UTF-8-with-BOM
  and CRLF (inherited from slice 1's CSV hygiene rules).
- **[ASSUMPTION]** Each Claude Code agent turn produces its own root `claude_code.interaction` span, so
  `trace_id` is a usable secondary discriminator when the `(session_id, window)` join is ambiguous.
- **[ASSUMPTION]** `tool_class` bucketing is heuristic. The raw `tool_name` and Bash command prefix are
  preserved so a wrong bucket is re-derivable by `export --rebuild` rather than being baked in.

## The one real unknown: RISK-B

Claude Code must emit OTLP the bundled receiver can parse. Setting
`OTEL_EXPORTER_OTLP_PROTOCOL=http/json` should produce JSON bodies a ~150-line Node script can read
with `JSON.parse`. **If Claude Code only emits `http/protobuf`**, the receiver would need a protobuf
decoder — a real dependency, and the point at which the bundled-sink approach stops being cheap.

This is why the spike is task 1 of this slice rather than a risk noted in passing. Its outcome selects
between the two sinks below. Critically, **the storage layout, the run ledger, the CSV schema, and the
whole reporting layer are identical under either sink** — only the receiving process differs — so the
spike can change this slice's internals without invalidating slice 1's shipped contract or slice 4's
design.

## Options considered

### Option A — bundled Node OTLP/HTTP receiver ⭐ recommended

`scripts/ptp-otel-sink.js`: listens on `127.0.0.1:4318`, accepts `POST /v1/traces` and `POST /v1/logs`,
flattens each span/event to one record, appends to `raw/<YYYYMMDD>.ndjson` **and** appends the same
record as a row to `spans.csv`.

- **Pros:** zero install, zero new binary, cross-platform, and — decisively — it is the component that
  makes CSV *first-class*. The receiver is already flattening every span in order to write NDJSON;
  emitting the CSV row in the same breath costs one extra append and makes the file live and openable
  mid-run. Reversibility is total (delete the script, stop the process, remove the env block).
- **Cons:** carries RISK-B; introduces a `scripts/` directory, which this repo does not have today —
  a genuinely new packaging surface; introduces a long-running background process, whose worst failure
  mode is an orphaned listener.
- **Blast radius:** low. Nothing in the pipeline reads span data; the sink is started and stopped
  explicitly and never by a pipeline command.

### Option B — `otelcol-contrib` with a `file` exporter

Point Claude Code at a real OpenTelemetry Collector writing OTLP-JSON files.

- **Pros:** guaranteed protocol coverage — it kills RISK-B outright; batching and retries for free.
- **Cons:** a downloaded binary prerequisite on top of ptp's already-long prerequisite list, plus
  collector YAML as a second configuration language. Decisively, the raw OTLP-JSON still needs the same
  flatten-and-CSV pass Option A performs inline, so **CSV is not free here** — it becomes a downstream
  conversion step, which is precisely the "afterthought" posture the requirement rules out.
- **Verdict:** the right escape hatch, not the default. Document it as an alternative sink from day
  one, and **promote it to default if the RISK-B spike shows `http/json` is unsupported.**

### Option C — `OTEL_LOGS_EXPORTER=console` redirected to a file

- **Rejected.** Console output goes to the Claude Code process's stdout — the interactive TUI — with no
  redirect seam. It works only for a hypothetical headless `claude -p` run, which ptp does not use
  anywhere. Retained solely as a documented headless escape hatch.

## Design decisions

**Dual-write, plus a deterministic rebuild.** Not "on-demand only", not "incremental only" — both,
because each alone has a disqualifying flaw. Incremental-only makes the CSV the sole copy, so a schema
change or parse bug is unrecoverable. On-demand-only leaves the CSV stale by default and reads as
post-processing. So the sink writes both as each batch arrives, and `export --rebuild` regenerates
`spans.csv` deterministically from `raw/*.ndjson` + `runs.ndjson`, keeping the raw store authoritative
and the CSV a disposable materialized view.

*Partly superseded — the conclusion stands, the surface changed:* dual-write plus deterministic
regeneration is what shipped, but there is no `--rebuild` flag. `export` is **one flagless, selectorless
command** and every invocation is a global re-derivation, and it **refuses while the sink is live**
rather than coordinating with it. The mentions of `export --rebuild` below and above are historical.
See `design.md` §4 for the shipped contract.

**The setup writer is the single documented exception.** `ptp-run-at-model`'s hard rule is that ptp
never writes `fastMode` or **any other Claude Code setting** to any settings file. Telemetry needs
`CLAUDE_CODE_ENABLE_TELEMETRY` and `OTEL_*` in `settings.json`'s `env` block. The resolution is to
inherit the fast-mode posture everywhere — declare, verify read-only, advise, never auto-enable — with
exactly one explicit, interactive, confirm-first exception: `/ptp:telemetry setup`, which shows the
block as a diff and writes only on explicit confirmation, mirroring `/ptp:config`'s writer posture.

**Export latency.** Default OTel batch delays (~60s) would drop the tail of short runs.
`OTEL_BSP_SCHEDULE_DELAY=5000` is part of the emitted env block, and the reader tolerates a short lag —
documented, rather than silently wrong.

**Lifecycle.** The sink writes a pid + port lockfile and is idempotent (a second start no-ops if the
port is already live), and `/ptp:telemetry start` / `stop` / `status` are the manual controls.

*Superseded by an explicit user decision:* this brainstorm originally concluded the sink **must not** be
started implicitly by a pipeline command, on the grounds that an orphaned listener is a worse failure
mode than missing data. The user has since ruled that typing `/ptp:telemetry start` at the top of every
epic is unacceptable friction, so the sink **auto-starts** from a shared preamble whenever
`telemetry.mode=on` and the telemetry env is already configured. The orphan argument is answered rather
than ignored: the start probes the port first (so at most one listener exists), the lockfile records
`started_by=auto` and the start time, and `status` reports both — the orphan becomes visible, which was
the whole basis of the original objection. `/ptp:telemetry setup` is **not** affected and remains
manual, interactive, and confirm-first, because it is the one step that writes a Claude Code setting.

**`tool_class` is the answer column.** The request is "repo search vs builds/tests". `tool_name` alone
cannot answer it, because every build, test, and git command arrives as `Bash`. A small, documented,
single-source mapping table derives the bucket — `Grep`/`Glob` → `search`, `Bash` matching
`npm test|dotnet build|pytest|jest|msbuild` → `build_test`, `git *` → `git`, and so on. Heuristic but
transparent beats precise but unknowable, and the raw values are preserved so `--rebuild` can re-derive.

## Recommendation

**Option A**, with Option B documented as an alternative sink from day one and the `http/json` spike as
the *first* task. The storage layout, ledger join, CSV schema, and reporting layer are identical under
either sink, so the spike is cheap to run and cannot invalidate the rest of the design.
