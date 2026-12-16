# Proposal — 0057_01_telemetry-attribution-and-baseline

## Why

The PTP token-reduction program is accepted or rejected against a measured pre-change baseline, and no
such baseline exists: outer-session model rows carry no command/phase/change attribution, no reader
totals tokens by command, and nothing has ever recorded the rendered prompt/artifact word counts the
program's fallback proxy is stated in. Every later slice changes exactly the surfaces that would make a
baseline captured afterwards worthless, so the measurement has to land first.

## What Changes

- Add one outer-session **command bracket** to the telemetry run ledger, emitting the `main`/`claude`
  role/CLI pairing the spec already reserved for it, so model rows produced in a ptp command's outer
  session are tagged with the invoking command, its pipeline phase, and the change id.
- Add `scripts/ptp-token-baseline.js`: a read-only tool that aggregates attributed model tokens per
  command, phase, and change over a fixed window, and computes exact word counts for rendered
  command/skill prompts and for the recurring planning artifacts of a fixed six-change representative
  set.
- Capture and freeze one baseline record under `baselines/`, carrying both halves plus an
  attribution-coverage figure, with input tokens recorded but excluded from the metric.
- Add a new `token-baseline` capability owning the record's shape, its counting rule, its immutability,
  and its honest degradation when no attributed rows exist.

## Context

`openspec/specs/telemetry/spec.md` already attributes spans by command, phase, and change: the run
ledger carries `command`, `phase`, `change_id`, and `epic`; the receiver copies those onto every span;
and the 26-column `spans.csv` schema carries them. `scripts/ptp-otel-sink.js` implements it. The
analysis's claim that telemetry is "unattributed" is about the *captured data* — the only local store is
`openspec/telemetry/_unattributed/`, a window predating those writers — not about the capability.

One attribution hole is real, and the spec names it: the ledger's role/CLI table reserves the
`main`/`claude` pairing for "a future whole-command outer-session row" that no write point emits. Work
done in a ptp command's **outer session** — routing, the skill and command descriptions presented before
any skill body loads, the telemetry preamble, the result relay — therefore falls inside no run window
and is written to `_unattributed/`. A bracket reaches the part of that between its two lines —
`ptp-run-at-model` step 4 through the relay. The routing turn and the description inventory precede
every ptp-authored line, and the final reporting turn follows the last one; both are measured by the
word corpus instead (see *Goals* and `design.md` §2.5). That is the surface the token-reduction program changes most
aggressively, so a baseline that excludes it cannot support the program's acceptance bar.

Nothing reads tokens per command either: `report` breaks **time** down by phase, role, span kind, and
tool class, and `analyze` renders a work breakdown. And nothing counts words: the analysis's own tables
were produced ad hoc and are not reconstructable or verifiable today.

## Goals

- Every model row produced in the outer session of a ptp command that routes main work through
  `skills/ptp-run-at-model/SKILL.md` **whose whole trace group** falls **between the bracket's two
  lines** (`ptp-run-at-model` step 4, the
  earliest point at which a ptp-authored line can write anything, through its close at the relay),
  carries that command, its phase, and the resolved change id. Rows outside that window are structurally
  out of reach of any write point and stay unattributed — before it, the routing turn and the
  command/skill description inventory the CLI loads before any skill body runs; after it, the final
  reporting turn, since no ptp-authored line runs after the session's last output; and across it, any
  trace group straddling either line, since the existing attribution rule resolves a group only to a run
  that contains all of it. The coverage figure
  quantifies both, and the word corpus, which counts descriptions separately, measures that surface.
- `node scripts/ptp-token-baseline.js tokens --from <ts> --to <ts>` prints total output tokens grouped
  by `command`, by `phase`, and by `change_id`, plus the coverage ratio — the share of in-window model
  tokens that **did** resolve to a run — with the unattributed total reported alongside it.
- `node scripts/ptp-token-baseline.js corpus` prints exact word counts, under one pinned counting rule,
  for every `commands/*.md` and `skills/*/SKILL.md` (description and body separately) and for the
  recurring planning artifacts of the six named representative changes.
- `node scripts/ptp-token-baseline.js capture --name <name> --from <ts> --to <ts> [--export-ran]` writes
  one frozen record under `baselines/` and refuses to overwrite an existing one.
- `node scripts/ptp-token-baseline.js verify baselines/<name>.json` recomputes every recorded word count
  from the recorded paths and reports each as matching, changed, or missing.
- A capture whose window holds no attributed model rows still succeeds, marking the telemetry half
  `pending` with the reason and leaving the word corpus as the operative proxy metric.

## Non-goals

- No change to any writer, reader, rubric, or prompt that this epic's later slices target: no artifact
  shape changes, no review-rubric changes, no command or skill prose compaction.
- No new `/ptp:` command and no eighth `/ptp:telemetry` subcommand — the router stays a thin router over
  seven leaf commands.
- No change to the span schema, the source-to-column mapping, `export`'s derivation, `report`, or
  `analyze`.
- No input-token metric: input tokens are recorded as informational only.
- No bracket for ptp commands that do not route main work through `ptp-run-at-model`.
- No retroactive attribution of the existing `_unattributed/` window.

## Alternatives considered

1. **Extend `/ptp:telemetry analyze`, or add an eighth subcommand, instead of a standalone script.**
   The telemetry spec freezes the router as "a thin router over seven leaf commands", freezes the
   substrate's section numbering, and requires a dispositioned reference sweep on any split. An eighth
   leaf therefore forces MODIFIED deltas across the router, the numbering map, and the sweep — a large
   blast radius on a frozen structure for a tool only slices 0057_01 and 0057_11 invoke. Rejected on
   blast radius; the standalone script is fully reversible (delete one file).
2. **Re-derive span rows inside the baseline tool rather than consuming `export`'s output.** Would
   remove the ordering constraint ("run `export` first"), but forks the source-to-column mapping table
   that the telemetry spec requires the receiver and `export` to share, creating exactly the drift the
   program is trying to remove. Rejected on correctness; the ordering constraint is recorded in the
   record instead.
3. **Baseline only the subagent rows and skip the outer-session bracket.** Lowest effort and zero new
   write points, but it measures the program against a window that structurally excludes the routing
   surface — descriptions and the umbrella router — that the program changes most. Rejected: it would
   make the 60% criterion unfalsifiable in the direction that matters.
4. **Commit the record under `openspec/`.** Rejected on a repository fact: `/openspec/` is gitignored
   here, so the program's fixed reference would not survive a clone.

## Design

The bracket is defined once, in `skills/ptp-telemetry/SKILL.md`, and referenced — not restated — from
`skills/ptp-run-at-model/SKILL.md`, matching how that file already references the auto-start preamble
and the ledger open. It occupies the same slot: the open line is appended after the preamble resolves
`telemetry.mode` (sharing that single resolution, so the off path still performs exactly one layered
config read), and the close line is appended when the command reports its terminal result, carrying
that relayed state as `outcome`.

Attribution correctness falls out of the existing containment rule rather than from new logic. The
bracket's window strictly encloses every inner run's window, and the receiver already attributes a trace
to the candidate with the **latest** `t_start` — the innermost fully-enclosing window. Inner spans
therefore keep their finer subagent attribution and the bracket receives only the spans no inner run
contains. Every span still resolves to exactly one run, so summing tokens over runs stays a partition
and no row is double-counted.

One non-obvious collision is handled explicitly. The report derives review-loop iterations by grouping
runs that share `change_id`, `command`, `phase`, and `agent_label` — a key that does **not** include
`agent_role`. A bracket labelled `plan:0057_01` would land in the same group as the subagent row of the
same command and inflate the iteration count. The bracket's `agent_label` is therefore
`command-<name>:<change_id>` (`command-plan:0057_01`), keeping the `<work>:<id>` shape while
guaranteeing a distinct key.

`scripts/ptp-token-baseline.js` is plain Node with no dependencies, matching `scripts/ptp-otel-sink.js`
and `scripts/ptp-telemetry-analyze.js`. `tokens` reads exactly `<telemetry.root>/<dir>/spans.csv` for each
immediate child directory `<dir>`, `_unattributed/` included — the canonical materialized view rather
than a glob, which could sweep a stale copy into a frozen record — filters to LLM rows within `[from, to)`, and sums
`output_tokens` grouped by `command`, `phase`, and `change_id`; `input_tokens` is summed separately and
emitted with `excluded: true` and the cache-affected reason. `corpus` counts words under counting rule
v1 — decode UTF-8, strip a BOM, normalize CRLF to LF, count maximal runs of non-whitespace — recording
per file its path, SHA-256, and count, so a recorded number stays verifiable even where the counted file
is not committed. `capture` composes both halves into one record with `frozen: true`, the git ref, the
counting-rule version, and the window; it fails rather than overwriting.

## Risks & edge cases

- **A command never reaches its terminal report** (crash, interrupt, STOP). The open line stands alone
  and the reader already reports `outcome=unclosed`; nothing else is affected.
- **Nested ptp commands in one session** (`/ptp:full` invoking sub-flows inline) may leave two brackets
  open at once. Both are written; the inner one, having the later `t_start`, wins containment. No writer
  reads the ledger to decide whether to open a bracket, so the append-only, lock-free guarantees hold.
- **Bracket writes fail** — unwritable store, full disk, malformed config. The existing fire-and-forget
  ordering swallows them and the command reports exactly as with telemetry off.
- **Run counts rise.** `status` now reports one extra run per funnel command. This is a real count of a
  real run, not a duplicate; the pairing rule still reduces the two lines to one run.
- **Non-funnel commands stay unattributed.** Stated in the skill rather than hidden, and quantified by
  the record's coverage figure.
- **Rows outside the bracket's two lines stay unattributed.** The description inventory and the routing
  turn precede every ptp-authored line; the final reporting turn follows the last one; and a trace group
  straddling either line resolves to no run at all. No bracket can enclose any of the three. Stated in the goal, in `design.md` §2.5, and in the skill; measured by `corpus`'s
  separate `descriptionWords` figure rather than claimed as covered.
- **The baseline window holds no attributed rows** (the current local store is exactly this case).
  `capture` succeeds with `telemetry.status = "pending"` and the word corpus as the operative proxy —
  the degradation the analysis's acceptance criteria explicitly permit.
- **`spans.csv` is stale relative to the raw store.** The record names the `export` run that preceded
  capture; the tool records the source files and their SHA-256 so the input set is auditable.
- **A counted artifact is later edited.** `verify` re-counts from the recorded paths and reports drift;
  the frozen record is never rewritten.
- **A representative archived change is missing locally.** `corpus` records it as `missing` rather than
  silently shrinking the corpus, and `capture` refuses when more than one of the six is missing.

## Impact

- `openspec/specs/telemetry/spec.md` — one MODIFIED requirement (the run ledger: the reserved
  `main`/`claude` pairing is now emitted, and the `agent_label` form for a bracket is fixed) and one
  ADDED requirement (the bracket itself).
- New capability `token-baseline` — the record, the counting rule, the aggregation, the exclusion of
  input tokens, immutability, and pending degradation.
- New files: `scripts/ptp-token-baseline.js`, `baselines/<name>.json`. Modified:
  `skills/ptp-telemetry/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`.
- Backwards compatibility: additive. No ledger field, span column, or CSV schema changes; readers that
  ignore `agent_role` are unaffected; existing stores stay readable.
- Telemetry: one extra ledger run per funnel command when `telemetry.mode=on`; nothing when it is off.

## Success criteria

- `npx -y openspec validate 0057_01_telemetry-attribution-and-baseline --strict` passes.
- `node scripts/ptp-token-baseline.js --selftest` exits 0.
- `corpus` output covers every `commands/*.md` and `skills/*/SKILL.md` in the repository, with
  description and body counted separately, and covers the six named representative changes.
- `capture` writes a record containing the window, the git ref, `countingRule: 1`, `frozen: true`, the
  per-command/phase/change token groups, the attribution-coverage figure, and the input-token block
  marked `excluded: true`.
- A second `capture` under the same name exits non-zero and writes nothing.
- `verify` on the captured record reports every recorded count as matching.
- `skills/ptp-telemetry/SKILL.md` defines the bracket once; `skills/ptp-run-at-model/SKILL.md` refers to
  it without restating the field list.
- No file under `commands/`, `agents/`, or any review/rubric skill is modified by this change.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0057_01_telemetry-attribution-and-baseline\brainstorm.md`
- Analysis: `E:\git\AlmogMaayan\ptp\openspec\analysis\ptp-token-reduction.md`
- Existing substrate: `E:\git\AlmogMaayan\ptp\openspec\specs\telemetry\spec.md`

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice has no dependencies.
