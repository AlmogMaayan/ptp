## Decision

`/ptp:plan-multiple` gets an explicit **opus re-cut input**, supplied by an orchestrating command beside the request, the same way the pre-resolved parallel posture is supplied (`commands/plan-multiple.md:18-24`).

It is never parsed from the request text and never inferred from `effort.md`.

Under it, a planned change id selects re-cut mode (`commands/plan-multiple.md:56-60`), so the children are named per `skills/ptp-change-selector/SKILL.md:216-244` and no epic is allocated.

A typed run on a planned id with no size halt still takes fresh decomposition (`commands/plan-multiple.md:59`).

The input is honored only for an existing, non-container change folder whose epic has a container `brainstorm.md`, and only when `openspec/brainstorms/<id>-brainstorm.md` does not exist yet.  Otherwise beat 1 refuses before the branch guard and writes nothing.

Beat 2's prompt carries the literal marker line `opus re-cut: <id>`.

On a split, the parent's `brainstorm.md` moves to `openspec/brainstorms/<parent-id>-brainstorm.md`, which `openspec/specs/change-selector/spec.md:66-72` already demands, and `analysis.md` still moves to the first child.

A `PLAN-MULTIPLE-FALLBACK` under the input runs no `/ptp:plan` and leaves the folder untouched.  The report names the id as "no split, plan kept".

The implementation-already-started STOP (`commands/plan-multiple.md:98`) is unchanged.

The slice ships inert, because no caller passes the input yet.

## Alternatives

- Parse an `opus-recut:` token from the text — rejected: a typed run could then switch modes, which the epic decision forbids.
- Select re-cut mode from `effort.md` — rejected: a typed `/ptp:plan-multiple <id>` on a planned change would silently stop allocating a new epic.
- Keep moving `brainstorm.md` into the first child — rejected: that file sits at the child's own `brainstorm.md` path, so the child's `/ptp:plan` would read the whole parent's decision as its own (`commands/plan.md:32`).
- Leave the container-brainstorm and path checks to the caller only — rejected: without a container `brainstorm.md`, a child's planner copies a general `openspec/brainstorms/*-brainstorm.md` as its decision (`commands/plan.md:35`).  A beat-1 refusal keeps the input safe on its own and costs one clause.

## Assumptions

- `skills/ptp-change-selector/SKILL.md:226-231` and `commands/plan-multiple.md:174` still send a `NEEDS SPLIT` parent's `brainstorm.md` to the first child, while the change-selector spec already demands the brainstorms path.  This slice leaves that drift alone and keeps the spec's rule 1 text as written.
- The refusal is a decline for a caller, because it changes nothing (epic `brainstorm.md`, "True no-op").
- `openspec/brainstorms/` may not exist yet, so step 4 creates it, as `commands/brainstorm-only.md:59` does.
- `commands/plan-multiple.md` is budget-exempt (`scripts/check-prompt-budgets.js:99`), and the additions stay minimal anyway.
