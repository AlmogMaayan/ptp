# Brainstorm — 0032_03_codex-telemetry

Autonomous brainstorm (run inline from `/ptp:plan-multiple` → `/ptp:plan`; **no clarifying questions
were asked** — assumptions are tagged **[ASSUMPTION]**). Slice-scoped, derived from the epic brainstorm
at `openspec/changes/0032_01_agent-telemetry-tracking/brainstorm.md`, specifically its design question 6
(graceful degradation when Codex is off or missing) and its Codex CLI platform research.

## Scope of this slice

Slice 3 of 4. It adds the **second span source**: Codex. Slice 1 shipped the run ledger, slice 2
shipped the receiver and the Claude-side spans; this slice points Codex at the same receiver and joins
its spans by a different mechanism. The report is slice 4.

## The one structural fact that shapes everything

`codex exec` is the **only separate OS process ptp starts.** Every Claude tier — the main session
agent, `ptp-run-at-model`'s foreground subagent, and `workflows/ptp-full-apply.js`'s `agent()` fan-out
— lives inside one Claude Code process, which is why slice 2 needed exactly one session-level
configuration and one `session_id`-based join.

Codex is the opposite. It is a separate process with its own configuration file
(`~/.codex/config.toml`), its own session identity, and its own trace roots. So:

- It needs its **own** exporter configuration, in a file **outside the repository**.
- Its spans **cannot** be joined by the Claude `session_id`. They must be joined by the *process
  window* — which slice 1 already records, because the shelling-out session brackets each `codex exec`
  call with a ledger run and therefore already knows the epic, the change id, the command, and the
  exact start and end instants.

That second point is the good news: Codex attribution is *exact* with zero Codex-side metadata. It is
also genuinely different join logic from slice 2's, which is the main reason this is its own slice
rather than a footnote in slice 2.

## Platform research (load-bearing conclusions only)

- Codex OTel configuration lives in `~/.codex/config.toml` under `[otel]` — `exporter`,
  `trace_exporter`, `metrics_exporter`, with `otlp-http` as the transport.
- Coverage varies by invocation mode: interactive `codex` is full; **`codex exec` yields traces and
  logs, with metrics support version-dependent**; `codex mcp-server` emits nothing as of the tested
  version.
- Fallback diagnostics (`log_dir`, `RUST_LOG`) are too unstructured for LLM-versus-tool aggregation and
  are not pursued.

**[ASSUMPTION]** `codex exec` honors the same `otlp-http` protocol encoding the slice-2 receiver
accepts. If it does not, the same fallback that slice 2 documents applies — the collector sink accepts
both — and only the receiving process changes, not the store, the join, or the schema.

**[ASSUMPTION]** Codex inherits environment from the Claude Code process it is spawned from, but its
telemetry is configured by its own TOML file rather than by inherited `OTEL_*` variables; the design
does not rely on inheritance either way.

## Design question: how much new gating does Codex telemetry need?

**Answer: none.** `ptp-codex-mode` already owns a three-mode resolution (`auto` / `required` / `off`),
a non-silent-skip rule, and the canonical `codex exec` flag-append rule. Adding a second gate would
create two places that can disagree about whether Codex ran — the classic source of a report that
confidently shows zero Codex time when Codex actually ran fine.

So the contract reuses the existing resolution **verbatim** and adds no new gate. The degradation
ladder falls out of it:

| Situation | Result | How it is reported |
|---|---|---|
| `codex.mode=off`, or `auto` with the CLI absent | No Codex rows at all | Stated explicitly, never silent — mirrors the existing non-silent-skip rule |
| Codex present, `[otel]` unconfigured | Codex runs; the slice-1 ledger still records the shell-out window | **Codex wall time with no internal breakdown**, clearly labelled — strictly better than nothing |
| `codex exec` metrics unsupported in this version | Traces and logs still arrive | A column degrades; the run never does |
| `codex mcp-server` | No telemetry | Documented; ptp does not use it, so no impact |

The second row is the interesting one and the reason this slice is worth shipping even for a user whose
Codex is not telemetry-configured: because slice 1 brackets the process window, you *always* get Codex
wall time. This slice's `[otel]` wiring only adds the breakdown *inside* that window.

## Options considered

### Option A — point Codex at the same receiver, join by ledger process window ⭐ recommended

Extend `/ptp:telemetry setup` to also render and confirm-write the `~/.codex/config.toml` `[otel]`
block targeting `127.0.0.1:<telemetry.port>`; the receiver already accepts anything OTLP, so it needs
no Codex-specific branch beyond `cli=codex` and the different join.

- **Pros:** one sink, one store, one CSV, one schema. Codex and Claude rows sit side by side and slice
  4 renders both with no changes because `cli` is already column 8. Attribution is exact.
- **Cons:** writes a file *outside the repository*, which is a materially bigger consent ask than
  `settings.json` and needs its own explicit statement rather than being folded into the existing
  confirmation.
- **Blast radius:** low. No change to the `codex exec` command line, no new gate, and the whole thing
  degrades to "wall time only" rather than to an error.

### Option B — a separate Codex sink and a separate CSV

Give Codex its own receiver port and its own output file, merged only at report time.

- **Pros:** total isolation; a Codex protocol quirk cannot corrupt Claude rows.
- **Cons:** two lifecycles to start and stop, two schemas to keep in step, and the merge becomes slice
  4's problem — which reintroduces exactly the "CSV as a post-processing artifact" posture the epic
  rejected. **Rejected.**

### Option C — skip `[otel]` entirely and report only the ledger's Codex wall time

Ship nothing but the degradation contract; Codex time is a single opaque number.

- **Pros:** zero new configuration, zero consent ask, and it already works from slice 1.
- **Cons:** it answers "how long did the reviewer take?" but not "was the reviewer waiting on the model
  or on tools?", which is the epic's actual question — and with `codex.mode=auto` and Codex present,
  the reviewer is a large fraction of review time. **Rejected as the goal, adopted as the fallback** —
  it is precisely what row 2 of the degradation ladder delivers.

## Recommendation

**Option A**, with Option C as the built-in fallback rather than an alternative. Reuse
`ptp-codex-mode`'s three-mode resolution verbatim, add no new gate, never alter the canonical
flag-append rule, and make the `~/.codex/config.toml` write a separately-consented step inside
`/ptp:telemetry setup` because it lands outside the repository.
