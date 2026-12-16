# Brainstorm — 0032_01_agent-telemetry-tracking

Autonomous brainstorm (run from `/ptp:brainstorm`; **no clarifying questions were asked** — every
assumption is documented inline and tagged **[ASSUMPTION]**). Presents options + tradeoffs and a
recommendation; the final choice stays with the user. No OpenSpec artifacts (proposal/design/tasks/
spec deltas) are produced here.

## Request

> Add OpenTelemetry-based timing telemetry for both Claude Code and Codex CLI agents used in the ptp
> workflow (main agent, subagents, and Workflow-orchestrated fan-outs), so the user can see how much
> time is spent on **LLM calls** vs **tool execution** (repo search, builds, tests, …) **per epic**.
> Telemetry must be aggregated and stored per-epic so that even epics with many changes/stories
> accumulate all their timing data in one place. End goal: find where time is wasted across the ptp
> pipeline (brainstorm, plan, apply, review, workflows) and make it more efficient.
>
> **Added after the initial brief:** in addition to the raw telemetry store, the design MUST emit the
> data as **CSV** — a flat, spreadsheet-analyzable format (one row per span/event) — as a
> **first-class output**, not an afterthought. Address *where* and *when* the CSV is written.

---

## Context loaded (ptp's real architecture)

Read directly from this repo — not assumed:

| Surface | What's there | Why it matters here |
|---|---|---|
| `.claude-plugin/plugin.json` | v0.2.4; **no `hooks` key** | ptp ships no Claude Code hooks today. Adding them is a new plugin surface (viable, but new). |
| `commands/*.md` (44) | Thin slash-command wrappers | The natural place to *declare* a telemetry run boundary. |
| `skills/*/SKILL.md` (29) | Single-source-of-truth protocol docs | `ptp-run-at-model`, `ptp-codex-mode`, `ptp-change-selector`, `ptp-review-loop` are the load-bearing ones. |
| `agents/ptp-apply.md`, `agents/ptp-review.md` | Workflow subagent types; both have `Bash` | A spawned agent **can** write its own ledger rows. |
| `workflows/ptp-full-apply.js` | Sequential `agent()` fan-out per story; `model`, `phase`, `label` per agent | The only *multi-agent* orchestration surface. It uses only `agent()` and `log()` — **[ASSUMPTION]** the workflow JS sandbox has no `fs`/`child_process`, so a workflow cannot itself write telemetry files; it must return data or delegate the write to the agents it spawns. |
| `skills/ptp-run-at-model/SKILL.md` | Spawns **ONE foreground Agent-tool subagent** (`main=claude`), or shells out to `codex exec -s workspace-write` (`main=codex`) | **Critical:** the Claude path is an *in-process* Agent-tool subagent, **not** a separate `claude` CLI invocation. The Codex path *is* a separate OS process. |
| `skills/ptp-codex-mode/SKILL.md` | `codex.mode` ∈ auto\|required\|off, `codex.model`, `codex.reasoningEffort`; layered `~/.claude/ptp/config.json` → `<repo>/.claude/ptp/config.json`; forgiving reader ("never STOP over a config typo") | The exact pattern a `telemetry.*` config block must copy. |
| `README.md` §Configuration (L120-282) | Config table + per-key sections + `/ptp:config` registry + Quick-reference card + Version history | Any new config key must land in all of these plus a version bump (every prior slice did). |
| `openspec list --specs` | 20 capabilities; `run-at-model` (22 reqs), `codex-mode` (10), `config` (5), `fast-mode` (4), `workflow-packaging` (3), `plugin-docs` (4) | Telemetry is a **new capability** + deltas on `run-at-model`, `codex-mode`, `config`, `plugin-docs`, `workflow-packaging`. |
| `.gitignore` L23-26 | `/openspec/` is **gitignored in *this* repo** | Local-only here — but ptp is a plugin: in **consumer** repos `openspec/` *is* tracked, so telemetry written under `openspec/` would be committed there. Storage layout must ship its own ignore policy. |
| `openspec/changes/archive/` | Archived changes are **moved** to `archive/YYYY-MM-DD-<id>/` | **Decisive for storage:** telemetry stored *inside a change folder* gets relocated (and date-prefixed) at archive time, scattering an epic's history. Storage must live **outside** the change folder. |

### The two hard constraints inherited from existing ptp contracts

1. **`ptp-run-at-model` hard rule:** *"ptp never enables fast mode — it never writes `fastMode` (or
   **any other Claude Code setting**) to any settings file."* Telemetry needs
   `CLAUDE_CODE_ENABLE_TELEMETRY` + `OTEL_*` **environment** variables, which for an interactive
   session live in `settings.json`'s `env` block. So **ptp must not silently enable telemetry.**
   The design inherits the fast-mode posture: *declare, verify read-only, advise, never auto-enable* —
   with one explicit, interactive, opt-in setup command as the single exception (mirroring
   `/ptp:config`'s "safe merge-write after confirmation" writer posture).
2. **`ptp-codex-mode` reader posture:** never crash, never STOP over a config typo. Telemetry being
   off/unconfigured/broken must **never** fail a ptp command. Telemetry is strictly observational.

---

## Platform research (summarized; load-bearing conclusions only)

**Claude Code OTel.** `CLAUDE_CODE_ENABLE_TELEMETRY=1` plus `OTEL_*` env enables:
- spans — `claude_code.interaction` (turn wall time), `claude_code.llm_request` (per LLM call:
  `duration_ms`, TTFT), `claude_code.tool` / `claude_code.tool.execution` /
  `claude_code.tool.blocked_on_user`;
- an event/log alternative — `OTEL_LOGS_EXPORTER=console` emits `api_request` (duration_ms, tokens,
  cost) and `tool_result` (tool_name, duration_ms, success).

**Codex CLI OTel.** Config lives in `~/.codex/config.toml` under `[otel]`
(`exporter` / `trace_exporter` / `metrics_exporter`, `otlp-http`). Coverage varies by mode:
interactive `codex` full; **`codex exec` → traces + logs, metrics version-dependent**;
`codex mcp-server` → none as of the tested version. Fallback diagnostics: `log_dir` / `RUST_LOG`
(too unstructured for LLM-vs-tool aggregation).

**Three consequences that shape every option below:**

1. **Process topology, not agent topology, determines exporter configuration.**
   - Main agent, `ptp-run-at-model` foreground subagents, and `workflows/ptp-full-apply.js` `agent()`
     fan-outs are **all Agent-tool agents inside the one Claude Code process** — ptp launches no
     `claude -p` anywhere (verified: no `claude -p` call site in `skills/` or `workflows/`). So **one**
     session-level OTel config covers *all three* Claude agent tiers. There is nothing per-spawn to
     configure. This collapses design question 1 substantially.
   - `codex exec` is the **only** separate OS process ptp starts. It needs its own config
     (`~/.codex/config.toml`), and it inherits env from the Claude Code process.
2. **`console` exporters are unusable for the interactive path.** Console output goes to the Claude
   Code process's stdout — i.e. the TUI — with no redirect seam. Anything console-based only works
   for a hypothetical headless `claude -p` run, which ptp does not use. **A network (OTLP/HTTP)
   receiver on localhost is effectively mandatory** for the Claude side.
3. **Concurrency caveat (called out in the brief, adopted as a design invariant).** Never compute
   "other time" as `wall − llm − tool`. Parallel tool calls and concurrent agents make the sums
   overlap. Every report MUST present **aggregate work time** (Σ llm, Σ tool) **and** **critical-path
   wall time** as *separate* quantities, plus an explicit `concurrency_factor = Σwork / wall`.

---

## Design question 1 — where is telemetry collected from?

**Answer: one collection point for all Claude tiers, one more for Codex.**

```
┌─ Claude Code process (ONE OTel SDK, one session) ─────────────┐
│  main session agent                                            │
│  ├─ ptp-run-at-model foreground Agent-tool subagent            │  → OTLP/HTTP → 127.0.0.1:4318
│  └─ workflows/ptp-full-apply.js  agent() × N stories           │
└────────────────────────────────────────────────────────────────┘
┌─ codex exec (separate OS process, per shell-out) ─────────────┐
│  reviewer (-s read-only) / main implementer (workspace-write)  │  → OTLP/HTTP → 127.0.0.1:4318
└────────────────────────────────────────────────────────────────┘
```

**No per-spawn exporter config is needed or possible** — the Agent tool exposes no env/telemetry
parameter, and it doesn't need one. Collection is centralized at the receiver.

**The real problem is not collection, it's attribution.** Claude Code spans carry `session.id`,
model, tool name, duration — but **nothing about epic, change id, ptp command, or which agent tier**.
`OTEL_RESOURCE_ATTRIBUTES` is fixed at process start, so it cannot vary per epic within a session
(and one session routinely touches several epics). Therefore:

> **The ptp run ledger is the load-bearing new artifact**, not the exporter. ptp writes an
> append-only NDJSON ledger of *run windows* — `{run_id, epic, change_id, command, agent_role,
> agent_label, cli, session_id, t_start, t_end, outcome}` — and the exporter/reporter **joins spans
> to runs** by `(session_id, time window)`, falling back to `trace_id` grouping.

Ledger write points, by launcher:

| Launcher | Who writes the ledger rows | Notes |
|---|---|---|
| Outer session (any ptp command) | The command's outer session, via Bash, immediately before/after the main work | Covers `agent_role=main` and wraps the whole invocation. |
| `ptp-run-at-model` step 5 | Outer session, around the single foreground spawn | Spawns are **foreground and serialized** → windows never overlap → attribution is exact. |
| `workflows/ptp-full-apply.js` | The **spawned agent itself** (`ptp:ptp-apply` / `ptp:ptp-review` both have `Bash`), because the workflow sandbox likely cannot write files **[ASSUMPTION]** | Belt-and-braces: the workflow also returns `{run_id, label, phase}` per agent so the outer session can reconcile. |
| `codex exec` shell-out | The shelling-out session (it already knows epic, command, and exact process window) | Perfect attribution for Codex with zero Codex-side metadata. |

**Unclosed runs** (agent crashes, session killed) are repaired by the reporter: a run with no `t_end`
is closed at the last observed span in its window and flagged `outcome=unclosed`. Ledger writes are
**append-only single lines** — never read-modify-write — so concurrent writers can't corrupt it.

**Known attribution risk [RISK-A]:** in the *workflow fan-out* case, if `ptp-full-apply` is ever made
concurrent (today it is strictly sequential — `for` loop with `await`), run windows overlap and the
`(session_id, window)` join becomes ambiguous. Mitigations, in order: (a) group by `trace_id` and
attribute a whole trace to one agent **[ASSUMPTION: each agent turn gets its own root
`claude_code.interaction` span / trace]**; (b) if no discriminator exists, attribute to the workflow
run as a whole with `agent_role=workflow-agent, agent_label=ambiguous` — degraded but never wrong.
Today's sequential loop makes this a *future* risk, not a slice-1 blocker.

## Design question 2 — the simplest viable local sink on Windows

Ranked, no Grafana/Jaeger/Honeycomb, no Docker:

1. **A ~150-line bundled Node OTLP/HTTP receiver** (`scripts/ptp-otel-sink.js`, new dir). Listens on
   `127.0.0.1:4318`, accepts `POST /v1/traces` + `/v1/logs`, flattens each span/event to one record,
   appends to NDJSON **and** CSV. Node is already a hard prerequisite (`npx openspec`). Zero install,
   zero new binary, cross-platform, and — decisively — it is the component that makes CSV
   *first-class* rather than a post-processing step.
   - **[RISK-B] protocol:** the receiver must parse `http/json`. Set
     `OTEL_EXPORTER_OTLP_PROTOCOL=http/json`. **[ASSUMPTION]** Claude Code and Codex both honor it;
     if either only emits `http/protobuf`, the receiver needs a protobuf decode (a real dependency)
     — at which point fall back to option 2. This is the single biggest technical unknown and should
     be spiked **first** in slice 1.
2. **`otelcol-contrib` with a `file` exporter** — one YAML, one downloaded binary, guaranteed
   protocol coverage. Costs a manual install step and produces raw OTLP-JSON that still needs a
   flatten+CSV pass.
3. **`OTEL_LOGS_EXPORTER=console` redirected to a file** — rejected: no redirect seam on the
   interactive TUI path (see platform research #2). Kept only as a documented headless escape hatch.

**Lifecycle:** the sink runs in the background, writes a
`.ptp-otel-sink.pid` + port lockfile, is idempotent (a second start no-ops if the port is live), and
is stopped by `/ptp:telemetry stop`. **Superseded by an explicit user decision** (see open question 3):
the original conclusion here was that it must never be started implicitly by a pipeline command, because
an orphaned listener is a worse failure mode than missing data. The user has since ruled that starting it
by hand every epic is unacceptable friction, so it **auto-starts** whenever `telemetry.mode=on` and the
telemetry env is already configured, with the orphan made visible (one listener maximum via the port
probe, `started_by=auto` in the lockfile, reported by `status`) rather than merely avoided.
`/ptp:telemetry setup` is unaffected and stays manual and confirm-first. **[ASSUMPTION]** binding
`127.0.0.1:4318` is acceptable on the user's Windows dev machine; port is configurable.

**Export latency:** default OTel batch delays (~60s) would drop the tail of short runs. Set
`OTEL_BSP_SCHEDULE_DELAY=5000` / `OTEL_METRIC_EXPORT_INTERVAL=5000` and have the reporter tolerate a
short lag (documented, not silently wrong).

## Design question 3 — per-epic aggregation, mechanically

**Storage root: `openspec/telemetry/<epic>/` — a top-level sibling of `changes/`, NOT inside a change
folder.** Rationale (decisive): `/ptp:archive` **moves** `openspec/changes/<id>/` to
`openspec/changes/archive/YYYY-MM-DD-<id>/`. Telemetry stored inside a change folder would be
relocated and date-prefixed on archive, splitting an epic's timing history across active and archived
trees — exactly what "accumulate all their timing data in one place" forbids. A top-level per-epic
directory is stable across the entire lifecycle, and it is naturally per-**epic** rather than
per-change, which is what was asked for.

```
openspec/telemetry/
├── .gitignore              # ships with the layout: ignores raw/ and *.ndjson, keeps *.csv + *.md
├── <epic>/                 # e.g. 0032/
│   ├── runs.ndjson         # the ptp run ledger (append-only, one JSON object per line)
│   ├── raw/
│   │   └── <YYYYMMDD>.ndjson   # flattened spans/events, one per line, day-rotated
│   ├── spans.csv           # ← the first-class flat export (see Q4)
│   └── report.md           # optional, written by /ptp:telemetry report
└── _unattributed/          # spans that matched no run window — never dropped silently
```

- **Epic, not change**, is the directory key (`0032/`), so every story `0032_01`, `0032_02`, … and
  every command touching them appends to the same three files. `change_id` is a *column*, not a path
  segment — so per-change breakdowns are a `GROUP BY`, and per-epic aggregation is free.
- **`_unattributed/`** is non-negotiable: spans arriving with no open run (e.g. the user typing a
  non-ptp prompt in the same session) go there rather than being dropped or misattributed. It is also
  the health signal — a large `_unattributed/` means the ledger join is broken.
- **`.gitignore` ships inside the layout** because in consumer repos `openspec/` *is* tracked (in this
  repo it isn't). Default: ignore the raw NDJSON, **keep** `spans.csv` and `report.md`. **[ASSUMPTION]**
  a committed CSV is desirable (it is the shareable artifact); a `telemetry.git` config key can flip
  this to ignore-everything.
- **Retention:** `telemetry.retentionDays` (default 30) prunes `raw/` only, on `/ptp:telemetry report`.
  CSV and ledger are small and kept. Never auto-deletes on a pipeline command.

## Design question 4 — CSV as a first-class output

**Decision: dual-write at the sink, plus a deterministic rebuild.** Not "on-demand only", not
"incremental only" — both, because each alone has a disqualifying flaw:

- *Incremental-only* → the CSV is the sole copy; a schema change or a parse bug is unrecoverable.
- *On-demand-only* → the CSV is stale by default and reads as a post-processing afterthought, which
  the requirement explicitly rules out.

So:

1. **The sink writes both** as each batch arrives: append the flattened record to `raw/<date>.ndjson`
   **and** append the same record as a row to `spans.csv` (header written once on file creation).
   The CSV is therefore **always current** — open it in Excel mid-run and the rows are there. Same
   writer, same moment, no separate step: that is what makes it first-class.
2. **`/ptp:telemetry export [--rebuild]`** regenerates `spans.csv` **deterministically from
   `raw/*.ndjson` + `runs.ndjson`**, making the CSV idempotently reproducible, repairable after a
   crash, and re-derivable when the column set changes. The raw store remains the source of truth;
   the CSV is a *materialized view* that happens to be maintained eagerly.
3. **Late-arriving attribution.** A span can land before its run row is closed. The sink writes the
   row immediately with whatever attribution it has; `--rebuild` (and `report`) resolve
   `_unattributed` rows against the completed ledger. Documented, not hidden.

**Column set** (one row per span/event; stable, additive-only, `schema_version` guards future change):

| # | Column | Notes |
|---|---|---|
| 1 | `schema_version` | integer; bump on any breaking column change |
| 2 | `epic` | `0032` |
| 3 | `change_id` | `0032_01_agent-telemetry-tracking`; empty for epic-level/unattributed |
| 4 | `command` | `/ptp:brainstorm`, `/ptp:full-apply`, … |
| 5 | `phase` | `brainstorm` \| `plan` \| `apply` \| `review` \| `archive` \| `deploy` \| `other` |
| 6 | `agent_role` | `main` \| `subagent` \| `workflow-agent` \| `codex` |
| 7 | `agent_label` | e.g. `apply:0032_01`, `review:0032_01` (from the workflow `label`) |
| 8 | `cli` | `claude` \| `codex` |
| 9 | `run_id` | ledger join key |
| 10 | `session_id` | Claude Code session id |
| 11 | `trace_id` / 12 `span_id` / 13 `parent_span_id` | enables critical-path reconstruction |
| 14 | `span_kind` | `llm_request` \| `tool` \| `tool.execution` \| `interaction` \| `api_request` \| `tool_result` |
| 15 | `tool_name` | `Bash`, `Grep`, `Read`, `Edit`, `Agent`, `Workflow`, … (empty for LLM spans) |
| 16 | `tool_class` | derived bucket: `search` \| `read` \| `write` \| `build_test` \| `git` \| `agent` \| `other` — **this is what makes "builds/tests vs repo search" answerable** |
| 17 | `model` | `opus`, `sonnet`, codex model id |
| 18 | `start_ts` / 19 `end_ts` | ISO-8601 **UTC** with milliseconds |
| 20 | `duration_ms` | integer |
| 21 | `success` | `true` \| `false` \| empty |
| 22 | `error` | short reason, empty on success |
| 23 | `input_tokens` / 24 `output_tokens` / 25 `cost_usd` | LLM spans only; empty otherwise |
| 26 | `notes` | free text (e.g. `unclosed`, `late-attributed`) |

CSV hygiene: RFC-4180 quoting, `\n` in fields escaped, UTF-8 **with BOM** so Excel on Windows opens
it correctly **[ASSUMPTION: Excel is the primary consumer, per the request]**, `CRLF` line endings for
the CSV specifically (note: the repo's `.gitattributes` enforces LF — the CSV needs an explicit
`*.csv -text` or `text eol=crlf` entry, easy to miss).

`tool_class` derivation (col 16) is a small, documented, single-source mapping table — e.g. `Bash`
commands matching `npm test|dotnet build|pytest|jest|msbuild` → `build_test`, else `git *` → `git`,
`Grep`/`Glob` → `search`. **[ASSUMPTION]** heuristic-but-transparent beats precise-but-unknowable; the
raw `tool_name` + Bash command prefix is preserved so a wrong bucket is re-derivable by `--rebuild`.

## Design question 5 — the reporting layer

**`/ptp:telemetry <subcommand>`** — one command, one `ptp-telemetry` skill (ptp's established
command-is-thin, skill-owns-the-protocol shape):

| Subcommand | Does |
|---|---|
| `setup` | The **one** interactive writer: shows the exact `settings.json` `env` block + `~/.codex/config.toml` `[otel]` block as a diff, writes only on explicit confirmation (mirrors `/ptp:config`). |
| `start` / `stop` / `status` | Sink lifecycle + a read-only preflight verdict (is telemetry env set? is the sink live? is Codex configured?). |
| `export [--rebuild]` | Deterministic CSV regeneration from the raw store. |
| `report [selector]` | The analysis. Accepts the standard `ptp-change-selector` grammar (`epic:0032`, `epic:all`, bare id) — **reuses existing resolution, adds no new grammar**. |

`report` output (read-only; writes `report.md` only when asked):

- **Two headline numbers, never conflated:** `Σ work time` (Σ llm + Σ tool) and `critical-path wall
  time`, plus `concurrency_factor = Σwork / wall`. A factor of 2.4 means "you had ~2.4 agents' worth
  of work in flight" — that is the honest way to present the fan-out, and it is why the naive
  `wall − llm − tool` subtraction is banned.
- **Breakdown by:** phase (brainstorm/plan/apply/review/archive/deploy) × `agent_role`
  (main/subagent/workflow-agent/codex) × `span_kind`, and a `tool_class` split within tool time so
  "repo search vs builds/tests" is directly readable.
- **Top-N time sinks:** slowest individual spans, slowest tool_class, most-repeated tool call
  (repeated identical `Grep`s across review iterations is the classic ptp waste pattern).
- **Per-iteration view for review loops** — `ptp-review-loop` runs up to `review.maxIterations`;
  cost-per-iteration is likely the single highest-value number this whole feature produces.
- **Data-quality footer:** unattributed span count, unclosed run count, whether Codex data is present.
  A report that silently hides a broken join is worse than no report.

## Design question 6 — graceful degradation when Codex is off/missing

Reuse `ptp-codex-mode`'s existing three-mode resolution verbatim; add **no** new Codex gate:

- `codex.mode=off`, or `auto` with `codex` absent → **no Codex rows**. `report` states
  *"Codex: not run (codex.mode=auto, CLI absent)"* in the data-quality footer. Not an error, not
  silent. This mirrors ptp's existing non-silent-skip rule.
- `codex` present but its `[otel]` block unconfigured → Codex **runs** but emits nothing. The ledger
  still records the shell-out window and its wall time, so the report shows *Codex wall time with no
  internal breakdown* — strictly better than nothing, and clearly labelled.
- `codex exec` metrics support is version-dependent → traces+logs only is the assumed baseline;
  missing metrics degrade a column, never the report.
- `codex mcp-server` → no telemetry at all; ptp doesn't use it, so no impact. Documented.

**Symmetrically, the whole feature degrades to nothing:** `telemetry.mode` defaults to **`off`**.
With it off, every ptp command is byte-identical to today. With it `on` but the env unverifiable, the
fast-mode **advisory** pattern applies — non-blocking note, run proceeds, no data. Telemetry never
fails a pipeline command; that is a hard rule.

## Design question 7 — phasing

| Slice | Scope | Ships value alone? |
|---|---|---|
| **0032_01** | Contract + storage layout + run ledger + Node OTLP sink + Claude Code OTel + **CSV dual-write** + `/ptp:telemetry setup/start/stop/status/export`. **Spike `http/json` support first (RISK-B).** | **Yes** — Claude-side LLM-vs-tool timing per epic, openable in Excel. |
| **0032_02** | Codex `[otel]` wiring + `cli=codex` rows + graceful-degrade contract + ledger rows around every `codex exec` call site. | Yes — adds the second reviewer's time. |
| **0032_03** | `/ptp:telemetry report` — aggregate vs critical path, phase × role × span_kind, `tool_class` split, per-review-iteration cost, data-quality footer. | Yes — the actual "where is time wasted" answer. |
| **0032_04** *(optional)* | Hooks-based tool ledger as an OTel-free fallback; retention/pruning; `_unattributed` triage. | Optional hardening. |

Slice 1 deliberately includes CSV (not deferred to slice 3) — that is what "first-class, not an
afterthought" means in a phasing plan.

---

## Options considered

### Option A — Bundled Node OTLP sink + ptp run ledger + dual-written CSV  ⭐ recommended

Everything described above: a small `scripts/ptp-otel-sink.js` receiver on `127.0.0.1:4318`, a
`openspec/telemetry/<epic>/` store, an append-only run ledger for attribution, CSV written by the sink
as data arrives and rebuildable from raw, a `telemetry.*` config block copying `codex.mode`'s layered
forgiving reader, and a `/ptp:telemetry` command + skill.

- **Changes:** new `telemetry` capability spec; new command + skill; new `scripts/` dir (new packaging
  surface — `workflow-packaging` spec delta, and the `.gitattributes` CRLF self-heal precedent from
  `0018_02` applies to a shipped `.js` script too); deltas on `run-at-model` (ledger write at the
  spawn boundary), `codex-mode` (Codex telemetry note), `config` (new keys + `/ptp:config` registry
  entry), `plugin-docs` (README), `workflow-packaging`; `workflows/ptp-full-apply.js` gains ledger
  emission; version bump.
- **Blast radius:** **low by construction.** Default `telemetry.mode=off` ⇒ every existing flow is
  byte-identical. All ledger writes are additive appends around existing spawn points; none can fail
  a command (fire-and-forget, errors swallowed to the sink log).
- **Effort:** medium — 3 slices, ~1 new script + 1 skill + 1 command + 5 spec deltas. The sink is the
  only genuinely new code; everything else is ptp's existing doc-contract pattern.
- **Reversibility:** **high** — delete `openspec/telemetry/`, set `telemetry.mode=off`, remove the env
  block. Nothing in the pipeline depends on telemetry existing.
- **Risks:** **[RISK-B]** `http/json` support (spike it first — this is the one thing that could
  invalidate the sink); **[RISK-A]** attribution ambiguity if the workflow ever goes concurrent;
  localhost port binding on Windows; a long-running orphaned sink process (mitigated by explicit
  start/stop + pidfile).

### Option B — Hooks-only, no OpenTelemetry

ptp ships `hooks.json` (a new plugin surface) with `PreToolUse`/`PostToolUse`/`SessionStart`/
`SubagentStop` hooks that write CSV rows directly. Pair Pre/Post to derive tool durations; hooks
receive `session_id`, `tool_name`, `cwd`.

- **Pros:** no network listener, no env vars, no settings edit, no external process, works on Windows
  trivially, **CSV is the native format** (no OTLP flattening at all), and hooks fire for subagent
  tool calls too. By far the lowest setup burden.
- **Cons — disqualifying for the stated goal:** hooks give **tool time only**. There is **no LLM-call
  timing**, no TTFT, no tokens, no cost. Recovering LLM time would require exactly the
  `wall − tool` subtraction the brief explicitly warns against. Also: **no Codex coverage at all**
  (hooks are a Claude Code mechanism), and per-tool-call hook overhead on every single tool
  invocation across the whole pipeline.
- **Verdict:** the request is *"LLM calls vs tool execution"*. Option B can only answer half of it.
  **Rejected as the primary mechanism, adopted as slice 4's OTel-free fallback** for users who won't
  run a local listener.

### Option C — `otelcol-contrib` + file exporter + DuckDB/SQL reporting

Point both CLIs at a real OpenTelemetry Collector (`otelcol-contrib`, one YAML) writing OTLP-JSON
files; `/ptp:telemetry report` loads them into DuckDB (or `csv`+pandas) for querying.

- **Pros:** **guaranteed protocol coverage** — kills RISK-B outright; batching, retries, and
  resource-attribute processors for free; the collector config could even stamp attributes; scales to
  months of data; SQL is a far better analysis surface than a flat CSV once questions get complex.
- **Cons:** a **downloaded binary prerequisite** on top of ptp's already-long prerequisite list
  (OpenSpec, Superpowers, optional prd-taskmaster, optional Codex) — meaningful adoption friction, and
  ptp's README prerequisite section is already a barrier. Collector YAML is a second config language.
  Raw OTLP-JSON still needs the same flatten+CSV pass Option A writes anyway, so **CSV is *not* free
  here** — it's an extra step, which is the opposite of "first-class". DuckDB is a further dependency.
- **Verdict:** the right **escape hatch**, not the default. Ship it as a documented alternative sink
  in slice 1 (the store format is identical either way — only the receiver differs), and **promote it
  to default if the RISK-B spike shows `http/json` is unsupported.**

### Options considered and dropped early

- **Wrap every agent in a separate `claude -p` process** so each gets its own
  `OTEL_RESOURCE_ATTRIBUTES` (perfect attribution, no ledger needed) — **rejected:** it would rewrite
  ptp's entire spawn architecture (`ptp-run-at-model`, `ptp-full-apply.js`), lose the Agent tool's
  context sharing, and is wildly disproportionate to an observability feature.
- **Parse Claude Code's own session transcript JSONL** instead of OTel — **rejected:** undocumented,
  version-fragile, no Codex coverage, and timing granularity is not guaranteed.
- **Store telemetry inside `openspec/changes/<change>/telemetry/`** — **rejected:** `/ptp:archive`
  moves change folders (see Context table), which would scatter an epic's history across
  `changes/` and `changes/archive/YYYY-MM-DD-*/`. Directly contradicts "one place per epic".

---

## Recommendation

**Option A**, phased as `0032_01` → `0032_02` → `0032_03`, with **Option C documented as an
alternative sink from day one** and the `http/json` protocol spike as the *first* task of slice 1.

Reasoning:

1. **It answers the actual question.** Only OTel gives per-LLM-call `duration_ms`; Option B
   structurally cannot, and the brief's own concurrency caveat forbids inferring it by subtraction.
2. **The hard part is attribution, and Option A solves it cheaply.** Because all three Claude agent
   tiers share one process, no per-spawn plumbing exists to build — the run ledger (an append-only
   NDJSON of `{epic, change_id, command, agent_role, window}`) is ~40 lines of contract and slots into
   spawn points ptp already documents in `ptp-run-at-model` and `ptp-full-apply.js`.
3. **CSV is genuinely first-class, not bolted on.** The sink is *already* flattening every span to
   write NDJSON; emitting the CSV row in the same breath costs one extra `append` and makes the file
   live and openable mid-run — while `export --rebuild` keeps the raw store authoritative so the CSV
   is disposable and re-derivable. Option C would make CSV a downstream conversion step, which is
   exactly the "afterthought" posture the requirement rules out.
4. **Blast radius is near-zero and reversibility is total.** `telemetry.mode=off` by default means
   every existing ptp flow stays byte-identical until the user opts in; the whole feature is
   deletable by removing one directory and one config key.
5. **It fits ptp's established shapes** — layered forgiving config reader (`ptp-codex-mode`), thin
   command over a single-source-of-truth skill, `ptp-change-selector` grammar reuse, non-silent skip,
   and the fast-mode *declare-verify-advise-never-enable* posture for the one setting ptp must not
   write itself.

**The one thing that could change this recommendation** is the RISK-B spike: if neither Claude Code
nor Codex will emit `http/json`, the bundled Node sink needs a protobuf decoder and Option C's
collector becomes the better default. The storage layout, ledger, CSV schema, and reporting layer are
**identical** under either sink — so that spike is cheap to run and cannot invalidate the rest of the
design.

## Open questions for the user (defaults assumed, nothing blocked)

1. **Commit the CSV?** Assumed **yes** (raw NDJSON ignored, `spans.csv` + `report.md` tracked) — a
   `telemetry.git` key can flip it.
2. **Store root** — `openspec/telemetry/<epic>/` assumed, for archive-stability. `.ptp/telemetry/`
   would keep `openspec/` purely spec-shaped if preferred.
3. **Auto-start the sink?** Assumed **no** — explicit `/ptp:telemetry start`, because an orphaned
   listener is worse than missing data. **Answered by the user: yes, auto-start it.** Running
   `/ptp:telemetry start` by hand at the top of every epic is unacceptable friction, and the operation
   writes no Claude Code setting, so it auto-runs from a shared preamble when `telemetry.mode=on` and the
   env is already configured. The orphan concern is addressed by making the orphan visible (port-probe
   idempotence, `started_by=auto` in the lockfile, surfaced by `status`), not dismissed. This does
   **not** extend to `/ptp:telemetry setup`, which writes `settings.json` and therefore remains the
   manual, interactive, confirm-first exception required by the hard rule above.
4. **Should `telemetry.mode=on` be settable per-project only?** Assumed layered like every other ptp
   key (global then project).
