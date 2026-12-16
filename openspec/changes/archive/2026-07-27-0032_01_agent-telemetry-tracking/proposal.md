# Proposal — 0032_01_agent-telemetry-tracking

## Why

ptp runs the same pipeline (brainstorm → plan → apply → review → archive) across many agents and CLIs
per epic, but emits no durable timing data at all — so "where is time wasted?" is currently
unanswerable except by watching the TUI. This slice lays the attribution spine that makes every later
timing measurement joinable to an epic, a change, a command, and an agent role.

## What Changes

- Add a `telemetry` capability: a per-epic telemetry store rooted at `openspec/telemetry/<epic>/`,
  a top-level sibling of `openspec/changes/`.
- Add an append-only NDJSON **run ledger** (`runs.ndjson`) recording one *run window* per ptp
  main-work invocation, with `run_id`/`epic`/`change_id`/`command`/`phase`/`agent_role`/`agent_label`/
  `cli`/`session_id`/`t_start`/`t_end`/`outcome`.
- Dual-write a flat, RFC-4180, UTF-8-BOM `runs.csv` alongside the ledger so the store is
  spreadsheet-readable with no export step.
- Add a `telemetry.mode` (default `off`) + `telemetry.root` layered config block, resolved by the same
  forgiving reader posture as `codex.mode`, plus its `/ptp:config` parameter-registry entries.
- Add a `/ptp:telemetry` thin command over a new `ptp-telemetry` skill, with the `status` subcommand.
- Add ledger write points at `skills/ptp-run-at-model/SKILL.md`'s spawn boundary, at the read-only
  `codex exec` reviewer call sites, and around `workflows/ptp-full-apply.js`'s fan-out.
- Correct the drifted `config` capability spec (it still says "four parameters" and omits `roles.main`).
- No breaking changes: with `telemetry.mode=off` (the default) every existing flow is byte-identical.

## Context

ptp today has no observability surface whatsoever. `.claude-plugin/plugin.json` declares no hooks,
there is no `scripts/` directory, and neither `skills/ptp-run-at-model/SKILL.md` nor
`workflows/ptp-full-apply.js` records so much as a timestamp — `ptp-full-apply.js` returns
`{ results, halted, total }` with no timing field anywhere. The user's question ("how much time goes to
LLM calls versus tool execution, per epic?") therefore has no data to answer it from.

The full epic's answer is OpenTelemetry, but the brainstorm's own analysis identifies the hard part as
**attribution, not collection**: Claude Code spans carry `session.id`, model, tool name and duration but
nothing about epic, change id, ptp command, or agent tier, and `OTEL_RESOURCE_ATTRIBUTES` is fixed at
process start so it cannot vary per epic within a session. The brainstorm's conclusion — *"The ptp run
ledger is the load-bearing new artifact, not the exporter"* — is what this slice builds. Every later
slice joins spans to runs by `(session_id, time window)` against the ledger written here.

Storage lives at `openspec/telemetry/<epic>/`, deliberately outside the change folder, because
`/ptp:archive` **moves** `openspec/changes/<id>/` to `openspec/changes/archive/YYYY-MM-DD-<id>/`.
Telemetry stored inside a change folder would be relocated and date-prefixed on archive, splitting an
epic's timing history across the active and archived trees — precisely what "accumulate all of an
epic's timing data in one place" forbids.

Part of splitting the agent-telemetry-tracking epic (OTel timing telemetry for Claude Code + Codex CLI
agents, per-epic storage, CSV export) into slices `0032_01_agent-telemetry-tracking`,
`0032_02_otel-sink-and-csv`, `0032_03_codex-telemetry`, `0032_04_telemetry-report`. This slice depends
on nothing — it is the foundation the other three build on.

## Goals

- With `telemetry.mode=on`, every `ptp-run-at-model` main run records exactly one ledger *run* — an open
  line appended before the spawn and a close line appended at the relay, sharing one `run_id` — carrying
  the resolved `agent_role`, `cli`, and terminal `outcome`.
- A user can open `openspec/telemetry/0032/runs.csv` in Excel mid-pipeline and read wall-clock duration
  per command, per phase, per agent role, per CLI, across every change in the epic.
- With `telemetry.mode=off` (the default), no telemetry file is created or written and every ptp command
  behaves byte-identically to before this change.
- A telemetry failure (unwritable path, malformed config, missing directory) never fails, blocks, or
  alters the outcome of the ptp command it is observing.
- `/ptp:telemetry status` reports the resolved mode, the store root, per-epic run counts, and the count
  of unclosed runs, without writing anything.
- Concurrent writers never lose or overwrite an existing ledger line, because every write is a single
  append of one line and no writer ever reads-modifies-writes. No lock is taken, so the guarantee stops
  there: a torn trailing line remains possible and is skipped by the reader rather than aborting it.

## Non-goals

- **No OpenTelemetry.** No SDK, no exporter, no OTLP receiver, no network listener, no port binding.
  Span-level LLM-vs-tool timing is `0032_02_otel-sink-and-csv`.
- **No settings writes.** This slice writes no `settings.json` `env` block and no
  `~/.codex/config.toml` `[otel]` block. That interactive opt-in writer is `/ptp:telemetry setup` in
  `0032_02_otel-sink-and-csv` / `0032_03_codex-telemetry`.
- **No `setup` / `start` / `stop` / `export` / `report` subcommands.** Only `status`.
- **No aggregation or analysis.** No critical-path reconstruction, no `concurrency_factor`, no
  `tool_class` split — that is `0032_04_telemetry-report`.
- **No hooks.** The brainstorm's Option B hooks-based OTel-free fallback is dropped from this epic
  entirely, not deferred within it.
- **No retention or pruning.** Nothing in this slice deletes telemetry data; pruning arrives with the
  `raw/` tree in `0032_04_telemetry-report`.

## Alternatives considered

**Store telemetry inside `openspec/changes/<change-id>/telemetry/`.** Zero new top-level surface, and
the data sits next to the artifacts it describes. *Rejected* — `/ptp:archive` moves change folders into
`openspec/changes/archive/YYYY-MM-DD-<id>/`, so an epic's history would fragment across the active and
archived trees the moment its first story archived, and the directory key would be per-*change* when the
requirement is explicitly per-*epic*. Blast radius of the rejection is nil; reversibility of the chosen
layout is total (delete one directory).

**Derive attribution from `OTEL_RESOURCE_ATTRIBUTES` instead of a ledger**, giving each agent its own
resource attributes and removing the need for any ptp-side record. *Rejected* — resource attributes are
fixed at process start, and all three Claude agent tiers (main session, `ptp-run-at-model` foreground
subagent, `ptp-full-apply` `agent()` fan-out) share **one** Claude Code process; one session routinely
spans several epics. Making it work would require wrapping every agent in a separate `claude -p`
process, rewriting ptp's entire spawn architecture and discarding the Agent tool's context sharing —
wildly disproportionate to an observability feature, and high-risk versus the ledger's near-zero risk.

**Skip the ledger and ship the OTLP sink first** (the brainstorm's own phase-1 shape). Fewer slices, and
span data arrives sooner. *Rejected as slice 1* — the sink carries every technical unknown in the epic
(`[RISK-B]` `http/json` protocol support, a brand-new `scripts/` packaging surface, a background
listener process, an interactive `settings.json` writer), while the ledger carries none. Sequencing the
risk-free spine first means the `[RISK-B]` spike outcome changes only slice 2's internals and can never
invalidate a shipped contract. The ledger also ships standalone value (per-epic wall-clock timing in a
spreadsheet) that the sink alone could not attribute.

**Parse Claude Code's session transcript JSONL** rather than recording windows. *Rejected* — the format
is undocumented and version-fragile, timing granularity is not guaranteed, and it yields no Codex
coverage at all.

## Design

**Config.** Two keys under a `telemetry` parent, resolved by the layered forgiving reader documented in
`skills/ptp-codex-mode/SKILL.md` — global `~/.claude/ptp/config.json` first, then project
`<repo>/.claude/ptp/config.json` overriding key-by-key, with any missing file / missing key / parse
error / out-of-enum value leaving the prior value and never throwing or STOPping:

| Key | Kind | Values | Default |
|---|---|---|---|
| `telemetry.mode` | enum | `off` \| `on` | `off` |
| `telemetry.root` | string | a repo-relative path | `openspec/telemetry` |

Both gain `/ptp:config` parameter-registry entries per `skills/ptp-config/SKILL.md` §*Parameter
registry*, plus the corresponding Step-2 menu line, Step-3 shape validation for the new `telemetry`
parent, Step-4 value-selection subsection, Step-5 parent-creation clause, error-handling row, and hard
rule. The reader lives in the new `ptp-telemetry` skill; `ptp-config` remains the strict writer.

**Store layout.** Under `<telemetry.root>/<epic>/`, where `<epic>` is the four-digit epic segment of the
change id per `skills/ptp-change-selector/SKILL.md` §1:

```
openspec/telemetry/
├── .gitignore          # writer-created; keeps *.csv, ignores *.ndjson
├── .gitattributes      # writer-created; `*.csv -text`, so CRLF survives normalization
├── 0032/
│   ├── runs.ndjson     # append-only run ledger, one JSON object per line
│   └── runs.csv        # dual-written flat view of the same rows
└── _unattributed/      # runs whose epic could not be resolved
```

Directories are created lazily on first write, and the two policy files are created **create-if-absent
on every gated write** — not only on the write that happens to create the root, so a pre-existing or
customized root still acquires them — idempotently, by the same gated fire-and-forget path, and not
authored into ptp's own tree. That
placement is not cosmetic: ptp's `.gitignore` ignores `/openspec/` outright and the plugin ships only
`commands/`, `skills/`, `workflows/`, `agents/`, and `.claude-plugin/`, so a policy file committed under
ptp's `openspec/` would be untracked here *and* absent from every consumer repo — the only repos where a
store actually exists. A per-directory `.gitattributes` also follows a customized `telemetry.root`,
which a fixed root-level entry could not. Ignoring the NDJSON while keeping the CSV is deliberate: the
ledger is per-machine raw capture that would conflict on every merge; the CSV is the shareable view.

**Ledger record.** One JSON object per line, twelve fields, written as a single atomic append —
never read-modify-write, so concurrent writers cannot interleave a partial record:

`run_id` (minted once, then propagated — see below) · `epic` · `change_id` (empty for epic-level or unresolved) ·
`command` (e.g. `/ptp:apply`) · `phase` (`brainstorm`|`plan`|`apply`|`review`|`archive`|`deploy`|`other`) ·
`agent_role` (`main`|`subagent`|`workflow-agent`|`codex`) · `agent_label` (e.g. `apply:0032_01`) ·
`cli` (`claude`|`codex`) · `session_id` · `t_start` / `t_end` (ISO-8601 UTC, milliseconds) ·
`outcome` (written: `completed`|`refused`|`needs-human-action`, empty on the open line).

A run is recorded as **two** appended lines — an open line with `t_end` and `outcome` empty, and a close
line carrying the same `run_id` with both populated. The reader pairs them by `run_id`; an open line
with no matching close is reported as `outcome=unclosed` — a **reader-derived** state that no writer
ever writes. This keeps every write a pure append.

`run_id` is **minted once and propagated, not re-derived**: whichever side opens the run first builds it
from `(session_id, agent_label, t_start)` and hands it to any other writer of the same run. This matters
in the `ptp-full-apply` fan-out, where the launcher and the spawned agent both observe one run: the
workflow mints the id when it captures `t_start`, injects it into the agent's prompt, and returns it, so
both write under the identical id. Independent re-derivation would not work — the two writers read their
clocks at different instants and would produce two ids for one run. `session_id` is the
ambient Claude Code session id where the writer has one and the empty string where it does not (a
`codex exec` window is attributed by the bracketing session's own row); `phase` comes from a documented
command→phase mapping with `other` as the fallback; `epic`/`change_id` come from the change id resolved
per `skills/ptp-change-selector/SKILL.md` §1. A field the writer cannot obtain is written empty — never
guessed, and never a reason to skip the write.

**Write points.** Three, each already a documented seam:

1. `skills/ptp-run-at-model/SKILL.md` — open **after** step 4 (role resolution, where `agent_role` and
   `cli` first become known; the resolved model is deliberately not part of the rationale, since step 3
   resolves it only for the `main=claude` branch and `model` is not a ledger field) and **before**
   step 5 (the spawn); close at step 6 (Relay),
   the single funnel both the `main=claude` and `main=codex` branches return through, mapping the
   skill's three terminal states straight onto `outcome`. The existing `fast:` preflight already
   occupies exactly this slot, so the insertion point is established precedent.
2. The read-only `codex exec` reviewer call sites governed by
   `skills/ptp-codex-mode/SKILL.md` §*Canonical Codex invocation flag-append rule* — the shelling-out
   session brackets the process with `cli=codex`, `agent_role=codex`. It already knows the epic, the
   command, and the exact process window, so Codex attribution is exact with zero Codex-side metadata.
3. `workflows/ptp-full-apply.js` — gated from *outside*, because the sandbox cannot read config: the
   launching skill resolves `telemetry.mode` and passes an explicit top-level boolean in `args`, by the
   same strict-boolean-identity convention the existing `fast` argument uses. When it is not `true` the
   workflow captures nothing, injects nothing, and returns today's exact prompts and result shape. The
   workflow sandbox exposes only `agent()`, `log()`, and `args`; it has no
   `fs`, `require`, `child_process`, or `process`, so it **cannot** write a file. It therefore records
   `t_start`/`t_end` around each `await agent(...)` — apply agent and review agent alike — and surfaces
   them **per measured agent** (one timing entry per `agent()` call, each with its own `agent_label`),
   so a story that ran two agents yields two windows rather than one ambiguous pair;
   the launching session (which has Bash) performs the append after the workflow returns. The spawned
   `ptp:ptp-apply` / `ptp:ptp-review` agents do have `Bash` and are the belt-and-braces fallback.

**Gate and failure posture.** Every write point begins with the same two-part gate: resolve
`telemetry.mode`; if it is not `on`, do nothing at all — no directory creation, no file touch. When it
is `on`, the write is fire-and-forget: any error (unwritable path, full disk, permission denial) is
swallowed and the ptp command proceeds unchanged. Telemetry never fails a pipeline command; that is a
hard rule, and it mirrors `ptp-codex-mode`'s "never crash, never STOP over a config typo" reader posture.

**Command surface.** `commands/telemetry.md` is a thin wrapper — frontmatter `description` +
`argument-hint`, a framing paragraph, `## Steps` that invoke the `ptp-telemetry` skill and STOP, and
`## Hard rules` — matching `commands/config.md` and `commands/version.md`. Its single subcommand
`status` is read-only: it resolves the mode and root, counts total/open/closed runs per epic, and
reports, running no git, no branch guard, and no `openspec validate`.

## Risks & edge cases

- **Empty store.** `status` on a repo that has never run with telemetry on finds no directory. It
  reports the **independently resolved** mode — which may well be `on` — together with "no telemetry
  store", rather than inferring `off` from the absence of a store or creating one. A read-only command
  never writes.
- **Unclosed runs.** A crashed session or killed agent leaves an open line with no close line. The
  reader flags it `outcome=unclosed` and `status` surfaces the count; nothing repairs it destructively,
  and a later close line arriving out of order still pairs correctly by `run_id`.
- **Concurrent appends.** Two agents writing simultaneously is the normal case. Single-line appends of
  a bounded-length record are the mitigation; no writer reads the file, so there is no lost-update
  window. A partially-flushed final line is tolerated by the reader, which skips unparseable lines
  rather than aborting.
- **Unresolvable epic.** A ptp command run outside any change context has no epic. Its rows go to
  `_unattributed/` rather than being dropped or guessed — the count is a health signal, not an error.
- **Config typos.** `telemetry.mode: "true"` is out of enum, so the forgiving reader leaves the value
  the prior layer resolved — `off` only when no earlier layer validly set `on`. A malformed
  `config.json` behaves the same way: it is ignored, not treated as `off`. Neither STOPs.
- **`telemetry.root` escaping the repo — or landing on it.** An absolute path, one containing `..`, and
  one resolving to the repo root itself (`""`, `.`, `./`, `/`) are all invalid. Like an invalid
  `telemetry.mode`, an invalid root is *ignored* rather than forced to the default: the value an
  earlier layer validly resolved stands, and `openspec/telemetry` applies only when no layer supplied a
  valid one. Rejecting the root-resolving cases matters as much as rejecting the escaping ones: the store
  writes its own `.gitignore`/`.gitattributes` into its root, so `telemetry.root: "."` would have
  telemetry clobber the repo's own git-policy files.
- **Excel and line endings.** Without the store-root `.gitattributes` a consumer repo's own
  `text=auto eol=lf` rule would normalize `runs.csv` to LF in the index, and the BOM alone would not
  stop Excel from mis-parsing on Windows. Creating it is part of the deliverable, not a follow-up —
  and it must be created by the writer, since ptp cannot ship a file into a repo it does not own.
- **Ledger growth.** The ledger grows one pair of lines per run, unbounded in this slice. At ptp's run
  rate this is kilobytes per epic; pruning is deliberately deferred rather than half-built here.
- **Contract-only change.** These are prompt-contract documents, so "it works" means the documented
  seams are unambiguous and self-consistent. The verification tasks are grep/`openspec validate`
  assertions, not a runtime test suite — this repo ships no test framework.

## Impact

- **New capability:** `openspec/specs/telemetry/` — store layout, ledger contract, CSV dual-write, the
  mode gate and never-fail rule, `/ptp:telemetry status`, and all three write points. The write-point
  requirements deliberately live here rather than as MODIFIED deltas on `run-at-model` and `codex-mode`,
  so the telemetry contract stays in one capability and neither host capability's existing requirements
  are rewritten. Files edited: `skills/ptp-run-at-model/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`,
  `workflows/ptp-full-apply.js`, its launcher `skills/ptp-full-apply/SKILL.md` (which resolves the gate
  and performs the append the sandboxed workflow cannot), and `agents/ptp-apply.md` /
  `agents/ptp-review.md` (which consume a supplied `run_id` instead of minting one, making the
  co-writer reconciliation real) — none of whose own contracts (relay, flag-append, packaging,
  orchestration, apply/review protocol) change.
- **`openspec/specs/config/spec.md`** — MODIFIED: `telemetry.mode` / `telemetry.root` join the parameter
  registry, and the drifted "four parameters" enumeration (which omits `roles.main`) is corrected.
- **`openspec/specs/plugin-docs/spec.md`** — ADDED: one new requirement covering README's documentation
  of the new command and config keys (the capability's existing requirements are untouched).
- **Backwards compatibility:** fully preserved. `telemetry.mode` defaults to `off`, under which no file
  is created and no existing behavior changes.
- **Docs:** `README.md` gains a `/ptp:telemetry` catalog entry and a
  `### telemetry.mode and telemetry.root` configuration subsection; `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` get a lockstep version bump.
- **Migration:** none — there is no prior telemetry data to migrate.

## Success criteria

- `openspec/specs/telemetry/` exists after archive, and `npx -y openspec validate
  0032_01_agent-telemetry-tracking --strict` passes.
- `commands/telemetry.md` and `skills/ptp-telemetry/SKILL.md` exist; the command delegates and does not
  restate the skill's steps, matching the `commands/config.md` shape.
- `skills/ptp-run-at-model/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, `skills/ptp-full-apply/SKILL.md`,
  and `commands/telemetry.md` each reference the ledger contract by pointing at `ptp-telemetry` rather
  than restating the record shape — the shape is defined in exactly one place.
- The `ptp-telemetry` skill documents creating `<telemetry.root>/.gitignore` and
  `<telemetry.root>/.gitattributes` idempotently on **every** gated write — not only on the write that
  creates the store root — and the repository's own root `.gitignore` / `.gitattributes` are left
  unmodified by this change.
- The `run_id` mint-once-then-propagate rule is *defined* in exactly one place across the shipped
  prompt-contract tree — `skills/ptp-telemetry/SKILL.md`, with `skills/`, `commands/`, `workflows/`,
  and `agents/` referencing it and never redefining it — and no shipped document describes a `run_id`
  re-derived independently by a second writer rather than propagated to it. (The planning artifacts and
  the spec delta necessarily restate the requirement; the criterion scopes "one place" to the tree the
  change ships, exactly as the record-shape criterion above does.)
- `skills/ptp-config/SKILL.md`'s registry contains `telemetry.mode` and `telemetry.root`, and its
  parameter-count sentence, Step-2 menu, Step-3 shape validation, Step-4 value selection, Step-5
  parent creation, error-handling table, and hard rules all cover them.
- Every ledger write point in the docs states the `telemetry.mode` gate and the fire-and-forget
  never-fail rule; no write point describes a read-modify-write.
- `workflows/ptp-full-apply.js` still imports nothing and calls only `agent()` and `log()`.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0032_01_agent-telemetry-tracking\brainstorm.md`
  (Option A, design questions 1 and 3, and the phasing table in design question 7).
- Existing contracts this slice attaches to: `skills/ptp-run-at-model/SKILL.md`,
  `skills/ptp-codex-mode/SKILL.md`, `skills/ptp-config/SKILL.md`,
  `skills/ptp-change-selector/SKILL.md`, `workflows/ptp-full-apply.js`.
