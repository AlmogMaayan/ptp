# TLDR — 0032_01_agent-telemetry-tracking

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add the telemetry foundation — a per-epic, append-only run ledger plus a
spreadsheet-ready CSV, off by default and incapable of failing a ptp command — that every later
OpenTelemetry slice will attribute its spans against.

## What changes

- New `openspec/telemetry/<epic>/` store, deliberately outside the change folder so `/ptp:archive`
  cannot scatter an epic's history.
- New append-only `runs.ndjson` ledger: two lines per run (open, then close) sharing a `run_id`, so a
  crashed run is still visible as `unclosed` and no writer ever needs a read-modify-write.
- New `runs.csv` dual-written with each close — RFC-4180, UTF-8 with BOM, CRLF — openable in Excel
  mid-pipeline with no export step.
- New `telemetry.mode` (default `off`) and `telemetry.root` config keys, read with the same forgiving
  posture as `codex.mode`, and settable via `/ptp:config`.
- New `/ptp:telemetry` command with a read-only `status` subcommand.
- Ledger write points added at the `ptp-run-at-model` spawn/relay boundary, the `codex exec` shell-out
  windows, and the `ptp-full-apply` fan-out.
- No OpenTelemetry, no network listener, no settings edits — those are slices 02 and 03.

## Surface area

**Files**
- `skills/ptp-telemetry/SKILL.md` — added — owns the whole telemetry contract; the one place the record
  shape is defined.
- `commands/telemetry.md` — added — thin wrapper exposing `status`.
- `<telemetry.root>/.gitignore` and `<telemetry.root>/.gitattributes` — checked and created if absent
  on every gated write, in whichever repo the store lives — keep CSV, ignore NDJSON, and pin
  `*.csv -text` so CRLF survives. No repository-root git file is edited by this change.
- `skills/ptp-run-at-model/SKILL.md` — modified — opens the run after role resolution, closes it at the
  relay.
- `skills/ptp-codex-mode/SKILL.md` — modified — brackets the read-only `codex exec` window; the
  flag-append rule is untouched.
- `workflows/ptp-full-apply.js` — modified — measures wall time around each `agent()` call and returns
  one timing entry per agent (two per story), only when the launcher passes `telemetry: true`; still
  imports nothing.
- `skills/ptp-full-apply/SKILL.md` — modified — resolves the mode, passes the `telemetry` arg, and
  appends the workflow's measured rows (with the outcome mapping) after it returns.
- `agents/ptp-apply.md`, `agents/ptp-review.md` — modified — use a `run_id` supplied in their prompt
  rather than minting one, so the co-writer fallback actually reconciles.
- `skills/ptp-config/SKILL.md`, `commands/config.md` — modified — register the two new parameters
  across all eight enumerations, correcting the count drift.
- `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — catalog
  entry, config docs, lockstep version bump.
- `openspec/changes/0032_01_agent-telemetry-tracking/specs/{telemetry,config,plugin-docs}/spec.md` —
  added — one new capability plus two deltas.

**Classes / components**
- `ptp-telemetry` skill — new single-source-of-truth component for config resolution, store layout,
  record shape, append protocol, CSV rules, gate ordering, and `status`.
- `/ptp:telemetry` command — new thin delegating entry point.

**Methods / functions**
- None. The executable changes are all inline inside the existing loop in
  `workflows/ptp-full-apply.js` — timestamp capture, `run_id` minting and prompt injection, and the
  `timings` array; no function is added, removed, or renamed.

**Models / data**
- Run-ledger record — added — twelve fields (`run_id`, `epic`, `change_id`, `command`, `phase`,
  `agent_role`, `agent_label`, `cli`, `session_id`, `t_start`, `t_end`, `outcome`), NDJSON, one object
  per line.
- `runs.csv` row — added — the same twelve fields in the same order, one row per closed run.
- `telemetry` config block — added — `mode` (enum `off`/`on`) and `root` (string).
- Workflow per-story result record — modified — gains one timing entry per `agent()` call, each with
  `run_id`, `t_start`, `t_end`, `agent_label`. Only when the launcher passes `telemetry: true`;
  otherwise the record shape is unchanged.
