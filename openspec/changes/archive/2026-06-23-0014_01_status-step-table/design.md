# Design — /ptp:status per-step lifecycle table

This is a prompt-engineering change to a single read-only markdown command (`commands/status.md`) plus the new `status` capability spec delta. No source code, no runtime, no tests. The substance is the exact derivation order, the table layout, and the read-only invariant the prompt must encode.

## Component map

```
commands/status.md            (single read-only prompt-command — the only file edited)
        │  resolves $ARGUMENTS via
        ▼
ptp-change-selector skill     (existing — single id / epic:XXXX / story:NN / epic:XXXX story:NN / epic:all / empty=all)
        │  yields N changes in story order
        ▼
per change: read openspec/changes/<id>/ artifacts + run `openspec validate <id> --strict`
        │
        ▼
   render ONE per-step lifecycle table + a recommendation row   (repeat per change)
```

There is no backing skill today and this change adds none — the derivation lives inline in `commands/status.md`, matching the current command's self-contained shape.

## Derivation order (per change)

For each resolved change id, in this order:

1. **Resolve the change folder** `openspec/changes/<id>/`. If it does not exist, the change is "no folder yet" — recommend brainstorm/plan-multiple (existing ladder). Otherwise continue.
2. **Inspect artifacts** (read-only file-presence + content checks):
   - `analysis.md` present? → **analysis** step.
   - `brainstorm.md` present? → **brainstorm** step.
   - `proposal.md`, `design.md`, `tasks.md` present? `specs/` present (only required when the change has behavior deltas)? → inputs to the **plan** step.
   - `tasks.md` checkbox tally: count `- [x]` (done) and `- [ ]` (open) → inputs to **apply** / **apply completed**.
3. **Run `npx -y openspec validate <id> --strict`** → pass/fail → the second half of the **plan** signal.
4. **Derive each step's status cell** (table below).
5. **Compute the recommendation** from the per-step signals via the existing ladder.
6. **Render** the table for this change, then move to the next change.

## Step → signal table (what the prompt encodes)

| Step | Signal | Done when | Absence renders as |
|------|--------|-----------|--------------------|
| analysis | `analysis.md` exists | file present | "not started (optional)" — neutral, never a problem |
| brainstorm | `brainstorm.md` exists | file present | "not started" |
| brainstorm review | no durable signal today | n/a | `inferred / not tracked` (tolerate marker absence; `0014_02` upgrades) |
| plan | `proposal.md`+`design.md`+`tasks.md` (+`specs/` if behavior deltas) present AND `openspec validate --strict` passes | all present and validate passes | "not started" (none present) or "incomplete/invalid" (partial, or validate fails) |
| plan review | no durable signal today | n/a | `inferred / not tracked` (tolerate marker absence; `0014_02` upgrades) |
| apply | ≥1 `tasks.md` checkbox checked | any `- [x]` | "not started" |
| apply completed | all `tasks.md` checkboxes checked | zero `- [ ]` remaining and ≥1 box total | "in progress" / "not started" |

## How validate becomes the plan signal

`plan` is the only step that consumes a command result rather than pure file presence. The prompt runs `npx -y openspec validate <id> --strict` once per change and folds the outcome into the plan cell:

- All plan artifacts present AND validate passes → **plan = done**.
- Plan artifacts present but validate fails → **plan = invalid** (cell notes the validate failure); the recommendation steers to `/ptp:plan`.
- Plan artifacts partial/absent → **plan = incomplete / not started**; validate is informational.

A validate failure never aborts the status report — it is a derived signal for one cell and a recommendation input.

## Table layout

Per change, a markdown table:

- A heading identifying the change id (and, under a multi-change selector, its place in story order).
- Columns: **Step | Status | Signal / Notes**.
- Seven step rows in lifecycle order: analysis, brainstorm, brainstorm review, plan, plan review, apply, apply completed.
- A final **recommendation** row (or a recommendation line immediately under the table) carrying the next ptp command from the existing ladder.

The exact glyphs/wording for status cells are left to the prompt (e.g. done / in progress / not started / inferred-not-tracked / invalid), but the cell meanings are fixed by the table above.

## Multi-change selectors → multiple tables

`ptp-change-selector` may resolve `$ARGUMENTS` to many changes (`epic:XXXX`, `epic:all`, empty = all active). The prompt keeps the existing per-change loop: it runs the full derivation per change and emits one table per change **in story order**. One change with thin or missing artifacts renders its own tolerant table and does not abort the rest of the run.

## How marker-absence is rendered

Brainstorm review and plan review have no durable on-disk signal in this slice. The prompt:

- Always renders both review rows with an inferred / not-tracked status and a note pointing at the absent durable marker.
- Never treats a missing marker as an error or a missing artifact.
- Is written so that when `0014_02_review-completion-markers` adds the durable marker, those two rows read it and upgrade from inferred to authoritative — the column contract (the two rows exist, in lifecycle order, between plan-adjacent steps) is established now.

## Read-only invariant

The command performs only: `npx -y openspec list`, `... list --specs`, `npx -y openspec show <id>` (or a direct folder read if unsupported), `npx -y openspec validate <id> --strict`, and reads of files under `openspec/changes/<id>/`. It performs no file edits, no `openspec apply`, no `openspec archive`, and runs no branch guard (read-only commands do not). The existing "Hard rules" read-only clause is preserved and the new behavior adds nothing that writes.

## Testing / verification

No automated tests (prompt-only plugin). Verification is:
1. `npx -y openspec validate 0014_01_status-step-table --strict` passes.
2. Cross-read `commands/status.md`: confirm the seven step rows in lifecycle order, the derivation per step, the two tolerant review rows, the validate-fed plan signal, the recommendation row, the per-change loop, and the preserved read-only Hard rules.
3. Confirm no write/apply/archive verb was introduced.
