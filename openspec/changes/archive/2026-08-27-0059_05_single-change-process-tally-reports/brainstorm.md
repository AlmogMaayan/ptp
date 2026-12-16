# 0059_05 — single-change process tally reports

## Decision

Make each single-change end-user process that **wraps** a `-full` review orchestrator relay that
orchestrator's per-change review tally into its own terminal report, rendered in the shared table
format defined by slice `0059_02_review-tally-table-format`, printed at **every** terminal state
(green, gate-STOP, and cap) and rendered `unknown` when the wrapped step returned no tally. Two such
wrappers exist: `/ptp:brainstorm-full` + `ptp-brainstorm-full` (`commands/brainstorm-full.md:14`,
`skills/ptp-brainstorm-full/SKILL.md:123`) and `/ptp:prd-full` + `ptp-prd-full`
(`commands/prd-full.md:14`, `skills/ptp-prd-full/SKILL.md:112`). Inspection settled a scope fact the
slice brief assumed otherwise: `commands/plan.md` and `commands/apply.md` invoke **no** review
orchestrator (`commands/plan.md:36-130` runs brainstorming → writing-plans → validate → effort →
lint → STOP; `commands/apply.md:20-64` runs `ptp-run-at-model` over the apply protocol and reports
completed/refused/needs-human-action), so they have no tally to relay — the single-change surfaces
that do drive `ptp-review-plan-full` / `ptp-review-full` are `commands/review-plan-full.md` and
`commands/review-full.md`, which are themselves the orchestrators owned by `0059_04`. `/ptp:plan`
and `/ptp:apply` are therefore touched with an explicit **negative** rule — a process that runs no
review prints no tally, and never an `unknown` placeholder — so the epic's "every relevant process"
goal is not later misread into noise rows on reports that reviewed nothing.

## Alternatives

- **Have `/ptp:plan` and `/ptp:apply` print an `unknown` tally row set** — rejected: `unknown` is
  defined by this epic as "the wrapped review step returned no tally", not "no review ran". These
  commands wrap no review at all, so an `unknown` table is fabricated structure on every plan and
  apply report and trains readers to ignore the table.
- **Also edit `commands/review-plan-full.md` / `commands/review-full.md` to print the table** —
  rejected: those two files *are* two of the four `-full` orchestrators `0059_04` owns; editing them
  here would duplicate and contradict a concurrently-planned sibling.
- **Have the wrappers recompute the tally from `stages/*.json`** — rejected: the wrapped
  orchestrator already returns the aggregate in its terminal result (`0059_04`); recomputing adds a
  second, drift-prone source and would read markers the brainstorm/PRD flows do not always write.
- **Leave `/ptp:plan` and `/ptp:apply` untouched** — rejected: silence is what produced the brief's
  own mis-mapping; recording the negative rule in-spec is the cheap fix.

## Assumptions

- `0059_02` publishes a **named** shared table-format capability whose rules (one row per reviewer,
  totals row, skip-row and `unknown` rendering) are referenced, never restated. Because that name is
  not yet on disk, this slice references it as "the shared review-tally table format
  (`0059_02_review-tally-table-format`)" and an implementing agent resolves it to the landed
  capability name — evidence: sibling slices are planned concurrently and their artifacts do not
  exist yet.
- `0059_04` makes each `-full` orchestrator's terminal **result** carry the aggregated per-change
  tally (not merely print it), so a wrapper can relay a value rather than scrape prose — evidence:
  the slice brief's authoritative data-shape note; the existing relay contracts in
  `skills/ptp-brainstorm-full/SKILL.md:118` and `skills/ptp-prd-full/SKILL.md:107` already relay a
  structured terminal state the same way.
- The brainstorm/PRD flows' Phase A failures (brainstorm-gate / prd-gate STOP) leave **no** wrapped
  review result, so those terminal states render `unknown` — evidence: `ptp-brainstorm-full`'s gate
  never invokes Phase B (`skills/ptp-brainstorm-full/SKILL.md:94`), same for `ptp-prd-full:82`.
- Spec homes follow existing ownership: `review-brainstorm` owns the `brainstorm-full` command and
  `ptp-brainstorm-full` skill requirements (`openspec/specs/review-brainstorm/spec.md:253,305`),
  `review-prd` owns the `prd-full` pair (`openspec/specs/review-prd/spec.md:246,288`), and
  `review-loop` owns cross-orchestrator report rules
  (`openspec/specs/review-loop/spec.md:329,353`), so the negative rule lands there.
