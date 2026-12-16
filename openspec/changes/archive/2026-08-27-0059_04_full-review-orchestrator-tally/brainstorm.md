# Brainstorm — 0059_04_full-review-orchestrator-tally

## Decision

Give the four dual-reviewer orchestrators one **aggregate review tally** per change: merge the two
phases' `reviewTally` returns (`0059_01`/`0059_02`), render it with the shared formatter
`0059_02_review-tally-table-format` owns, print it at every terminal state, and carry the same
aggregate into the one combined marker write `0059_03` extends.

The **aggregation rule lives once**, in `skills/ptp-review-loop/SKILL.md`'s
`## Review-convergence marker` section — which already owns the `deferMarker` contract and the
combined-write last-phase rules (`SKILL.md:381-395`) and which all four orchestrators cite (`commands/review-full.md:94`, `commands/review-plan-full.md:94`,
`skills/ptp-review-brainstorm-full/SKILL.md:166`, `skills/ptp-review-prd-full/SKILL.md:186`). Each
orchestrator adds one paragraph citing that rule and the formatter, restating neither.

Two mappings are fixed there: a phase that ran contributes its tally **verbatim**, so the capping
phase alone carries a non-zero `capped`; a phase that did not run contributes no entry and renders as
the formatter's skip row — what a `codex.mode` skip produces, and what the never-started Phase 2
produces at the Phase-1 cap.

`agents/ptp-review.md` reaches the same end state by construction (`SKILL.md:400-403`), so it
aggregates the same way and writes the same marker field, but its return contract forbids prose
(`agents/ptp-review.md:88-95`) — it carries the aggregate as an additive structured field, not a
table.

## Alternatives

- **Restate the aggregation in each of the four orchestrators** — rejected: four copies of one rule
  is the duplication the single-owner rule forbids, and the four already delegate the structurally
  identical combined-marker rule by reference.
- **Put aggregation in the formatter capability (`0059_02`)** — rejected: that capability owns
  *rendering*; merging two phase returns and the capped/skip mapping are orchestration facts
  belonging beside the combined-write rule.
- **Print only at the green terminal states** — rejected: the cap states are exactly where a reader
  needs the cycle counts, and the marker is already written on every terminal path including the
  Phase-1-cap STOP (`commands/review-full.md:101`).
- **Render a table in `agents/ptp-review.md`'s return** — rejected: its final message is consumed as
  JSON with no prose.

## Assumptions

- The tally travels in the same `deferMarker = true` return as `terminalState` / `iterations` /
  `minSeverity`, so no orchestrator gains a new call — basis: `SKILL.md:386-388` plus this slice's
  dependencies.
- A missing or unparseable phase tally renders `unknown`, never `0` and never an abort — basis: the
  tolerant read at `openspec/specs/stage-records/spec.md:165`.
- The marker's `reviewTally` is additive and no reader keys on it, so no schema version bump —
  basis: `0059_03`'s additive contract and `SKILL.md:338-343`'s `minSeverity` precedent.
