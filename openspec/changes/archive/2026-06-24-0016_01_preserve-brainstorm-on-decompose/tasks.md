# Tasks — 0016_01_preserve-brainstorm-on-decompose

## 1. Rewrite plan-multiple step 4 (preserve-then-delete)
- [x] In `commands/plan-multiple.md`, edit the step-4 paragraph so that, when step 1 found an
      existing `openspec/changes/<id>/` with no implementation started, it FIRST checks for
      `openspec/changes/<id>/brainstorm.md`; if present, creates `openspec/brainstorm/` if absent and
      MOVES the file to `openspec/brainstorm/<id>-brainstorm.md`; THEN deletes the folder. Preserve
      the existing "if no folder existed, skip" and "never delete in-progress" wording.
- [x] Update the step-4 heading to reflect preserve-then-delete (e.g. "Preserve the brainstorm, then
      delete the monolithic plan if one exists").

## 2. Update the matching Hard-rules bullet
- [x] In `commands/plan-multiple.md`, reword the Hard-rules bullet that currently says not to delete
      the monolithic folder until its thinking is folded in, so it ALSO states the folder is deleted
      only after `brainstorm.md` (if any) has been moved to `openspec/brainstorm/<id>-brainstorm.md`,
      preserving brainstorm history. Do not weaken the "step 2 before step 4" or "never delete
      in-progress" guarantees.

## 3. Confirm full / full-plan need no edits
- [x] Re-confirm `commands/full.md` and `commands/full-plan.md` only delegate to plan-multiple and do
      not restate the deletion; make no edits. (Inspection already confirmed: full.md lines 12/28,
      full-plan.md lines 14/28.)

## 4. Add the plan-multiple capability spec delta
- [x] Create `openspec/changes/0016_01_preserve-brainstorm-on-decompose/specs/plan-multiple/spec.md`
      with an `## ADDED Requirements` section describing the preserve-then-delete behavior, including
      scenarios for: brainstorm present (move + dir-create + delete), no brainstorm (plain delete, no
      dir), and no monolithic folder (no-op).

## 5. Verification
- [x] Run `npx -y openspec validate 0016_01_preserve-brainstorm-on-decompose --strict` and confirm it
      passes.
- [x] Confirm `commands/plan-multiple.md` step 4 and its Hard-rules bullet are internally consistent
      (both describe preserve-then-delete) — maps to the Success criteria in proposal.md.
