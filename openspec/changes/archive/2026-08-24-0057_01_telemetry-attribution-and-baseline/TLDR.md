# TLDR — 0057_01_telemetry-attribution-and-baseline

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Close the one telemetry attribution hole by bracketing a ptp command's outer
session with a ledger run, add a dependency-free tool that totals attributed output tokens per
command/phase/change and counts prompt and artifact words under one pinned rule, and freeze a single
baseline record the rest of the token-reduction epic is measured against.

## What changes

- New **outer-session command bracket**: one ledger run per ptp command that routes main work through
  `ptp-run-at-model`, emitting the `main`/`claude` role/CLI pairing the spec had reserved, with
  `agent_label` `command-<name>:<change_id>` so it never fuses with the subagent row in the report's
  review-loop grouping.
- New `scripts/ptp-token-baseline.js` with `corpus`, `tokens`, `capture`, `verify`, and `--selftest` —
  read-only apart from the one record it writes.
- One frozen baseline record under `baselines/`, carrying the token aggregation, the word corpus, the
  attribution-coverage figure, and input tokens marked `excluded`.
- Spec: one MODIFIED and one ADDED requirement on `telemetry`; a new `token-baseline` capability.
- No writer, reader, rubric, prompt, or command surface that later slices target is touched.

## Surface area

**Files**
- `scripts/ptp-token-baseline.js` — added — the baseline tool and its self-test.
- `baselines/ptp-token-reduction-2026-08.json` — added — the frozen baseline record.
- `skills/ptp-telemetry/SKILL.md` — modified — new §6.5 defining the bracket, §3.3's reserved
  role/CLI row repointed at it, §0.5 anchor registry row added.
- `skills/ptp-run-at-model/SKILL.md` — modified — bracket open in the step-4 telemetry slot, bracket
  close after the existing ledger close at the relay.
- `openspec/changes/0057_01_.../specs/{telemetry,token-baseline}/spec.md` — added — spec deltas.

**Classes / components**
- None (the tool is a flat, dependency-free CommonJS script; the bracket is prose, not code).

**Methods / functions**
- `scripts/ptp-token-baseline.js` — added — argument parsing, counting rule v1 (BOM/CRLF
  normalization, frontmatter description vs. body split, SHA-256), CSV reading and windowed token
  aggregation, record composition with the refusal and pending paths, `verify`, and `--selftest`.

**Models / data**
- Baseline record `baselines/<name>.json` — added — `schema`, `frozen`, `capturedAt`, `gitRef`,
  `countingRule`, `window`, `telemetry` (grouped output tokens, excluded input tokens, coverage,
  sources), `corpus` (prompts, six representative changes, totals), `proxyMetric`.
- Ledger run record — unchanged shape; one new write point populates the previously reserved
  `main`/`claude` pairing.
