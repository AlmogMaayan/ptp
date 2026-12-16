# Design — 0016_01_preserve-brainstorm-on-decompose

## Scope

A focused prompt-doc edit to `commands/plan-multiple.md` plus a new `plan-multiple` capability spec
delta. No code, no executable tests (ptp is a markdown/prompt plugin).

## Current behavior (the gap)

`commands/plan-multiple.md` step 4 (line 78):

> "If step 1 found an existing `openspec/changes/<id>/` and confirmed no implementation had started,
> **delete that folder now** … If no such folder existed, skip this step."

The matching Hard rules bullet (line 98):

> "Do **not** delete the monolithic `openspec/changes/<id>/` folder until its thinking has been
> folded into the decomposition (step 2 before step 4)."

The delete is unconditional once preconditions pass; `brainstorm.md` inside the folder is destroyed.

## New behavior

Step 4 becomes an ordered preserve-then-delete:

```
4. Preserve the brainstorm, then delete the monolithic plan if one exists.
   If step 1 found an existing openspec/changes/<id>/ AND confirmed no implementation had started:
     a. If openspec/changes/<id>/brainstorm.md exists:
          - create openspec/brainstorm/ if it does not yet exist
          - MOVE brainstorm.md to openspec/brainstorm/<id>-brainstorm.md
     b. Delete the openspec/changes/<id>/ folder.
   If no such folder existed, skip this step.
```

The Hard rules bullet is reworded to: the monolithic folder is deleted **only after** its
`brainstorm.md` (if present) has been moved to `openspec/brainstorm/<id>-brainstorm.md`, so brainstorm
history is preserved — the rest of the folder (proposal/design/tasks/spec deltas, already folded into
the slices) is discarded.

## Why a move, not a copy

A move leaves no duplicate: the destination holds the only copy, and the source folder is then deleted
wholesale. A copy would require the subsequent delete to skip the already-copied file or would leave a
stale duplicate — a move is simpler and matches the intent (relocate, not fork).

## Directory choice

`openspec/brainstorm/` (singular) is used verbatim per the request. It deliberately differs from
`openspec/brainstorms/` (plural) used by `/ptp:brainstorm-only`; the two coexist. The singular
directory is created lazily on first preserve so a fresh repo with no decomposition never grows an
empty dir.

## Delegation (no edits to full / full-plan)

Confirmed by inspection: `commands/full.md` (lines 12, 28) and `commands/full-plan.md` (lines 14, 28)
only **delegate** to `plan-multiple` and never restate the deletion. They inherit the new
preserve-then-delete behavior with no edits.

## Spec capability

No `plan-multiple` capability exists under `openspec/specs/` yet. This change introduces one via an
`## ADDED Requirements` delta describing the preserve-then-delete contract. On archive it becomes
`openspec/specs/plan-multiple/spec.md`, matching how every other ptp command behavior is specced.

## Verification

No runnable tests. Verification is doc-consistency: the step text and Hard-rules bullet agree, the
spec delta validates under `openspec validate --strict`, and downstream `/ptp:review-plan-full`
(or `/ptp:full`) audits the artifacts.
