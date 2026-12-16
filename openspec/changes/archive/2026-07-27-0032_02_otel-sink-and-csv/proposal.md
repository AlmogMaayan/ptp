# Proposal — 0032_02_otel-sink-and-csv

## Why

Slice 1 records *how long each ptp run took* but nothing about what happened inside it, so the epic's
actual question — how much of that time is LLM calls versus tool execution — is still unanswerable.
This slice adds the Claude-side span source and the flat CSV that makes the answer readable in Excel.

## What Changes

- Spike `OTEL_EXPORTER_OTLP_PROTOCOL=http/json` support **first**; if Claude Code emits only
  `http/protobuf`, fall back to the documented `otelcol-contrib` sink instead of writing a decoder.
- On the `http/json` branch, add `scripts/ptp-otel-sink.js`, a bundled Node OTLP/HTTP receiver on
  `127.0.0.1:4318` accepting `POST /v1/traces` and `POST /v1/logs`, flattening each span/event to one
  record; on the protobuf branch, add the recorded collector configuration plus its continuous flatten
  helper and supervising process instead — those two possibly one recorded `.js` file under `scripts/` —
  and no such script.
- Establish `scripts/` as a new packaging surface, extending the `.gitattributes` LF pin and the
  `ptp-workflow-cache-heal` CRLF self-heal glob to cover it.
- Add `/ptp:telemetry setup` — the one interactive, confirm-first writer of the `settings.local.json` `env`
  block, and the single documented exception to ptp's never-write-a-Claude-Code-setting rule.
- Mint a **per-store ingestion credential** at `setup` — persisted to
  `<telemetry.root>/.ptp-telemetry-credential`, gitignored, sent as the `x-ptp-store-token` header in
  `OTEL_EXPORTER_OTLP_HEADERS` — and have the receiver reject every batch that reaches its write path
  without carrying it, which is what keeps a second repository's exporter out of this store. (The
  `telemetry.mode` gate runs first, so with the mode off a batch is accepted and discarded before the
  credential is examined at all — either way nothing is written.)
- Add `/ptp:telemetry start` / `stop` with a pid + port lockfile and an idempotent, port-probing start.
- Auto-start the sink from a shared preamble in `skills/ptp-run-at-model/SKILL.md` whenever
  `telemetry.mode=on` **and** the telemetry env is in force in the running process, so a user never has
  to type `/ptp:telemetry start` at the beginning of an epic. The preamble covers the 37 commands that
  route main work through that skill — `/ptp:analyze` is the one substantive command outside it, and
  `/ptp:telemetry` is outside it by design — and `start` / `stop` / `status` remain the manual override.
- Extend `/ptp:telemetry status` with an env/sink preflight verdict.
- Dual-write a 26-column `spans.csv` alongside `raw/<YYYYMMDD>.ndjson` as each batch arrives. The raw
  store is **append-only, immutable, and single-writer** — the receiver is its only writer and nothing
  ever appends a second representation of a stored record.
- Add `/ptp:telemetry export` — one command, no flag and no selector. Every invocation is a global,
  deterministic re-derivation: it reads every epic's raw store, `_unattributed/raw/`, and every ledger,
  re-resolves attribution, re-derives `tool_class`, and rewrites every `spans.csv` from scratch. It
  **requires the receiver to be stopped** and refuses (naming `/ptp:telemetry stop`) while one is live,
  which is what lets it write nothing into the raw store and need no concurrency protocol at all.
- Add the `tool_class` derivation table, the column that makes "repo search vs builds/tests" answerable.
- Capture unattributable spans under `_unattributed/` and resolve late-arriving attribution on `export`.
- Add `telemetry.port` config. No breaking changes: with `telemetry.mode=off` nothing starts and
  nothing is written — a receiver already listening keeps listening and discards each batch until it is
  explicitly stopped, since nothing stops it automatically.

## Context

After `0032_01_agent-telemetry-tracking`, `openspec/telemetry/<epic>/` holds an append-only
`runs.ndjson` ledger and a flat `runs.csv`, and `/ptp:telemetry status` reports their health. That
gives wall-clock per run — but a run is a whole `/ptp:apply` or `/ptp:review`, so it cannot distinguish
a slow LLM from a slow test suite, which is exactly the distinction the epic exists to make.

Claude Code emits that detail over OpenTelemetry: `claude_code.llm_request` spans carry per-call
`duration_ms` and TTFT, and `claude_code.tool` / `claude_code.tool.execution` spans carry per-tool
duration. Two facts from the epic brainstorm shape how they are collected. First, **process topology
determines exporter configuration, not agent topology**: the main session agent, `ptp-run-at-model`'s
foreground subagent, and `workflows/ptp-full-apply.js`'s `agent()` fan-out are all Agent-tool agents
inside one Claude Code process — ptp launches no `claude -p` anywhere — so a single session-level OTel
configuration covers all three tiers and there is nothing per-spawn to configure. Second, **console
exporters are unusable here**: console output goes to the interactive TUI with no redirect seam, so a
network receiver on localhost is effectively mandatory.

The repository has no `scripts/` directory today. Its `.gitattributes` pins only `workflows/*.js` to
`eol=lf`, and the `ptp-workflow-cache-heal` CRLF self-heal glob likewise covers only `workflows/*.js` —
so shipping an executable helper outside `workflows/` is a genuinely new packaging surface that must be
brought under both protections deliberately rather than by accident.

Part of splitting the agent-telemetry-tracking epic (OTel timing telemetry for Claude Code + Codex CLI
agents, per-epic storage, CSV export) into slices `0032_01_agent-telemetry-tracking`,
`0032_02_otel-sink-and-csv`, `0032_03_codex-telemetry`, `0032_04_telemetry-report`. This slice depends
on `0032_01_agent-telemetry-tracking`.

## Goals

- A user runs `/ptp:telemetry setup` **once**, reviews a diff of the `settings.local.json` `env` block, and
  confirms — and from the next Claude Code session on, every ptp command **whose main work routes
  through `ptp-run-at-model`** brings the sink up by itself, so subsequent ptp work produces span rows
  in `openspec/telemetry/<epic>/spans.csv` with no per-epic `/ptp:telemetry start`. Counting **as of
  after slice 1 lands**, which adds `commands/telemetry.md`: that is 37 of the
  44 commands **directly**, plus `/ptp:archive-and-deploy`, which reaches the preamble through the
  commands it delegates to — 38 covered in total. Of the seven outside the funnel, four are read-only
  or trivial, `/ptp:telemetry` is outside it deliberately so `status` stays read-only, and the one
  exception that does real work outside it is `/ptp:analyze`, so a session running only `/ptp:analyze`
  auto-starts nothing. The one-session
  lag is inherent to the **first** `setup` — the one performed in a session whose environment is not
  already live: `settings.local.json`'s `env` is applied at process start, so that session cannot emit,
  and the preamble tells it to restart rather than starting a sink nothing will feed. A later `setup`
  re-run in a session whose environment already agrees costs no lag, because the gate checks the live
  environment rather than when `setup` last ran.
- `spans.csv` distinguishes LLM time from tool time per epic, and within tool time separates repo
  search from builds and tests via `tool_class`.
- Opening `spans.csv` mid-run shows the rows that have already arrived, with no export step invoked.
- With the receiver stopped, `/ptp:telemetry export` regenerates every `spans.csv` from `raw/*.ndjson`
  + the ledgers and produces byte-identical output when run twice — an unqualified guarantee, since
  `export` writes nothing into the raw store.
- A second `/ptp:telemetry start` — typed by the user or reached through the auto-start preamble — while
  the sink is already listening reports the existing process and starts nothing, so an epic that runs
  twenty ptp commands still has at most one listener.
- No pipeline command ever stops or *requires* the sink. Telemetry's **only** permitted effect on a
  command's output is at most one non-blocking advisory line for a lifecycle condition the user can act
  on; terminal state and every other output line are identical to telemetry-off, and telemetry writes
  stay silent.
- Spans that match no ledger run window — open **or** closed — land in `_unattributed/` and are
  re-resolved against the completed ledger by `export`, rather than being dropped or misattributed.

## Non-goals

- **No Codex telemetry.** No `~/.codex/config.toml` `[otel]` block, no `cli=codex` span rows — that is
  `0032_03_codex-telemetry`. The sink is protocol-agnostic about who sends to it, but nothing in this
  slice configures Codex to send.
- **No report.** No aggregation, no critical-path reconstruction, no `concurrency_factor`, no
  per-iteration view, no data-quality footer — that is `0032_04_telemetry-report`.
- **No retention or pruning.** `raw/` grows unbounded in this slice.
- **No implicit *enablement*.** Nothing auto-enables telemetry: `/ptp:telemetry setup` — the step that
  writes the `settings.local.json` `env` block — stays manual, interactive, and confirm-first, and the
  auto-start preamble writes no setting and never runs `setup`. Only the *process* is started
  automatically, and only when two independent opt-ins are observable: `telemetry.mode=on` **and** a
  matching live telemetry environment — which is normally installed by a confirmed `setup`, though the
  preamble verifies the environment itself rather than proof that `setup` ran, since a user who exports
  the variables by hand has opted in just as deliberately. A manual `/ptp:telemetry start` is an
  affirmative act by definition and gates only on `telemetry.mode`.
- **No implicit stop.** Nothing stops the sink automatically; `/ptp:telemetry stop` remains the way to
  take it down.
- **No hooks.** The epic brainstorm's OTel-free hooks fallback is dropped from the epic entirely.
- **No changes to the run ledger contract.** Slice 1 owns it; this slice only reads it to join.

## Alternatives considered

**`otelcol-contrib` with a `file` exporter as the default sink.** A real OpenTelemetry Collector, one
YAML file, one downloaded binary. *Tradeoffs:* it eliminates RISK-B outright and brings batching and
retries for free — a genuine risk reduction. Against it: a downloaded binary prerequisite on top of
ptp's already-long list (OpenSpec, Superpowers, optional prd-taskmaster, optional Codex), collector
YAML as a second configuration language, and — decisively — the raw OTLP-JSON it produces still needs
the same flatten-and-CSV pass, so **CSV becomes a downstream conversion step**, which is exactly the
"afterthought" posture the requirement rules out. *Chosen role:* documented alternative sink from day
one, and promoted to default if the spike shows `http/json` is unsupported. Reversibility is high in
both directions because the store format is identical; only the receiver differs.

**`OTEL_LOGS_EXPORTER=console` redirected to a file.** Zero new processes and zero network surface.
*Rejected* — console output goes to the Claude Code process's stdout, i.e. the interactive TUI, with no
redirect seam. It would work only for a headless `claude -p` run, which ptp does not use anywhere.
Retained only as a documented headless escape hatch.

**On-demand CSV generation only** (write NDJSON at the sink, build the CSV when asked). Simpler writer,
one code path. *Rejected* — the CSV would be stale by default and would read as a post-processing step,
which the requirement explicitly forbids. The converse, **incremental-only**, is also rejected: it
makes the CSV the sole copy, so a schema change or a parse bug is unrecoverable. Doing both costs one
extra append per record and removes both failure modes.

**Per-spawn exporter configuration** so each agent tier reports separately. *Rejected as impossible and
unnecessary* — the Agent tool exposes no env or telemetry parameter, and all three Claude tiers share
one process, so one session-level configuration already covers them. Attribution is solved at the
receiver by the slice-1 ledger join, not at the emitter.

## Design

**Sink.** `scripts/ptp-otel-sink.js` binds `127.0.0.1:<telemetry.port>` (default `4318`), accepts
`POST /v1/traces` and `POST /v1/logs`, and for each span or event: flattens it to one record, resolves
its attribution against `runs.ndjson`, appends the record to `raw/<YYYYMMDD>.ndjson`, and appends the
same record as a CSV row — same writer, same moment. That simultaneity is what makes CSV first-class
rather than post-processing. Records that match no ledger run window — open **or** closed — go to
`_unattributed/`.

**Attribution join.** Spans carry `session.id`, model, tool name, and duration but nothing about epic,
change id, ptp command, or agent tier, and `OTEL_RESOURCE_ATTRIBUTES` is fixed at process start so it
cannot vary per epic within a session. The sink therefore joins to a ledger run by
`(session_id, time window)`, resolving **every record carrying a usable `trace_id` as a group** rather
than span by span — a record without one forming its own singleton group. Grouping is not a fallback for
ambiguous spans: a trace whose first span sits unambiguously in one run and whose second sits
unambiguously in another contains no ambiguous span at all, so an ambiguity-triggered rule would split
it, which is exactly what the join must never do. Because slice 1's ledger writes an
open line before the work and a close line after, the window is explicit rather than inferred.

**CSV schema.** 26 columns, stable and additive-only, guarded by `schema_version`: `schema_version`,
`epic`, `change_id`, `command`, `phase`, `agent_role`, `agent_label`, `cli`, `run_id`, `session_id`,
`trace_id`, `span_id`, `parent_span_id`, `span_kind`, `tool_name`, `tool_class`, `model`, `start_ts`,
`end_ts`, `duration_ms`, `success`, `error`, `input_tokens`, `output_tokens`, `cost_usd`, `notes`.
`trace_id` / `span_id` / `parent_span_id` exist so slice 4 can reconstruct the critical path. Hygiene
rules are inherited from slice 1 unchanged: RFC-4180 quoting, UTF-8 with BOM, CRLF.

**`tool_class` derivation.** A single documented mapping table, defined once in the skill:
`Grep`/`Glob` → `search`; `Read` → `read`; `Write`/`Edit`/`NotebookEdit` → `write`;
`Agent`/`Workflow`/`Skill` → `agent`. A `Bash` command is bucketed by its command text, in this fixed
precedence order because one command can match several rules (`git grep`, `npm test -- --grep`):
starting with `git` → `git`; else matching a documented build/test pattern → `build_test`; else
matching a documented search pattern (`rg`, `grep`, `find`, …) → `search`. Everything else → `other`. The raw `tool_name` and Bash command
prefix are preserved in the raw NDJSON record — which carries the 26 projected fields plus these
derivation inputs, the CSV having no column for the command prefix — so a wrong bucket is re-derivable
by `export` rather than baked in.

**Setup.** `/ptp:telemetry setup` renders the exact `settings.local.json` `env` block — seven keys:
`CLAUDE_CODE_ENABLE_TELEMETRY=1`, the `OTEL_*` endpoint and protocol,
`OTEL_BSP_SCHEDULE_DELAY=5000` so short-run tails are not dropped by the ~60s default batch delay,
`OTEL_EXPORTER_OTLP_HEADERS` carrying the per-store ingestion credential, and
`OTEL_LOGS_EXPORTER=otlp` + `OTEL_TRACES_EXPORTER=otlp` — without an explicit exporter selection,
enabling telemetry alone emits nothing (measured during the spike; `OTEL_METRICS_EXPORTER` stays
unset) — as a diff, and writes only on explicit confirmation, preserving every other key. The credential itself is
persisted to `<telemetry.root>/.ptp-telemetry-credential` (gitignored) only after that confirmation. It is the single
documented exception to `skills/ptp-run-at-model/SKILL.md`'s rule that ptp never writes any Claude Code
setting; everywhere else the fast-mode declare-verify-advise-never-enable posture is inherited intact.

**Lifecycle.** `start` launches the sink in the background and writes `.ptp-otel-sink.pid` carrying the
pid, the port, and whether the start was `manual` or `auto`; a second `start` probes the port and no-ops
if it is live. `stop` reads the lockfile, terminates the process, and removes it. `status` gains a
preflight verdict: is the telemetry env set, is the sink listening, was it auto-started, does the
lockfile match a live process.

**Auto-start.** Typing `/ptp:telemetry start` at the top of every epic is friction the user explicitly
rejected, and it buys nothing: the operation is already idempotent and writes no setting. So the start
becomes a shared preamble rather than a command the user runs. It is defined once in
`skills/ptp-telemetry/SKILL.md` and invoked from `skills/ptp-run-at-model/SKILL.md` in the same
per-invocation slot the `fast:` preflight and slice 1's ledger-open already occupy — after role
resolution, before the main run — which is the single funnel every epic-touching ptp command passes
through, so one documented insertion covers the whole command family the way `ptp-branch-guard` does for
branch safety. The preamble: resolves `telemetry.mode` with slice 1's forgiving reader and returns
immediately when it is not `on` (no probe, no file touch, zero overhead — byte-identical to today);
verifies **read-only** that the telemetry env is in force in the running process — not merely written to
`settings.local.json`, which takes effect only at process start — and, when it is not, advises without writing
anything (`/ptp:telemetry setup` when the block is absent, a Claude Code restart when it is on disk but
not yet in the environment); probes the resolved port and returns silently when the
sink is already listening; otherwise performs the same idempotent `start`, silently on success and with
a one-line non-blocking advisory on failure. Outside its bounded probe budget and the single bounded
readiness window it never waits on the sink, never retries, and it never fails the
command that ran it.

The setup/start asymmetry is deliberate and load-bearing. `setup` writes `settings.local.json` — a Claude Code
setting — so it stays the manual, interactive, confirm-first exception to
`skills/ptp-run-at-model/SKILL.md`'s never-write-a-setting rule. `start` writes no setting at all; it
spawns a loopback-bound background process whose only effect is that data gets recorded. Automating the
second does not weaken the first, and requiring the env to be present before auto-starting means ptp
never runs a listener for a session that was never configured to emit to it.

**Packaging.** `scripts/*.js` is added to the `.gitattributes` LF pin and to the
`ptp-workflow-cache-heal` self-heal glob, so a `\r` cannot reach the shipped script the way it could
have reached a workflow. `scripts/` is documented as a packaging surface in the same place
`workflows/` is.

## Risks & edge cases

- **RISK-B — protocol.** If Claude Code emits only `http/protobuf`, `JSON.parse` fails on every body.
  The spike is task 1 precisely so this is discovered before the receiver is written; the fallback is
  the documented collector sink, and because the store format is identical the fallback costs no rework
  in slices 1, 3, or 4.
- **Port already in use, and the identity trap behind it.** Another process on `4318` makes `start`
  fail. `telemetry.port` makes this recoverable by configuration; `start` reports the bind failure
  rather than retrying silently. Reached through the auto-start preamble the same failure is a one-line
  advisory and the ptp command proceeds. The subtler case is a *served* port: "the port answers,
  therefore my sink is up" would silently adopt an unrelated listener, and — worse — a second
  repository would find the first repository's sink serving `4318` and start nothing. So the probe
  checks **identity**, not occupancy: a ptp sink whose token, repository root, and `telemetry.root`
  match. Anything else is a reported conflict. This is what makes "at most one listener" true per store
  rather than merely per port — **while the store's lockfile is intact**, the qualification the
  lifecycle rules carry rather than an absolute: delete the lockfile *and* change the port and a manual
  `start` finds the new port free, so a second listener can exist. What holds unconditionally in that
  state is one *writer*, since the port-drift gate lets only the receiver on the configured port write.
- **Another repository's spans reaching this store.** The identity probe stops a second *sink* from
  starting; it does nothing about the second repository's already-configured *exporter*, which keeps
  posting to that port. Those spans would match no run here and settle into `_unattributed/`,
  indistinguishable from this store's own stray traffic. So `setup` mints a per-store ingestion
  credential into `OTEL_EXPORTER_OTLP_HEADERS` and the receiver rejects any batch that does not carry
  its own, before writing anything — a start-time conflict report cannot solve a run-time delivery
  problem.
- **A pid outliving its process.** `stop` reading a lockfile and terminating the recorded pid would kill
  whatever inherited that pid after a crash. `stop` therefore verifies — pid live, listener answering
  the health probe, token matching — and on any mismatch reports the lockfile as stale and removes
  nothing.
- **Orphaned listener.** A sink outliving the session that wanted it is the residual cost of
  auto-starting, and it is accepted rather than hidden: the auto-start is reachable only when the user
  has already opted in twice, at most one listener can exist because start probes the port first, the
  lockfile records `started_by=auto` and the start time, and `status` reports both — so an orphan is
  visible and one `/ptp:telemetry stop` removes it. Nothing auto-stops the sink, because no ptp step
  observes session end and a preamble that killed a sink another session was using would be worse.
- **Repeated preamble cost.** The preamble runs on every `ptp-run-at-model` invocation, so it must be
  cheap: with the mode off it is one layered config read and a return; with the mode on and the sink up
  it is one loopback port probe. It may cache "already listening" for the session.
- **Stale lockfile.** A lockfile whose process is dead must not block a restart. `start` treats a
  lockfile with no live process as absent and replaces it.
- **Late-arriving spans.** A span can arrive before its run's **open** line is visible to the sink — a
  merely-still-open run is not the problem, since the open-window rule already attributes those. It is
  written immediately with whatever attribution is available and marked in `notes`; `export` and, later, the
  report resolve `_unattributed` rows against the completed ledger.
- **Batch-delay tail loss.** Without `OTEL_BSP_SCHEDULE_DELAY=5000`, the last ~60 seconds of a short run
  never export. The setting is part of the emitted env block, and the documented tolerance for a short
  lag prevents readers treating the gap as data loss.
- **Concurrent appends.** The sink is a single process, so CSV and NDJSON appends are serialized within
  it. It shares the store with slice 1's ledger writers, but writes different files, so there is no
  contention on either.
- **Partial batch.** A malformed or truncated request body is rejected with a non-2xx status and logged
  to the sink's own log; it never crashes the listener and never affects any ptp command.
- **At-least-once delivery, and why no dedup is added for it.** "One entry per record" binds the writer;
  it is not a delivery guarantee. An exporter retries a batch whose response was lost, so the same span
  can arrive twice and is appended twice. This is accepted rather than solved, because solving it is the
  record-identity machinery this slice deliberately does not have. The copies are not byte-identical —
  the retry is ingested later and can carry a different day file, attribution, and `notes` — but
  determinism is unaffected regardless, because it is a property of exporting the same store twice and
  the total row ordering handles non-identical rows. A consumer that must not double-count deduplicates
  on the emitter-supplied `(trace_id, span_id)` pair where both are present; `/v1/logs` events may carry
  neither, so duplicate id-less events are an accepted, documented limit. No minted `record_id`, no
  supersession, no dedup pass.
- **`export` refused right after a `stop`.** The auto-start preamble re-starts the sink on the next
  funnel command, so `stop` → some ptp command → `export` is refused again. The documented repair path
  is `stop` → `export` with nothing in between, or `telemetry.mode=off` first. The refusal also uses a
  deliberately looser match than `start`'s — any listener reporting this store's `telemetry.root`, with
  or without a lockfile — since a live sink whose lockfile was deleted is precisely the case where
  proceeding would overwrite rows.
- **Sink down while telemetry is on.** Spans are dropped by the exporter. ptp commands are unaffected —
  telemetry can never fail a pipeline command — and `status` reports the sink as not listening.
- **CRLF in the shipped script.** A `\r` in `scripts/ptp-otel-sink.js` on a Windows checkout would break
  it the way it breaks workflow scripts. Extending both the `.gitattributes` pin and the self-heal glob
  is part of the deliverable, not a follow-up.
- **Schema evolution.** `schema_version` is column 1 so a reader can detect a column-set change;
  `export` is how an existing store is brought to a new column set.

## Impact

- **`openspec/specs/telemetry/spec.md`** — MODIFIED capability. The delta **adds** requirements and
  **modifies exactly one** slice-1 requirement, `Telemetry writes are fire-and-forget and never fail a
  ptp command`, restating it in full with the lifecycle-preflight narrowing folded in so the merged
  capability carries one rule rather than slice 1's unqualified wording beside this slice's advisory.
  The added requirements cover: the sink, the
  setup writer, the lifecycle, the span record and CSV schema, `tool_class`, the append-only raw store
  and the global `export` that re-derives from it, the
  per-store ingestion credential and its `.gitignore` reconciliation, and the `_unattributed` contract.
- **`openspec/specs/workflow-packaging/spec.md`** — MODIFIED: `scripts/*.js` joins `workflows/*.js`
  under the LF-delivery guarantee and the CRLF cache self-heal.
- **`openspec/specs/run-at-model/spec.md`** — MODIFIED: the never-write-a-setting rule gains its single
  named exception, `/ptp:telemetry setup`, without weakening the rule anywhere else; and the skill gains
  the telemetry auto-start preamble at its spawn boundary, which writes no setting.
- **`openspec/specs/config/spec.md`** — MODIFIED: `telemetry.port` joins the parameter registry.
- **`openspec/specs/plugin-docs/spec.md`** — MODIFIED: README documents setup, the lifecycle, the CSV
  schema, and the alternative collector sink.
- **Backwards compatibility:** preserved. Nothing starts *by itself* unless the user opts in twice —
  once via `telemetry.mode=on`, once via a live telemetry environment (normally installed by a confirmed
  `setup`). The two-opt-in rule governs the **auto-start** path only; a manual `/ptp:telemetry start` is
  an affirmative act by definition and gates on `telemetry.mode` alone. With the mode off, the auto-start preamble returns after its config read and every
  **pipeline** command is byte-identical to today. The claim is scoped deliberately: `/ptp:telemetry`
  itself changes by design — it gains subcommands, a richer `status`, and a `start` that refuses
  non-fatally while the mode is off — and a pipeline command may differ by the one permitted advisory
  line when telemetry is on and a lifecycle condition fires.
- **Docs:** README gains the sink prerequisites, the one-time setup walkthrough, the auto-start
  behavior and how to opt back out, the CSV column reference, and the collector alternative; lockstep
  plugin/marketplace version bump.
- **Migration:** none. A store containing only slice-1 ledger data gains span files alongside it.

## Success criteria

- The spike's outcome is recorded in the change folder, and the shipped sink matches it — Node receiver
  if `http/json` is honored, documented collector configuration if not.
- The sink surface the spike selected exists — `scripts/ptp-otel-sink.js` on the `http/json` branch, the
  recorded collector configuration plus its continuous flatten helper and supervising process
  otherwise — binds only
  `127.0.0.1`, and starts and stops via `/ptp:telemetry start` / `stop` with a pid lockfile; a second
  `start` no-ops.
- `git check-attr eol` reports `eol: lf` for the executable the selected branch ships —
  `scripts/ptp-otel-sink.js` on the `http/json` branch, the recorded flatten helper and supervisor
  (likewise placed under `scripts/`) on the collector branch — and the cache self-heal glob covers
  `scripts/*.js`.
- After a one-time confirmed `setup`, a ptp run in a **subsequently started session** with no
  `/ptp:telemetry start` produces rows in `spans.csv` whose `span_kind` distinguishes LLM from tool
  spans and whose `tool_class` distinguishes `search` from `build_test`; in the session that ran
  `setup`, no sink is started and the advisory names the restart.
- Running twenty ptp commands across an epic with telemetry on leaves exactly one listener **for that
  store**, a listener belonging to a different store is reported as a conflict rather than adopted, and
  with telemetry off **none is started** and no **pipeline** command's behavior or output changes —
  `/ptp:telemetry` itself changes by design, gaining subcommands and a richer `status`. The criterion is
  "none is started", not "none is left": nothing stops a receiver automatically, so one that was
  already running when the mode was switched off keeps running (and stops writing) until
  `/ptp:telemetry stop`.
- With `telemetry.mode=on`, a batch posted to the receiver carrying another store's ingestion credential
  — or none — is rejected
  before anything is written: no raw line, no CSV row, and no `_unattributed` record appears for it, so
  a second repository's exporter cannot pollute this store even though the start-time conflict report
  cannot stop it sending.
- `spans.csv` has exactly the 26 documented columns in the documented order, with `schema_version`
  first.
- `export` run twice against an unchanged store produces identical output, and every file under every
  `raw/` directory is byte-identical afterwards — "unchanged store" needing no qualification, because
  `export` writes nothing into the raw store at all.
- `export` invoked while a receiver for the store is live refuses with one line naming
  `/ptp:telemetry stop`, writes no CSV and no temporary file, and does not stop the receiver; after a
  `stop` the same invocation succeeds.
- No ptp command stops the sink automatically, and no **pipeline** command requires it to be running or
  to be stopped — `/ptp:telemetry export` is the one subcommand that requires it stopped, and it refuses
  rather than stopping it. A sink that fails to auto-start never
  changes a command's terminal state — its output differs by at most the one advisory line.
- Branch-specific and checkable, not an interpretation rule: on the `http/json` branch
  `scripts/ptp-otel-sink.js` exists and `/ptp:telemetry start` launches it. On the protobuf branch that
  file does **not** exist, the recorded spike outcome names the shipped collector config and flatten
  helper by path, `start` / `stop` / `status` manage that pair with the same lockfile and identity
  probe, `spans.csv` is observably current mid-run without `export` being invoked, and every schema,
  join, and determinism criterion above passes unchanged.
- `/ptp:telemetry setup` is still manual, interactive, and confirm-first: it writes nothing without
  explicit confirmation, preserves all other `settings.local.json` keys, and is never invoked by the
  auto-start preamble or by any other automatic path;
  `skills/ptp-run-at-model/SKILL.md`'s never-write-a-setting rule still holds
  everywhere else, with `setup` named as its only exception.

## Source

- Slice brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0032_02_otel-sink-and-csv\brainstorm.md`
- Epic brainstorm:
  `E:\git\AlmogMaayan\ptp\openspec\changes\0032_01_agent-telemetry-tracking\brainstorm.md`
  (design questions 2 and 4; Options A and C).
- Contracts extended: `skills/ptp-telemetry/SKILL.md` (from slice 1),
  `skills/ptp-run-at-model/SKILL.md`, `skills/ptp-workflow-cache-heal/SKILL.md`,
  `skills/ptp-config/SKILL.md`.
