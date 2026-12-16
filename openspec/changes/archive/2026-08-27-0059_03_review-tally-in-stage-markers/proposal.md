# Persist the review-cycle tally in the existing stage marker

## Why

A review-cycle tally that lives only in a terminal report dies with the session that produced it, so
nothing downstream can report how a change's reviews actually went. The per-kind review-convergence
marker `openspec/changes/<id>/stages/<kind>.json` is already the durable per-change record of how a
review resolved, already survives `openspec archive`, and is already ignored by
`openspec validate --strict` — so it is where the tally belongs.

## What Changes

- **New optional marker field `reviewTally`**, an object keyed by reviewer (`ptp` | `codex`), each
  value carrying `cycles`, `found`, `accepted`, `rejected`, `belowThreshold`, `droppedManual`,
  `fixed`, `capped` — 0059_01's counter set persisted verbatim, every one a non-negative integer
  (`capped` is a count of findings still open at the cap, not a boolean).
  It applies to **all four** review kinds (`brainstorm`, `plan`, `prd`, `code`) — unlike `gateState`
  and `fingerprint`, it is not code-only.
- **Purely additive, migration-free.** Absent means **unknown** to every reader. No marker version
  bump, no rewrite of any existing marker, no new file, no telemetry write. Pre-existing markers stay
  valid, and `openspec validate --strict` and `openspec archive` behave exactly as they do today,
  still carrying `stages/`.
- **Every existing marker writer writes it**, inside the unchanged single atomic
  write-temp-then-rename write: `skills/ptp-review-loop/SKILL.md` (the standalone `-loop` run, at both
  terminal states), the four `-full` orchestrators' single combined writes
  (`commands/review-full.md`, `commands/review-plan-full.md`,
  `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md`),
  `agents/ptp-review.md`, and `commands/review-fix.md`. Under `deferMarker = true` the loop returns
  its tally to the orchestrator instead of writing it; the combined write carries one key per phase
  that ran.
- **Non-deciding and omit-on-failure.** `reviewTally` is never an input to the six-condition
  code-review skip predicate, never part of the code fingerprint, and gates nothing. A tally that
  cannot be produced is omitted entirely — never partial, never fabricated — exactly as `fingerprint`
  already is.
- **Spec delta** on the `stage-records` capability: the per-kind field set of the review kinds gains
  `reviewTally`, and a new requirement states the field's shape, its per-writer obligation, its
  absent-means-unknown read contract, and its migration-free guarantee.

## Context

Part of splitting "display a review-cycle summary table after every relevant ptp process" into slices
0059_01_review-cycle-tally-capture, 0059_02_review-tally-table-format,
0059_03_review-tally-in-stage-markers, 0059_04_full-review-orchestrator-tally,
0059_05_single-change-process-tally-reports, 0059_06_multi-change-orchestrator-tally-rollup. This
slice depends on 0059_01_review-cycle-tally-capture.

Out of scope: any reader that renders the field, `/ptp:status` columns, telemetry writes.
