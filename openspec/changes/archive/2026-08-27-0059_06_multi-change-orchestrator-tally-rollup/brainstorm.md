# Brainstorm — 0059_06_multi-change-orchestrator-tally-rollup

## Decision

Render **one `0059_02` tally table per slice, in ascending change id order, slotted into the report
structure each multi-slice orchestrator already emits** — `commands/plan-multiple.md` step 6,
`skills/ptp-full/SKILL.md` Phase A's plan-review report and its combined terminal report, and
`skills/ptp-full-apply/SKILL.md`'s three-bucket report — with no new report, no new bucket, and no
new file. Each surface takes the tally from the result it already joins: plan-multiple from its
member `/ptp:plan` returns (`commands/plan-multiple.md:269`), Phase A from each `review-plan-full`
member's terminal outcome (`skills/ptp-full/SKILL.md:46-49`), and the apply phase from the review
agent's returned JSON, threaded through `workflows/ptp-full-apply.js`'s `REVIEW_SCHEMA` and story
record beside the existing `fixCounts` (`workflows/ptp-full-apply.js:136-175, 327`). Because the
workflow sandbox can read no file (`workflows/ptp-full-apply.js:93-102`), the **launching skill**,
which holds `Bash`, falls back to the slice's persisted `stages/code.json` `reviewTally` (0059_03)
when the return carries none, and renders `unknown` when neither exists. A slice the run never
started keeps its existing `never-started` row with **no** table.

**Amended during plan review:** `commands/plan-multiple.md` is **dropped** from this decision.
`/ptp:plan-multiple` wraps no review orchestrator — its members are `/ptp:plan` runs, which review
nothing — and `0059_05_single-change-process-tally-reports` requires such a process to print no tally
table **and** no `unknown` placeholder. The surfaces below are therefore `skills/ptp-full/SKILL.md`
(Phase A) and `skills/ptp-full-apply/SKILL.md` only.

## Alternatives

- **One merged epic-level table** instead of per slice — rejected: the epic's value is per-slice
  attribution (which slice cost the review cycles), and a key-wise sum hides it; a merged total can
  still be read off the per-slice rows.
- **Always read `stages/<kind>.json` and ignore the agent return** — rejected: the marker is absent
  by contract for a `FIX_TARGET_ESCALATION` return (`agents/ptp-review.md:82-85`), and a marker left
  by an earlier run of the same change would be reported as this run's tally. The return is the
  in-run truth; the marker is the durable fallback for the process boundary that loses it.
- **Read the marker inside the workflow script** — rejected: not possible, per the sandbox note
  above; that is precisely why the launcher owns the fallback.
- **A persisted rollup artifact** — rejected: out of scope for this slice, and `stages/` already
  forbids a file holding more than one stage's record (`openspec/specs/stage-records/spec.md:6-14`).

## Assumptions

- `reviewTally` is an object keyed by reviewer (`ptp` | `codex`) carrying `cycles` / `found` /
  `accepted` / `rejected` / `fixed` / `capped` / `belowThreshold` / `droppedManual`, absent ⇒
  `unknown`. Basis: the slice brief, matching
  `openspec/changes/0059_01_review-cycle-tally-capture/design.md` §3 and
  `openspec/changes/0059_03_review-tally-in-stage-markers/brainstorm.md`.
- Table rendering (row per reviewer, totals, skip/unknown rules) is `0059_02`'s shared capability and
  is cited by name here, never restated. Basis: the slice brief.
- `commands/full-plan.md` and `commands/full-apply.md` are ordinary thin wrappers bound to
  `## Arguments` / `## Owner` / `## Report` by `prompt-compaction`
  (`scripts/check-prompt-budgets.js:477-490`), so their behavior changes land in the owning skills.
