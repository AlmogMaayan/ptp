# Proposal — 0021_02_prd-full-orchestrators

## Why

Slice `0021_01` delivered the individual PRD reviewers and the shared `kind = prd` loop, but the PRD
stage still lacks the **orchestrator layer** every other artifact stage has — a dual-reviewer inline-fix
loop and an author→review pipeline command — so a user cannot review a PRD with both reviewers to
convergence in one invocation, nor author-and-review a PRD seam-free.

## What Changes

- Add `/ptp:review-prd-full` (command) + `ptp-review-prd-full` (skill) — a dual-reviewer (Superpowers
  then Codex per `codex.mode`) inline-fix PRD-review convergence loop over the epic PRD, with a single
  combined epic-scoped marker write and **no** `openspec validate`.
- Add `/ptp:prd-full` (command) + `ptp-prd-full` (skill) — the seam-free PRD pipeline: author via
  `/ptp:prd`, gate on the PRD file, then run `/ptp:review-prd-full`, in one invocation.
- Update `README.md` and bump the plugin version.

## Context

The brainstorm stage has both orchestrators: `/ptp:review-brainstorm-full`
(`commands/review-brainstorm-full.md` → `skills/ptp-review-brainstorm-full/SKILL.md`) and
`/ptp:brainstorm-full` (`commands/brainstorm-full.md` → `skills/ptp-brainstorm-full/SKILL.md`). The plan
stage has `/ptp:review-plan-full` (`commands/review-plan-full.md`). The PRD stage, after slice
`0021_01`, has the individual reviewers and the `kind = prd` `ptp-review-loop` extension but neither
orchestrator. This slice adds them, mirroring the brainstorm orchestrators exactly (PRDs and brainstorms
share the "no `openspec validate`" property; PRDs are epic-scoped).

This change is **Part of splitting** the "add `/ptp:review-prd`, `/ptp:codex-review-prd`,
`/ptp:codex-review-prd-loop`, `/ptp:review-prd-full`, `/ptp:prd-full` command+skill family" request into
slices `0021_01_prd-review-and-loop` and `0021_02_prd-full-orchestrators`. This slice (`0021_02`)
**depends on `0021_01_prd-review-and-loop`** — its `kind = prd` `ptp-review-loop` infrastructure (both
phases of `review-prd-full` drive it) and its `ptp-review-prd` single-pass skill/rubric (which the
Superpowers Phase-1 loop pass reuses inline). It does not re-implement either.

## Goals

- A user can run `/ptp:review-prd-full <epic-selector>` to converge a PRD through Superpowers then
  (mode-gated) Codex inline-fix loops in one invocation, with exactly one combined epic-scoped marker
  written and no `openspec validate`.
- The mode-skip terminal state `PHASE 1 DONE — CODEX SKIPPED (mode=…)` is a green single-reviewer
  success, reported and never silently collapsed.
- A user can run `/ptp:prd-full <epic-selector>` to author a PRD and continue — without a manual
  re-invocation — into the dual-reviewer review loop, with a prd-gate that STOPs if Phase A wrote no PRD.
- `required` + `codex` missing STOPs `/ptp:prd-full` before any work (no PRD authored, no subagent
  spawned); `auto`/`off` proceed with a non-silent Codex skip in Phase B.
- A green terminal state recommends `/ptp:plan <change-id>`.

## Non-goals

- The individual PRD reviewers and the `kind = prd` loop infrastructure — delivered by slice
  `0021_01` (a prerequisite), not re-implemented here.
- A `/ptp:status` PRD-review column — out of scope (future). The combined marker is written durably.
- Any change to `ptp-prd`, `ptp-review-loop`, `ptp-codex-mode`, or the `ptp-change-selector` grammar —
  these orchestrators consume them unchanged.
- Re-authoring PRD content or the single-pass rubric — reused from slice 1.

## Alternatives considered

- **Fat commands that inline the orchestration prose.** Rejected — the repo universally uses the
  thin-command → skill split (`config.md` → `ptp-config`; `review-brainstorm-full.md` →
  `ptp-review-brainstorm-full`; `brainstorm-full.md` → `ptp-brainstorm-full`). Consistency wins; the
  substance goes in `ptp-review-prd-full` and `ptp-prd-full`.
- **Each phase writes its own marker.** Rejected — that is exactly what `deferMarker` exists to prevent
  (provisional per-phase markers surviving a later failed write). Follow `review-plan-full`: drive both
  phases with `deferMarker = true` and perform one combined write.
- **Re-implement the `codex.mode` decision in each orchestrator.** Rejected — drift. Reference
  `ptp-codex-mode`, exactly like the existing `-full` orchestrators.
- **One combined multi-epic review in a single pass.** Rejected for v1 — mirror `ptp-prd`'s one-epic-at-
  a-time model; a multi-epic selector iterates per epic.

## Design

**`/ptp:review-prd-full` + `ptp-review-prd-full` skill.** Mirror `commands/review-plan-full.md` and its
brainstorm sibling, retargeted to `kind = prd`:
- Thin command: runs the `ptp-branch-guard` preamble in the outer session first (it edits the PRD) and
  resolves `codex.mode` per `ptp-codex-mode` (only `required` + `codex` missing STOPs); resolves the epic
  selector via the `ptp-prd` projection; then invokes `ptp-run-at-model` at `opus.high` with the whole
  two-phase orchestration in **one** subagent.
- Skill: **Phase 1** drives `ptp-review-loop` (`kind = prd`, `reviewer = superpowers`,
  `deferMarker = true`). **Phase-1-gates-Phase-2 gate**: Phase 2 starts only if Phase 1 terminates
  `DONE` **and** the `ptp-codex-mode` decision permits Codex. **Phase 2** drives `ptp-review-loop`
  (`kind = prd`, `reviewer = codex`, `deferMarker = true`). **Combined marker**: exactly one write to
  `openspec/prds/reviews/<epic>-<slug>.json` (the slice-1 path) via the atomic write-temp-then-rename
  protocol, `reviewers` = union of phases that ran, `terminalState`/`iterations` = the last phase that
  ran. **No `openspec validate`** anywhere. Combined terminal states and report shape identical to
  `review-plan-full`, with the green mode-skip state `PHASE 1 DONE — CODEX SKIPPED (mode=…)`. Iterate
  per epic for a multi-epic selector.

**`/ptp:prd-full` + `ptp-prd-full` skill.** Mirror `commands/brainstorm-full.md` →
`skills/ptp-brainstorm-full/SKILL.md`, retargeted from brainstorm to PRD:
- Thin command outer preconditions (in order): resolve `codex.mode` (only `required` + `codex` missing
  STOPs, before any work); resolve the epic selector (the `ptp-prd` projection); run `ptp-branch-guard`.
- Skill: **Phase A** invokes `ptp-prd` (author the PRD; the `/ptp:prd` STOP/next-step suppressed so the
  flow continues). **prd-gate** reads `openspec/prds/<epic>-<slug>.md`; missing → STOP (do not enter
  Phase B; recommend `/ptp:prd <epic>` to debug). **Phase B** invokes `ptp-review-prd-full` over the
  resolved epic with the pre-resolved `codex.mode`. Never re-resolve the epic between phases; never
  archive; never auto-commit. Both phases at `opus.high` via `ptp-run-at-model`. Terminal report maps
  the five states (`BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `ITERATION CAP REACHED`,
  `PHASE 2 ITERATION CAP REACHED`, prd-gate STOP); green → `/ptp:plan <change-id>`.

**Capability placement.** Requirements are ADDED to the `review-prd` capability that slice `0021_01`
creates (mirroring how the whole brainstorm-review family lives in one `review-brainstorm` capability).

## Risks & edge cases

- **Phase 1 caps** → STOP, Phase 2 never starts; open Phase 1 findings reported.
- **Codex absent** → `auto`/`off`: Phase 2 skipped non-silently (green); `required`: STOP up front.
- **prd-gate fires** → STOP before Phase B; recommend `/ptp:prd <epic>`.
- **Combined marker write fails** → reported, terminal state unchanged; failed overwrite leaves the
  prior marker intact (slice-1 atomic protocol).
- **Multi-epic selector** → iterate per epic; one combined marker per epic; report per epic.
- **Missing PRD during `review-prd-full`** → Phase 1's loop records an unfixable Critical the cap
  backstops; Phase 2 never starts.
- **Below `opus.high` session model** → note a reminder but do not stop (same posture as
  `brainstorm-full`).

## Impact

- **Affected spec capabilities:** ADDED requirements to the `review-prd` capability
  (`openspec/specs/review-prd/` after slice 1 archives) for `/ptp:review-prd-full` + `ptp-review-prd-full`
  and `/ptp:prd-full` + `ptp-prd-full`. Depends on the `review-loop` `kind = prd` requirement from slice
  1 (cites `openspec/specs/review-loop/spec.md`).
- **Surface area:** `commands/review-prd-full.md`, `commands/prd-full.md` (new);
  `skills/ptp-review-prd-full/SKILL.md`, `skills/ptp-prd-full/SKILL.md` (new); `README.md`,
  `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (version, bumped in lockstep).
- **Backwards-compatibility:** N/A — pre-production. No existing command or skill changes behavior; this
  is purely additive on top of slice 1.
- **Docs:** README PRD-review/PRD-pipeline sections + Skills table + version-history row.

## Success criteria

- `/ptp:review-prd-full <epic-selector>` runs Phase 1 (Superpowers `kind = prd` loop), gates Phase 2 on
  Phase 1 `DONE` + `ptp-codex-mode`, runs Phase 2 (Codex `kind = prd` loop) when permitted, edits the
  PRD inline, runs no `openspec validate`, and writes exactly one combined marker to
  `openspec/prds/reviews/<epic>-<slug>.json`.
- The green mode-skip state `PHASE 1 DONE — CODEX SKIPPED (mode=…)` is reported, never collapsed.
- `/ptp:prd-full <epic-selector>` authors the PRD (Phase A), STOPs at the prd-gate if no PRD was written,
  else runs `ptp-review-prd-full` (Phase B) seam-free; `required` + `codex` missing STOPs before any
  work; a green terminal state recommends `/ptp:plan <change-id>`.
- README and the plugin version are updated.
- `npx -y openspec validate 0021_02_prd-full-orchestrators --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0021_02_prd-full-orchestrators\brainstorm.md`
- Depends on `0021_01_prd-review-and-loop` (the `kind = prd` loop infra + `ptp-review-prd` skill).
- Mirrored references: `commands/review-plan-full.md`, `commands/review-brainstorm-full.md`,
  `commands/brainstorm-full.md`, `skills/ptp-review-brainstorm-full/SKILL.md`,
  `skills/ptp-brainstorm-full/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`.
