# Capture a per-run review-cycle tally in ptp-review-loop

## Why

Nothing in ptp can currently answer "how many review cycles did this run take, and what happened in
them" — `ptp-review-loop` counts iterations and rows in `per_iteration_summary`, but the counts are
scattered across per-iteration columns, keyed to no reviewer, and never returned as a unit. Every
downstream summary the epic wants to render needs one named, reviewer-keyed quantity to read.

## What Changes

- **`skills/ptp-review-loop/SKILL.md`** gains a `## Review cycle tally` section defining the
  canonical vocabulary: a **cycle** is one loop iteration attributed to the phase's `reviewer`
  (`ptp` / `codex`), and the five dispositions map onto counters the loop already produces — `found`
  (findings the step (b) pass raised), `accepted` (step (e) `CONFIRMED`, in scope), `rejected`
  (step (e) `REJECTED` plus step (d) carry-over), `fixed` (findings whose step (g2) edit was applied
  and which no later pass raised again, tracked by stable key and finalized at the terminal state),
  `capped` (in-scope confirmed findings still open at `ITERATION CAP REACHED`). Two reconciling counters sit beside them: `belowThreshold` (the (c2)
  bucket, reported separately so a below-threshold finding is never miscounted as a rejection) and
  `droppedManual` (the (c1) drop).
- **The in-conversation state table** gains `reviewTally`, an object keyed by reviewer, initialized
  empty; its six per-iteration counters are accumulated once per iteration at the point that
  iteration ends — step (h), or the step (f) exit for the converging iteration, which never reaches
  (h) — while `fixed` and `capped` are computed once at the terminal state. The loop also holds the
  retained fixed-candidate keys beside `rejected_findings`. It is in-conversation state like `iteration` and `per_iteration_summary`,
  so the never-persist rule covers it unchanged.
- **Both terminal states** return `reviewTally` in the terminal outcome alongside `terminalState` /
  `reviewer` / `iterations` / `minSeverity`, in the standalone (`deferMarker = false`) and
  `deferMarker = true` modes alike, for all four kinds (`code`, `artifact`, `brainstorm`, `prd`).
- **Spec delta** under a new `review-cycle-tally` capability: the vocabulary, the accumulator, the
  return contract, and the record that this in-memory tally — not `ptp-telemetry`, which is off by
  default — is the primary source of truth.
- **Out of scope, deliberately:** no rendering, no persistence, no orchestrator or command output,
  no telemetry dependency, and no change to convergence, severity, cap, or terminal-state semantics.
  The marker JSON schema is untouched.

## Context

Part of splitting "display a review-cycle summary table after every relevant ptp process" into slices
0059_01_review-cycle-tally-capture, 0059_02_review-tally-table-format,
0059_03_review-tally-in-stage-markers, 0059_04_full-review-orchestrator-tally,
0059_05_single-change-process-tally-reports, 0059_06_multi-change-orchestrator-tally-rollup. This
slice has no dependencies — it is the foundation the rest build on.
