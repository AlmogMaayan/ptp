# Brainstorm — 0021_02_prd-full-orchestrators

> Autonomous brainstorm (no clarifying questions; assumptions documented inline). Slice 2 of 2 of the
> "PRD review family" request. **Depends on `0021_01_prd-review-and-loop`** — its `kind = prd`
> `ptp-review-loop` infrastructure and the `ptp-review-prd` single-pass skill/rubric. This slice builds
> the orchestrator layer on top; it does NOT re-implement the loop kind or the rubric.

## Problem

Slice 1 delivers the *individual* PRD reviewers (single-pass Superpowers, single-pass Codex, Codex
loop) plus the shared `kind = prd` loop infrastructure. What is still missing — to make the PRD stage a
complete peer of the brainstorm and plan stages — is the **orchestrator layer**:

| Stage | dual `-full` loop | author + review pipeline |
| --- | --- | --- |
| plan artifacts | `/ptp:review-plan-full` | — |
| brainstorm | `/ptp:review-brainstorm-full` | `/ptp:brainstorm-full` (= brainstorm + review-brainstorm-full) |
| **PRD** | **(this slice)** `/ptp:review-prd-full` | **(this slice)** `/ptp:prd-full` (= prd + review-prd-full) |

This slice adds `/ptp:review-prd-full` (dual-reviewer inline-fix PRD loop) and `/ptp:prd-full` (the
seam-free author→review pipeline), completing the family.

## What the two commands must do (by analogy)

1. **`/ptp:review-prd-full`** mirrors `/ptp:review-plan-full` (`commands/review-plan-full.md`) and
   `/ptp:review-brainstorm-full` (`commands/review-brainstorm-full.md`): a two-phase loop —
   Phase 1 Superpowers `kind = prd` loop → Phase-1-gates-Phase-2 gate → Phase 2 Codex `kind = prd` loop
   (mode-gated per `ptp-codex-mode`). Both phases drive the shared loop with `deferMarker = true`; the
   orchestrator performs **exactly one** combined epic-scoped marker write to
   `openspec/prds/reviews/<epic>-<slug>.json` (`reviewers` = union of phases that ran). It runs **no**
   `openspec validate` (the deliberate divergence carried from `review-brainstorm-full`), edits the PRD
   inline (so the branch guard runs in the outer session), and is epic-selector-based (iterate per
   epic).

2. **`/ptp:prd-full`** mirrors `/ptp:brainstorm-full` (`commands/brainstorm-full.md` →
   `skills/ptp-brainstorm-full/SKILL.md`): Phase A authors the PRD via `ptp-prd`; a **prd-gate** reads
   the PRD file and STOPs if missing (do not enter review); Phase B runs the dual-reviewer
   `ptp-review-prd-full`. `codex.mode` is resolved once up front (only `required` + `codex` missing
   STOPs before any work); the change id / epic is never re-resolved between phases; never archives,
   never auto-commits.

## Options considered

### Orchestrator structure: thin command + skill (CHOSEN) vs. fat command

The codebase universally uses the thin-command → skill split (`commands/config.md` → `ptp-config`;
`commands/review-brainstorm-full.md` → `ptp-review-brainstorm-full`; `commands/brainstorm-full.md` →
`ptp-brainstorm-full`). Putting the orchestration substance in a skill and keeping the command a thin
front door is the only option consistent with the repo. A fat command duplicating the orchestration
prose is rejected.

- **`/ptp:review-prd-full`** → thin `commands/review-prd-full.md` + new
  `skills/ptp-review-prd-full/SKILL.md` (the two-phase orchestration substance).
- **`/ptp:prd-full`** → thin `commands/prd-full.md` + new `skills/ptp-prd-full/SKILL.md` (Phase A →
  prd-gate → Phase B substance), the exact parallel of `brainstorm-full` → `ptp-brainstorm-full`.

### Marker write: reuse slice 1's epic-scoped path + deferMarker (CHOSEN)

`review-prd-full` must not write two markers. Following `review-plan-full`'s protocol, it drives both
phase loops with `deferMarker = true` and performs the single combined write itself — to slice 1's
epic-scoped path `openspec/prds/reviews/<epic>-<slug>.json`, with the same atomic
write-temp-then-rename protocol and the combined-outcome rule (`reviewers` = union of phases that ran;
`terminalState` / `iterations` = the last phase that ran). No new marker mechanism is invented. The
alternative — each phase writes its own marker — is exactly what `deferMarker` exists to prevent
(provisional per-phase markers surviving a later failed write); rejected.

### `codex.mode` gating: reuse `ptp-codex-mode` (CHOSEN)

Both orchestrators reference `ptp-codex-mode` for the Codex-phase decision rather than hard-requiring
Codex, exactly like `review-plan-full` and `brainstorm-full`. `auto`-missing / `off` → Phase 2 skipped
non-silently (a green single-reviewer success: `PHASE 1 DONE — CODEX SKIPPED (mode=…)`); only
`required` + `codex` missing STOPs. Re-implementing the decision is rejected (drift).

## Key design decisions (assumptions documented)

- **`review-prd-full` Phase-1-gates-Phase-2 gate** is convergence-based, identical to
  `review-plan-full`: Phase 2 starts only if Phase 1 terminates `DONE` **and** the mode decision permits
  Codex. A Phase 1 `ITERATION CAP REACHED` STOPs the run (Phase 2 never starts).
- **No `openspec validate`** in either orchestrator (a PRD precedes any spec) — the one divergence from
  `review-plan-full`, carried from `review-brainstorm-full`. Stated explicitly so a maintainer does not
  re-add it.
- **Combined terminal states** mirror `review-plan-full`: `BOTH PHASES DONE`,
  `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (green), `ITERATION CAP REACHED` (Phase 1 capped),
  `PHASE 2 ITERATION CAP REACHED`. Next-step on a green state → `/ptp:plan <change-id>`.
- **`prd-full` epic-scoping.** `/ptp:prd` is epic-selector-based; so is `/ptp:prd-full`. Phase A authors
  one PRD per targeted epic; the prd-gate checks each epic's PRD file; Phase B reviews per epic. v1
  assumption (mirroring `ptp-prd`): one epic at a time is the common path; a multi-epic selector
  iterates per epic (author → gate → review) in sequence. Documented as an assumption.
- **prd-gate** reads `openspec/prds/<epic>-<slug>.md` after Phase A; missing → STOP (do not enter
  Phase B), recommend `/ptp:prd <epic>` to debug, exactly like `brainstorm-full`'s brainstorm-gate.
- **No change-id re-allocation / no scope re-confirmation between phases** — the resolved epic is passed
  explicitly from Phase A to Phase B (the seam-free property that justifies a single command).
- **Branch guard** runs in the outer session for both (they edit the PRD); the wrapped subagents' own
  guards are no-ops that must not launch `ptp-branch-prep`.
- **Both phases at `opus.high`** via `ptp-run-at-model`; no effort gate (these are PRD-phase commands,
  not apply commands) — same posture as `brainstorm-full`.
- **Capability placement.** The whole brainstorm-review family lives in one `review-brainstorm`
  capability; by analogy these requirements are **ADDED to the `review-prd` capability** that slice 1
  creates (not a new capability). Slice 1 is applied/archived first (this slice depends on it), so the
  capability exists by archive time.

## Scope

**In:** `/ptp:review-prd-full` command + `ptp-review-prd-full` skill; `/ptp:prd-full` command +
`ptp-prd-full` skill; README + version registration; spec deltas ADDED to the `review-prd` capability.

**Out (slice 1, prerequisite):** the `kind = prd` loop infrastructure, the `ptp-review-prd` single-pass
skill, and the individual commands (`review-prd`, `codex-review-prd`, `codex-review-prd-loop`).
**Out (future):** a `/ptp:status` PRD-review column (the combined marker is written durably for it).

## Risks & edge cases

- **Phase 1 caps** in `review-prd-full` → STOP, Phase 2 never starts; report open Phase 1 findings.
- **Codex absent** under `auto`/`off` → Phase 2 skipped non-silently (green single-reviewer success);
  under `required` → STOP up front.
- **prd-gate fires** (Phase A wrote no PRD) → STOP before Phase B; recommend `/ptp:prd <epic>`.
- **Combined marker write fails** → reported, does not change the terminal state; on a re-review a failed
  overwrite leaves the prior marker intact (atomic protocol from slice 1).
- **Multi-epic selector** → iterate per epic; one combined marker per epic; report per epic.
- **Missing PRD during review** (review-prd-full on an epic with no PRD) → Phase 1's loop records an
  unfixable Critical that the cap backstops (slice 1 behavior), then STOP — Phase 2 never starts.

## Success criteria

- `/ptp:review-prd-full <epic-selector>` runs Phase 1 (Superpowers `kind = prd` loop) then, gated on
  Phase 1 `DONE` + `ptp-codex-mode`, Phase 2 (Codex `kind = prd` loop), editing the PRD inline, running
  no `openspec validate`, and writing exactly one combined marker to
  `openspec/prds/reviews/<epic>-<slug>.json`.
- The mode-skip state `PHASE 1 DONE — CODEX SKIPPED (mode=…)` is a green success and is reported, never
  silently collapsed.
- `/ptp:prd-full <epic-selector>` authors the PRD (Phase A via `ptp-prd`), gates on the PRD file
  (missing → STOP), then runs `ptp-review-prd-full` (Phase B) without a manual re-invocation; a green
  terminal state recommends `/ptp:plan <change-id>`.
- `required` + `codex` missing STOPs `/ptp:prd-full` before any work.
- README and the plugin version are updated; requirements are ADDED to the `review-prd` capability.
