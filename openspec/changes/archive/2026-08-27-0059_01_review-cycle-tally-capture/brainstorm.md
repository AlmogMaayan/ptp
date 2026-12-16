# Brainstorm — 0059_01_review-cycle-tally-capture

<!-- budget-exception: five inspected-and-cited alternatives plus the assumption record this slice must carry -->

## Decision

Define a canonical **review-cycle** vocabulary and have `skills/ptp-review-loop/SKILL.md` accumulate
one in-memory `reviewTally` per run, keyed by the phase's `reviewer` (`ptp` / `codex`), returned in
the loop's terminal outcome. A *cycle* is one `ptp-review-loop` iteration — the step (a)–(i) pass
whose count is already the `iteration` variable (`SKILL.md:262`) and already lands one row in
`per_iteration_summary` (`SKILL.md:266`, `SKILL.md:569`). The five dispositions are derived from
counters that step (h) already records rather than from any new measurement:

- **found** — every finding the review pass of step (b) raised, before the step (c) filters.
- **accepted** — findings step (e) marked `CONFIRMED`, in scope after (c1)/(c2).
- **rejected** — step (e)'s `REJECTED` plus step (d)'s `REJECTED (carry-over)`; the (c2)
  `below_threshold` bucket is carried **beside** it as its own `belowThreshold` counter, never folded
  in, because such a finding was never confirmed and `SKILL.md:714` forbids presenting it as judged.
- **fixed** — confirmed findings whose step (g2) edit was applied and survived step (h) verification.
- **capped** — in-scope confirmed findings still open when the run ends at `ITERATION CAP REACHED`;
  `0` at `DONE` by construction, since step (f) exits only on zero confirmed in-scope findings.

`reviewTally` joins `terminalState` / `reviewers` / `iterations` / `minSeverity` in the terminal
outcome for both marker modes: the standalone `deferMarker = false` return and the
`deferMarker = true` return a `-full` orchestrator consumes (`SKILL.md:381-395`, `671`, `704`), for
all four kinds (`code`, `artifact`, `brainstorm`, `prd`).

## Alternatives

- **Source the tally from `ptp-telemetry`** — rejected: telemetry is off by default
  (`openspec/specs/telemetry/spec.md:35`), so a summary built on it would be empty on a default
  install. The in-memory tally is the primary source of truth; telemetry stays an unrelated ledger.
- **Persist the tally to `stages/<kind>.json` in this slice** — rejected: that is slice `0059_03`'s
  scope, and it would couple the definition to the marker's atomic-write path before any consumer
  exists.
- **Fold below-threshold findings into `rejected`** — rejected: it would miscount an unexamined
  finding as a judged non-defect, contradicting the never-silently-drop rule at `SKILL.md:714` and
  the mandatory `(unconfirmed)` marker at `SKILL.md:650`.
- **Key the tally by phase index instead of by reviewer** — rejected: `reviewers` is already the
  reviewer-keyed field the marker and the `-full` orchestrators join on (`SKILL.md:332`).
- **Replace `per_iteration_summary` with the tally** — rejected: the per-iteration rows carry
  fix-target, dispatch, honored and verification detail the tally deliberately does not, and both
  terminal reports render them (`SKILL.md:635`, `688`). The tally sits **alongside** it.

## Assumptions

- The tally is **in-conversation state**, like `iteration` and `per_iteration_summary`, so
  `SKILL.md:717`'s never-persist rule covers it unchanged and this slice adds no on-disk side effect.
- A run produces exactly one `reviewTally` entry, because a single invocation runs exactly one
  reviewer (`SKILL.md:332`); the map shape exists only so a `-full` run can merge two phase returns.
- The (c1) manual-check drop is recorded as its own `droppedManual` counter so that
  `found = droppedManual + belowThreshold + rejected + accepted` reconciles rather than silently
  losing findings.
- Adding a return field is additive: no existing reader keys on it, and the marker schema
  (`SKILL.md:296-320`) is untouched, so no version bump and no migration.
- `capped` is terminal-only, computed once at `ITERATION CAP REACHED` from the last completed review
  pass's open findings — the same snapshot `SKILL.md:682` already reports.
