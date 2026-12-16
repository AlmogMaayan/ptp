# Proposal — rewrite /ptp:status into a per-step lifecycle status table

> Slice 1 of 2 in epic `0014`. Sibling: `0014_02_review-completion-markers` — adds the durable
> review-convergence markers that this slice's two review columns will read once they exist; this
> slice tolerates their absence so it ships first and alone.

## Why

`/ptp:status` reports tasks-done/remaining and a next-step recommendation, but it does not show where a change sits in the ptp lifecycle (analysis → brainstorm → review → plan → review → apply). The user wants each lifecycle step tabulated per change, derived from artifacts already on disk, ending with the next-step recommendation.

## What Changes

- Rewrite `commands/status.md` so that, per resolved change, it derives and renders a per-step lifecycle status table covering: analysis, brainstorm, brainstorm review, plan, plan review, apply, apply completed.
- Derive each step's status from change-folder artifact presence/content plus the `npx -y openspec validate <id> --strict` result — no new persisted state.
- Render the two review steps (brainstorm review, plan review) as an inferred / not-tracked value, tolerating the absence of any marker (sibling slice `0014_02` adds the durable marker these columns will read).
- End each table with a next-step recommendation row, preserving and consuming the existing recommendation logic in `status.md`.
- For a multi-change selector, render one table per change in story order.
- Keep the command strictly read-only — no file edits, no `openspec apply` / `openspec archive`.

## Context

`/ptp:status` is a single read-only prompt-command at `commands/status.md` with no backing skill: today it runs `npx -y openspec list`, `... list --specs`, optionally `openspec show/validate` plus a `tasks.md` read, then recommends the next ptp command (steps 1–4 and the "Hard rules" read-only clause in `commands/status.md`). A change folder accumulates a fixed artifact set across its lifecycle — `analysis.md` → `brainstorm.md` → `proposal.md` + `design.md` + `specs/` + `tasks.md` + `effort.md` + `TLDR.md` — so the lifecycle position is recoverable from what is on disk.

Change-selector resolution is already shared via the `ptp-change-selector` skill (single id, `epic:XXXX`, `story:NN`, `epic:XXXX story:NN`, `epic:all`, empty = all active), and `commands/status.md` already defers to it and already loops per change for multi-change selectors. This change keeps that resolution and per-change loop and replaces the flat per-change report with a derived per-step table.

The one constraint the artifacts cannot satisfy today: brainstorm review (`/ptp:review-brainstorm-full`) and plan review (`/ptp:review-plan-full`) are inline-fix loops that edit artifacts in place and leave no marker file, so there is no durable "reviewed" state in the change folder. This slice therefore renders those two steps as inferred / not-tracked and tolerates marker absence; `0014_02_review-completion-markers` adds the durable marker and upgrades these columns to authoritative.

## Goals

- Per resolved change, render a status table with one row per lifecycle step plus a final recommendation row.
- Derive each non-review step from a concrete artifact/validation signal (mapping below in Design).
- Render brainstorm review and plan review as inferred / not-tracked, never erroring on a missing marker.
- Preserve `ptp-change-selector` resolution and the existing one-table-per-change loop in story order.
- Tolerate every artifact's absence: a fresh folder with only `brainstorm.md` renders a sensible table, not an error.
- Keep the command strictly read-only.
- `npx -y openspec validate 0014_01_status-step-table --strict` passes.

## Non-goals

- **Not** introducing a persisted per-change state file (`.ptp-state.json` or similar) — Option B, rejected below.
- **Not** making status re-run reviews to determine review state — Option C, rejected below.
- **Not** adding the durable review-convergence marker — that is sibling slice `0014_02`; this slice only leaves a tolerant column contract for it to fill.
- **Not** changing the recommendation *logic* itself — it is preserved and consumed, now fed by the richer per-step signal.
- **Not** making the command write-capable in any way (no edits, no `openspec apply`/`archive`, no branch guard).

## Alternatives considered

- **Option A — reformat `commands/status.md` to a per-step derived table (CHOSEN).** Rewrite the prompt so it inspects the change-folder artifacts plus the validate result, tabulates each lifecycle step, and ends with the recommendation; review steps show an inferred value and tolerate marker absence. Pros: smallest blast radius (one file), stays read-only, ships independently, literally satisfies the request, and leaves a clean column contract for `0014_02`. Cons: the two review columns are inferred until `0014_02` lands — an accepted, documented limitation of slice 1.
- **Option B — introduce a persisted per-change state file that status reads.** Add a `.ptp-state.json` updated by every step; status just renders it. Pros: authoritative for all steps including reviews. Cons: large blast radius (every write command must update state), a new format to maintain, violates YAGNI, and couples this visible-table request to a cross-cutting refactor. Rejected — over-engineered for the request.
- **Option C — make status itself re-run reviews to determine review status.** Cons: status must stay read-only and cheap; re-running review loops is expensive and side-effecting, directly violating the read-only invariant. Rejected outright.

## Design

The change edits only `commands/status.md` (cited throughout). For each resolved change the prompt builds one table:

- **Table shape.** Columns: Step, Status, Signal/Notes. Rows, in lifecycle order: analysis, brainstorm, brainstorm review, plan, plan review, apply, apply completed — then a final recommendation row carrying the next ptp command.
- **Step → signal derivation** (read-only inspection of `openspec/changes/<id>/`):
  - **analysis** → `analysis.md` exists. Optional step — absence renders as a neutral "not started / optional", never a problem.
  - **brainstorm** → `brainstorm.md` exists.
  - **brainstorm review** → no durable signal today → render `inferred / not tracked`; tolerate marker absence (`0014_02` upgrades).
  - **plan** → `proposal.md` + `design.md` + `tasks.md` present (plus `specs/` if the change has behavior deltas) AND `npx -y openspec validate <id> --strict` passes. A validate failure is a derived signal: plan renders as incomplete/invalid with the validate result noted.
  - **plan review** → no durable signal today → render `inferred / not tracked`; tolerate marker absence (`0014_02` upgrades).
  - **apply** → at least one `tasks.md` checkbox checked.
  - **apply completed** → all `tasks.md` checkboxes checked.
- **Recommendation row.** Reuse the existing recommendation ladder in `commands/status.md` (no change folder → brainstorm/plan-multiple; validation fails → plan; too big → plan-multiple; valid + no tasks → review-plan/apply; some tasks → apply; all tasks → review; reviewed clean → archive), now fed by the per-step signals.
- **Multi-change selector.** Keep the existing per-change loop: when the selector resolves to multiple changes, emit one table per change in story order.
- **Read-only guarantee.** Only `openspec list`, `list --specs`, `show`, `validate`, and reads of change-folder files. No edits, no `openspec apply`/`archive`. The "Hard rules" read-only clause is preserved and strengthened.

## Risks & edge cases

- **Empty / fresh folder.** A folder with only `brainstorm.md` must render a table (brainstorm = done; everything downstream = not started; reviews = inferred), not an error.
- **Missing artifacts mid-lifecycle.** Any absent artifact maps to a "not started" cell for its step; partial plan artifacts (e.g. `proposal.md` without `design.md`) render plan as incomplete.
- **Multi-change selector.** Per-change loop must keep story order and not abort the whole run if one change has thin artifacts.
- **Validate failure as a derived signal.** A non-zero `openspec validate --strict` makes plan render invalid (and steers the recommendation to `/ptp:plan`), rather than aborting the status report.
- **Review-marker absence.** The two review columns must never error on a missing marker; until `0014_02` they always show inferred / not-tracked. When the marker later exists, the column contract reads it.

## Impact

- **New spec capability `status`** — there is no existing `status` spec (confirmed via `openspec list --specs`); this change adds the `status` capability spec delta describing the per-step table, each step's derivation, the tolerant review columns, the recommendation, the read-only guarantee, and multi-change rendering.
- **Backwards-compatibility:** N/A — this is a prompt-command doc change in a pre-production developer-tooling plugin. The output format changes intentionally; no persisted state or migration.
- **Affected files:** `commands/status.md` (rewrite). No code, no runtime, no tests.

## Success criteria

- `commands/status.md` renders, per resolved change, a per-step table with rows for analysis, brainstorm, brainstorm review, plan, plan review, apply, apply completed, plus a final recommendation row.
- Each non-review step maps to its documented signal; brainstorm review and plan review render as inferred / not-tracked and tolerate marker absence.
- The plan step consumes the `openspec validate --strict` result (a failure shows plan invalid and steers the recommendation).
- A change folder with only `brainstorm.md` renders a sensible table, not an error.
- Multi-change selectors render one table per change in story order via `ptp-change-selector`.
- The command remains strictly read-only (no edits, no `openspec apply`/`archive`).
- `npx -y openspec validate 0014_01_status-step-table --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0014_01_status-step-table\brainstorm.md`
