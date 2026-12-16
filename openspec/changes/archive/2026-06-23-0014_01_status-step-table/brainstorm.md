# Brainstorm — 0014_01_status-step-table

> Slice 1 of 2 in epic 0014. Sibling: `0014_02_review-completion-markers`.
> Autonomous brainstorm (no clarifying questions; assumptions documented below).

## Request

Make `/ptp:status` return not only the tasks completion status, but each of the
story (change) lifecycle steps — analysis, brainstorm, brainstorm review, plan,
plan review completed, apply, apply completed (tasks) — AND, at the end of the
table, a recommendation for the next step.

This slice delivers the **entire visible table + recommendation**, deriving each
step's status from artifacts already present in the change folder. The two review
steps are shown from whatever signal is available today (inferred / not-tracked);
sibling slice `0014_02` later upgrades them to authoritative via durable markers.

## Project context

- `/ptp:status` is a single read-only prompt-command: `commands/status.md`. No code,
  no backing skill. It runs `npx -y openspec list`, `... list --specs`, optionally
  `openspec show/validate` + reads `tasks.md`, then recommends the next ptp command.
- A change folder accumulates a fixed artifact set across the lifecycle:
  `analysis.md` → `brainstorm.md` → `proposal.md` + `design.md` + `specs/` +
  `tasks.md` + `effort.md` + `TLDR.md`.
- Change-selector resolution is shared via the `ptp-change-selector` skill (single
  id, `epic:XXXX`, `story:NN`, `epic:XXXX story:NN`, `epic:all`, empty = all active).
- **Critical constraint:** brainstorm-review (`/ptp:review-brainstorm-full`) and
  plan-review (`/ptp:review-plan-full`) are *inline-fix loops that edit artifacts in
  place and leave no marker file*. There is no durable "reviewed" state in the
  change folder today. The request asks status to show these two steps, but their
  state is not currently recorded — so this slice shows them as inferred/not-tracked
  and tolerates the absence of any marker.

## Assumptions (autonomous mode)

1. Per-step status is **derived from artifact presence/content**, not from a new
   persisted state machine. No new state-file format introduced in this slice.
2. Step → signal mapping:
   - analysis → `analysis.md` exists (optional step; absence ≠ problem).
   - brainstorm → `brainstorm.md` exists.
   - brainstorm review → no durable signal today → render `inferred / not tracked`
     (tolerate absence; `0014_02` upgrades this).
   - plan → `proposal.md` + `design.md` + `tasks.md` (+ `specs/` if behavior changes)
     present AND `openspec validate <id> --strict` passes.
   - plan review → no durable signal today → render `inferred / not tracked`
     (`0014_02` upgrades this).
   - apply → at least one `tasks.md` checkbox checked.
   - apply completed → all `tasks.md` checkboxes checked.
3. Output is a per-change table (one table per resolved change), ending with a
   recommendation row/line for the next ptp command. The existing recommendation
   logic in `status.md` is preserved and consumed, now fed by the richer per-step
   signal.
4. Command stays strictly **read-only** — no file edits, no `openspec apply/archive`.
5. Every artifact's absence is tolerated gracefully (a fresh folder with only
   `brainstorm.md` renders a sensible table, not an error).

## Options considered

### Option A — Reformat `commands/status.md` to a per-step derived table (recommended)
Rewrite the prompt so it inspects the change folder artifacts + validation result,
tabulates each lifecycle step with a status cell, and ends with the recommendation.
Review steps show an inferred value and tolerate marker absence.
- Pros: smallest blast radius (one file), stays read-only, ships independently,
  literally satisfies the request, leaves a clean column contract for `0014_02`.
- Cons: two review columns are inferred until `0014_02` lands.

### Option B — Introduce a persisted per-change state file that status reads
Add a `.ptp-state.json` updated by every step; status just renders it.
- Pros: authoritative for all steps including reviews.
- Cons: large blast radius (every command must write state), new format to maintain,
  violates YAGNI, couples this visible-table request to a cross-cutting refactor.
  Rejected — over-engineered for the request.

### Option C — Make status itself re-run reviews to determine review status
- Cons: status must stay read-only and cheap; re-running review loops is expensive
  and side-effecting. Rejected outright.

## Decision

**Option A.** Reformat `commands/status.md` into a per-step derived table plus a
next-step recommendation, deriving each step from existing artifacts and the
`openspec validate` result, with the two review steps rendered as inferred /
not-tracked and tolerant of marker absence. This is read-only, single-file,
independently shippable, and establishes the column contract that `0014_02` fills.

## Cross-reference

Sibling slice `0014_02_review-completion-markers` adds durable review-convergence
markers written by the review commands; this slice's two review columns will read
those markers once they exist, upgrading them from inferred to authoritative. This
slice tolerates their absence so it ships first and alone.
