# Proposal — 0016_01_preserve-brainstorm-on-decompose

## Why

When `/ptp:plan-multiple` decomposes an oversized change into slices, it deletes the entire
monolithic change folder — destroying its `brainstorm.md`, the richest record of the original
exploration — which breaks history and traceability.

## What Changes

- `commands/plan-multiple.md` step 4 no longer unconditionally deletes the monolithic
  `openspec/changes/<id>/` folder. Before deleting, if `openspec/changes/<id>/brainstorm.md`
  exists, it is **moved** to `openspec/brainstorm/<id>-brainstorm.md` (creating `openspec/brainstorm/`
  if absent); only then is the folder deleted.
- The corresponding `commands/plan-multiple.md` "Hard rules" bullet is updated so it no longer
  implies brainstorm content is destroyed on decompose.
- A new `plan-multiple` spec capability records the preserve-then-delete behavior.
- `commands/full.md` and `commands/full-plan.md` are confirmed to only delegate to plan-multiple and
  require no edits (they inherit the fix).

## Context

The decomposition deletion lives at exactly one place: `commands/plan-multiple.md` step 4
(currently line 78), which states "delete that folder now" unconditionally once step 1 confirmed no
implementation had started. `commands/full.md` routes through `commands/full-plan.md`, which invokes
plan-multiple; neither restates the deletion, so both inherit whatever plan-multiple does.

Today, when the monolithic change was born from `/ptp:brainstorm` (or `/ptp:full`'s brainstorm
phase), it holds a `brainstorm.md` — the first file written into any change folder per the
born-holding invariant documented in `commands/plan.md`. Decomposition folds proposal/design/tasks
thinking into the slices, but the brainstorm reasoning is only cross-referenced, not copied. Deleting
the folder therefore erases the original brainstorm permanently. There is currently no
`openspec/brainstorm/` directory and no `plan-multiple` spec capability under `openspec/specs/`.

## Goals

- Running `/ptp:plan-multiple` (or `/ptp:full`) on a monolithic change that contains a
  `brainstorm.md` leaves that brainstorm preserved at `openspec/brainstorm/<id>-brainstorm.md` after
  decomposition, with the rest of the monolithic folder deleted.
- `openspec/brainstorm/` is created on demand when the first brainstorm is preserved.
- A monolithic change with no `brainstorm.md` is deleted exactly as before, with no directory
  created.

## Non-goals

- Does NOT preserve proposal/design/tasks/spec-delta artifacts from the monolith — their thinking is
  folded into the slices in step 2 and they remain discarded.
- Does NOT change the fresh-request path (no pre-existing monolithic folder) — step 4 stays a no-op
  there.
- Does NOT change the step-1 guaranteed-abort STOP for already-started implementations.
- Does NOT rename or consolidate the `openspec/brainstorms/` (plural) path used by
  `/ptp:brainstorm-only` (created on demand by that command). The new singular `openspec/brainstorm/`
  path is intentionally separate; the two coexist by design per the request.

## Alternatives considered

- **A — single edit to step 4 + Hard-rules bullet + new capability spec (CHOSEN).** One call site,
  one command file, atomic. Lowest blast radius, fully reversible, keeps the command doc internally
  consistent.
- **B — split into a "preserve brainstorm" slice and a separate "update rules/docs" slice.**
  Rejected: artificial. The step text and the Hard-rules text describe one behavior; changing one
  without the other makes the doc self-contradictory, so the slices are not independently shippable.
- **C — extract a shared brainstorm-preservation helper skill.** Rejected (YAGNI): exactly one call
  site; a shared skill is over-engineering for a single move-then-delete.

## Design

In `commands/plan-multiple.md` step 4, replace the unconditional "delete that folder now" with an
ordered, conditional sequence:

1. If step 1 found an existing `openspec/changes/<id>/` and confirmed no implementation had started:
2. **Preserve first** — if `openspec/changes/<id>/brainstorm.md` exists, create `openspec/brainstorm/`
   if it does not yet exist, then **move** `brainstorm.md` to `openspec/brainstorm/<id>-brainstorm.md`.
3. **Then delete** the monolithic folder.
4. If no monolithic folder existed, skip the whole step (unchanged).

The matching "Hard rules" bullet (currently line 98) is reworded so it states the monolithic folder
is deleted **only after** its `brainstorm.md` (if any) has been preserved to `openspec/brainstorm/`,
rather than implying the folder and its brainstorm are simply destroyed.

The preserved filename `<id>-brainstorm.md` carries the originating change id, and the slices'
proposals already cross-reference the split, so the preserved brainstorm remains discoverable.
`full.md`/`full-plan.md` need no edits — they delegate and inherit the new behavior.

## Risks & edge cases

- **Destination collision** — a file already at `openspec/brainstorm/<id>-brainstorm.md`: overwrite
  is acceptable since there is one monolith per id (assumption 3).
- **No brainstorm.md present** — no directory is created and the folder is deleted as before.
- **`openspec/brainstorm/` absent** — created on demand on first preserve.
- **Already-started implementation** — never reaches step 4; step 1's STOP fires first (unchanged).
- **Move vs copy** — a move (not copy) is used so the monolithic folder is fully removed afterward
  with no duplicate left behind.

## Impact

- Affected spec capability: new `plan-multiple` capability (`openspec/specs/plan-multiple/` created
  on archive from this change's spec delta).
- Backwards-compatibility: N/A — pre-production plugin; the only behavioral change is that a
  previously-deleted file is now preserved.
- Docs/migration: the change is itself a documentation (command-prompt) edit; no data migration.

## Success criteria

- `commands/plan-multiple.md` step 4 moves `brainstorm.md` to `openspec/brainstorm/<id>-brainstorm.md`
  before deleting the monolithic folder when a brainstorm exists, and creates `openspec/brainstorm/`
  if needed.
- The "Hard rules" bullet no longer implies brainstorm content is destroyed.
- `full.md`/`full-plan.md` are confirmed unchanged (delegation-only) and documented as such.
- `npx -y openspec validate 0016_01_preserve-brainstorm-on-decompose --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0016_01_preserve-brainstorm-on-decompose\brainstorm.md`
- Edit target: `E:\git\AlmogMaayan\ptp\commands\plan-multiple.md` (step 4, Hard rules)
