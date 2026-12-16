# 0079_01_backlog-planned-status

## Why

The board records a fully-run epic (`in-review`, converged-but-not-archived) but has no state for one
only **planned** — plan and dual review converged, no code applied. The split-lifecycle epic
(`ready` → plan → `planned` → apply → `in-review` → `done`) needs that resting state where the enum,
option table, validator, and transition table live. This slice adds it; the commands that write and
settle it follow in the siblings.

## What Changes

- **The `status` enum widens from seven values to eight**, in canonical order `backlog`, `ready`,
  `in-progress`, `planned`, `in-review`, `done`, `blocked`, `cancelled`; `planned` sits between
  `in-progress` and `in-review`. It means *plan-converged but not yet applied* — the planning twin of
  `in-review`'s *converged but not yet archived*.
- **The default status-option table gains one row**, `planned` → `planned`, `Planned`, and `Planned`
  joins the recommended layout as a pipeline column; `blocked`/`cancelled` stay non-columns.
- **The transition table gains three appended rows** — `in-progress` → `planned` (`/ptp:backlog-run`),
  `planned` → `in-review` and `planned` → `blocked` (`/ptp:backlog-continue`) — plus `planned` →
  `cancelled` via the existing any → `cancelled` row. Unlike `in-review`, `planned` **has** a
  `→ blocked` edge (a halted `/ptp:full-apply` leaves applied-but-unreviewed code).
- **MODIFIED blocks correct the base spec's now-stale counts** the new rows break (two `in-review`
  writers, fourteen table rows, four runner rows).
- **The repair rule excludes `planned`** (with `in-progress`, `in-review`, `done`): a repair landing
  there would forge a plan-converged claim.
- **`/ptp:backlog-edit` gains one permitted `planned` transition**, `planned` → `cancelled`, and
  refuses every runner/continue-owned or absent `planned` row — the mirror of its `in-review` handling.

No runner, continue, view, or configuration behavior changes; edits stay in `ptp-backlog`.

## Build state

RED — this slice ships the `planned` enum, tables, repair, and edit rules plus the ungated `planned` → `cancelled` exit, but no shipped path enters `planned` (the `in-progress` → `planned` performer lands in 0079_02) or settles it to `in-review`/`blocked` until 0079_03_backlog-continue-phase-apply

## Impact

- **Skills:** `skills/ptp-backlog/SKILL.md` (enum, `in-review` writer count) and its
  `references/the-board-mapping.md` (option table, layout) and `references/status-transitions.md`
  (rows, edges, counts, repair exclusion, refusals).
- **Specs:** `backlog`.
- **Deliberate residue for siblings:** the `phase:` tokens; the `backlog.statusOptions` key set
  (`planned` runs on defaults); and `/ptp:backlog`'s Recommendation for a `planned` entry (0079_03).

## Context

Part of splitting the `phase:{phase}` epic (a per-invocation token for `/ptp:backlog-run` and a
matching `phase:apply` mode for `/ptp:backlog-continue`) into `0079_01_backlog-planned-status`,
`0079_02_backlog-run-phase-token`, and `0079_03_backlog-continue-phase-apply`. This slice has no
dependencies; both siblings depend on it.
