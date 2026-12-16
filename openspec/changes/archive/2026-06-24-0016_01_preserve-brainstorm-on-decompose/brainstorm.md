# Brainstorm — 0016_01_preserve-brainstorm-on-decompose

## Problem

When `/ptp:plan-multiple` decomposes an oversized monolithic change into slices, step 4 of
`commands/plan-multiple.md` **deletes the entire monolithic `openspec/changes/<id>/` folder**
(currently line 78). `/ptp:full` inherits this via `full → full-plan → plan-multiple`.

That deletion destroys the monolithic `brainstorm.md` — the richest record of the original
high-judgment exploration. The slices' proposals cross-reference the split, but the original
brainstorm reasoning is gone, breaking history and traceability.

## Goal

Stop destroying brainstorm content on decompose. Before deleting the monolithic folder, if it
contains a `brainstorm.md`, preserve it by moving it to `openspec/brainstorm/<id>-brainstorm.md`
(creating `openspec/brainstorm/` if absent). Then delete the rest of the folder as before.

## Approaches considered

### A. Single edit to plan-multiple step 4 (CHOSEN)
Rewrite step 4 so the unconditional delete becomes: *if `brainstorm.md` exists, mkdir
`openspec/brainstorm/` and move it to `<id>-brainstorm.md`; then delete the folder.* Update the
matching "Hard rules" bullet so the doc no longer implies brainstorm content is destroyed. Add a
new `plan-multiple` capability spec capturing the preserve-then-delete behavior.

- **Tradeoffs:** one call site, one file, atomic behavioral change. Doc stays internally
  consistent. Lowest blast radius, fully reversible.
- **Why it won:** the deletion lives at exactly one place; `full.md`/`full-plan.md` only delegate
  and need no edits. This is a single coherent unit.

### B. Split into "preserve" + "update rules/docs" slices
Rejected — artificial. The step text and the Hard-rules text describe the same behavior; changing
one without the other leaves the command doc self-contradictory. Slices would not be independently
shippable.

### C. Shared brainstorm-preservation helper skill
Rejected (YAGNI). Exactly one call site; a shared skill is over-engineering.

## Decision

Single coherent unit → fall back to a single `/ptp:plan`. Implement approach A.

## Assumptions (autonomous mode)

1. Target dir is `openspec/brainstorm/` (singular) per the explicit request, even though
   `/ptp:brainstorm-only` writes to `openspec/brainstorms/` (plural). Honored verbatim.
2. Preserved filename: `<id>-brainstorm.md`, where `<id>` is the monolithic change folder name.
3. If a same-named destination file already exists, overwriting is acceptable (one monolith per id).
4. The fresh-request path (no pre-existing monolithic folder) leaves step 4 a no-op — unchanged.
5. ptp is a markdown/prompt plugin: no executable tests; verification is doc-consistency review
   (handled downstream by `/ptp:review-plan-full` / `/ptp:full`).
6. Only `brainstorm.md` is preserved. proposal/design/tasks/spec-deltas were folded into the slices
   in step 2 and are still discarded — that contract is unchanged.

## Edge cases

- No `brainstorm.md` in the monolith → no dir created, plain delete (today's behavior).
- `openspec/brainstorm/` does not exist → create it on first preserve.
- Implementation already started on the monolith → step 1's guaranteed-abort STOP already prevents
  reaching step 4; unchanged.
