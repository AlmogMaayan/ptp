# TLDR — 0016_01_preserve-brainstorm-on-decompose

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Stop destroying a monolithic change's `brainstorm.md` when `/ptp:plan-multiple`
(and `/ptp:full`) decompose it — move the brainstorm to `openspec/brainstorm/<id>-brainstorm.md`
before deleting the folder.

## What changes

- `commands/plan-multiple.md` step 4 now preserves `brainstorm.md` (move to
  `openspec/brainstorm/<id>-brainstorm.md`, creating the dir if needed) before deleting the monolithic
  folder.
- The matching Hard-rules bullet is reworded so it no longer implies brainstorm content is destroyed.
- A new `plan-multiple` capability spec records the preserve-then-delete behavior.
- `full.md` / `full-plan.md` are unchanged — they delegate and inherit the fix.

## Surface area

- **Files:**
  - `commands/plan-multiple.md` — modified — step 4 + one Hard-rules bullet now preserve-then-delete.
  - `openspec/changes/0016_01_preserve-brainstorm-on-decompose/specs/plan-multiple/spec.md` — added —
    new capability spec delta.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** None
