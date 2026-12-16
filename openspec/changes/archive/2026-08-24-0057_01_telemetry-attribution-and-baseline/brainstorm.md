# Brainstorm — 0057_01_telemetry-attribution-and-baseline

Autonomous brainstorm (invoked from `/ptp:plan`; no user questions were asked — every ambiguity is
resolved below as an explicit assumption).

## Problem

`openspec/analysis/ptp-token-reduction.md` requires a measured, pre-change baseline before any writer,
reader, rubric, or prompt is touched, and states the acceptance bar: at least 60% reduction in
common-path command/skill input tokens and total output tokens over the same representative window,
with exact rendered prompt/artifact word counts as the sanctioned proxy when input-token attribution
stays unreliable.

## Current state (explored)

- The `telemetry` capability **already** attributes spans by command, phase, and change: the run ledger
  (`openspec/specs/telemetry/spec.md`, *The run ledger is append-only…*) carries `command`, `phase`,
  `change_id`, `epic`, and the receiver copies those onto every span (*Spans are attributed to ledger
  runs…*), which the 26-column `spans.csv` schema carries. `scripts/ptp-otel-sink.js` implements it.
- The analysis's "unattributed" claim is about the **captured data**, not the capability: the local
  store holds only `openspec/telemetry/_unattributed/`, i.e. a window captured before the ledger
  writers existed.
- One real attribution hole remains and the spec names it: the ledger's role/CLI table reserves the
  `main`/`claude` pairing for "a future whole-command outer-session row" that **no write point emits**.
  Every model row produced in a ptp command's **outer session** — routing, skill/command descriptions
  presented before any skill body loads, the preamble, the relay — therefore falls outside every run
  window and lands in `_unattributed/`. That is precisely the surface the token-reduction program
  targets first.
- No reader produces token totals per command/phase/change. `report` breaks down **time** by phase,
  role, span kind, and tool class; `analyze` renders a work breakdown. Neither yields the figure the
  60% criterion is stated against.
- Nothing records a baseline, and nothing counts rendered prompt/artifact words.

## Decision

Three units, in this order:

1. **Outer-session command bracket** — one new ledger write point emitting the reserved `main`/`claude`
   pairing, opened in the slot `skills/ptp-run-at-model/SKILL.md` already defines for the telemetry
   preamble and the subagent ledger open, closed at the command's terminal report. This closes the one
   genuine attribution hole. The existing innermost-fully-enclosing containment rule already gives inner
   runs their finer attribution, so the bracket collects exactly the leftovers and no span is counted
   twice.
2. **`scripts/ptp-token-baseline.js`** — a read-only tool with `corpus` (exact word counts), `tokens`
   (attributed model-token aggregation per command/phase/change over a fixed window), `capture` (writes
   one frozen record), `verify`, and `--selftest`.
3. **One frozen baseline record**, captured once and never regenerated in place; later slices compare
   against it.

## Material alternatives

- **Aggregate tokens by extending `/ptp:telemetry analyze` or adding an eighth subcommand.** Rejected:
  the telemetry spec freezes the router as "a thin router over seven leaf commands", freezes section
  numbering, and partitions substrate/leaf. An eighth leaf forces MODIFIED deltas across the router,
  the numbering, and the reference sweep for a measurement tool only two slices in this epic use. A
  plain script invoked as `node scripts/ptp-token-baseline.js` costs nothing at the command surface.
- **Re-derive the span CSV inside the baseline tool instead of consuming `export`'s output.** Rejected:
  it would fork the source-to-column mapping table the telemetry spec insists both the receiver and
  `export` consume from one place. The tool runs after `export` and reads its output.
- **Skip the outer-session bracket and baseline only the subagent rows.** Rejected: the routing surface
  (skill/command descriptions, the umbrella router, the preamble) is where a large share of the
  measured prompt inventory is spent, and it lives entirely in the outer session. Baselining without it
  would measure the program against a window that excludes the thing it most changes.
- **Commit the baseline under `openspec/`.** Rejected: `/openspec/` is gitignored in this repository,
  so a record written there cannot survive as the program's fixed reference. The record is written to
  the committed `baselines/` directory instead.

## Assumptions (documented, not asked)

1. Input-token fields stay cache-affected and are excluded from the baseline metric; they are still
   recorded, flagged `excluded: true` with the reason, because a later slice may find them usable.
2. `/openspec/` is gitignored here, so the frozen record lives at `baselines/`; the change folder keeps
   no second copy.
3. "Rendered prompt" means the file as loaded, with the frontmatter `description` counted separately
   from the body — the analysis treats the description inventory as its own routing-surface figure.
4. The representative change set is six archived changes, one per named category, frozen by id in the
   record: trivial `0056_01`, standard `0052_01`, cross-cutting `0054_02`, migration `0046_04`,
   security `0050_01`, concurrency `0044_01`.
5. Commands that do not route main work through `ptp-run-at-model` get no bracket; that gap is stated
   and made visible by the record's attribution-coverage figure rather than hidden.
6. This repository has no test harness (no `package.json`, no test directory), so automated
   verification is the script's own `--selftest` mode plus assertions over its JSON output.
