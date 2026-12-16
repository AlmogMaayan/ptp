# Brainstorm — 0059_03_review-tally-in-stage-markers

## Decision

Persist the review-cycle tally as one **purely additive, optional** `reviewTally` object on the
existing per-kind review-convergence marker `openspec/changes/<id>/stages/<kind>.json`, keyed by
reviewer (`ptp` | `codex`), written by **every existing marker writer** under the unchanged atomic
write-temp-then-rename protocol, and read as **unknown** when absent. No new file, no telemetry
write, no marker version bump, no migration. The marker already is the durable per-change record of
how a review resolved (`skills/ptp-review-loop/SKILL.md:268-403` — schema at :296-336, atomic
protocol at :364-379, `deferMarker` at :381-403), it already survives `openspec archive` and is
ignored by `openspec validate --strict` (`openspec/specs/stage-records/spec.md:20-23`), and it
already has a documented precedent for exactly this move: `minSeverity` was added as
"purely additive — absent means `low`" with "no migration, no rewrite, no marker version bump"
(`skills/ptp-review-loop/SKILL.md:338-343`). The tally is a property of the review run that produced
the marker, so it belongs on that record and nowhere else.

## Alternatives

- **A new sibling file `stages/<kind>.tally.json`** — rejected: it would double the write surface for
  one logical outcome, break the family's stated "at most one JSON file per stage kind" and
  "no file containing more than one stage's record" invariant
  (`openspec/specs/stage-records/spec.md:6-14`), and split a single atomic write into two that can
  disagree after a partial failure. `stages/` readers also enumerate known kinds, so an extra file
  is defined to be *ignored* (`:211-214`).
- **The telemetry ledger** (`ptp-telemetry`) — rejected: telemetry is opt-in, locally configured, and
  may not be running at all; a tally recorded only there is absent for most runs and is not carried
  by `openspec archive` with the change. It is also the wrong owner — the tally must be readable per
  change id, which is the marker's key, not telemetry's.
- **A new marker schema version / required field** — rejected: it forces a migration or a rewrite of
  every existing marker for zero behavioral gain, and contradicts the tolerant-read rule that an
  unusable or missing **optional** field never causes `unknown` and never errors
  (`openspec/specs/stage-records/spec.md:165-209`).

## Assumptions

- The `reviewTally` shape is the one sibling slice `0059_01_review-cycle-tally-capture` defines on
  `ptp-review-loop`'s terminal outcome — an object keyed by reviewer, each value carrying `cycles`,
  `found`, `accepted`, `rejected`, `belowThreshold`, `fixed`, `capped`, available in both standalone
  and `deferMarker = true` modes for all four kinds. Basis: the slice brief; that slice is planned
  concurrently, so its artifacts are not yet on disk.
- The marker writers to touch are exactly the seven that write a review marker today:
  `skills/ptp-review-loop/SKILL.md` (standalone, both terminal states, :661 and :693),
  `commands/review-full.md:92-107`, `commands/review-plan-full.md:92-101`,
  `skills/ptp-review-brainstorm-full/SKILL.md:164-195`,
  `skills/ptp-review-prd-full/SKILL.md:184-219`, `agents/ptp-review.md:71-85`, and
  `commands/review-fix.md:94-102`. Basis: grep for `stages/` + `marker` across the repo.
- `/ptp:review-fix` runs no loop, so it synthesizes a one-reviewer, one-cycle tally from its single
  confirm→fix→verify pass rather than receiving one — mirroring how it already synthesizes
  `iterations: 1` and `minSeverity: "low"` (`commands/review-fix.md:98-99`). It still writes **no**
  marker for a frozen `code` review (`:95`), so it writes no tally there either.
- `reviewTally` applies to all four review kinds. Basis: only `gateState` and `fingerprint` are
  documented as `code`-only (`skills/ptp-review-loop/SKILL.md:322-324`), and the tally is meaningful
  for every kind.
