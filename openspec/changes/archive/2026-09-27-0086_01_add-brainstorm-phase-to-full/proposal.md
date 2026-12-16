# 0086_01_add-brainstorm-phase-to-full

## Why

`/ptp:full` jumps straight from a raw request to decomposition, so no reviewed decision exists before slices are cut.  This change adds a reviewed brainstorm as the first phase, and a gate that stops the run when that brainstorm does not converge.

## Context

The decision source is the epic container's `openspec/changes/0086_00_add-brainstorm-phase-to-full/brainstorm.md`, read in place.

## What Changes

- `skills/ptp-full/SKILL.md` gains **Phase 0 — brainstorm**, run only under `/ptp:full`.  It runs the `ptp-brainstorm-full` flow once for the whole change, at the `brainstorm` family default target.

- Phase 0 is skipped when the resolved folder or its epic container already holds `brainstorm.md` or `proposal.md`.

- A **brainstorm-convergence gate** follows Phase 0.  A non-green outcome STOPs before Phase A.

- Phase A hands `plan-multiple` the change id Phase 0 used, never the free text again.

- `commands/full.md` parses and strips `scout:on|off` and forwards it to Phase 0.  A given token is re-appended to the Phase A handoff text.

- The terminal report gains a Phase 0 section, rendered before the plan-phase summary.

- Phase A step 0 (the `prompt.md` copy) stays unmodified.  `/ptp:full-plan` is unchanged.

- `skills/ptp-backlog-run/references/the-write-protocol.md` stops calling `ptp-full`'s inputs "three".

- Release 0.22.0: both manifests and one README changelog row.  The README `scout:` row and `/ptp:full` row are updated.

## Capabilities

- `ptp-full` — ADDED Phase 0, its skip rule, the brainstorm-convergence gate, `scout:` forwarding and the Phase 0 report section.  MODIFIED the two `prompt.md` requirements to scope the verbatim copy to `/ptp:full-plan`.

- `plugin-docs` — ADDED the 0.22.0 lockstep bump.

## Impact

- `/ptp:full` runs cost one extra brainstorm-full pass per epic.

- `/ptp:backlog-run` `phase:full` inherits Phase 0 through its inline `ptp-full` call.

## Build state

GREEN
