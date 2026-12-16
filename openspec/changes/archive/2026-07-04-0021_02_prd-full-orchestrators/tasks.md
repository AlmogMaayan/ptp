# Tasks — 0021_02_prd-full-orchestrators

> Depends on `0021_01_prd-review-and-loop` (its `kind = prd` `ptp-review-loop` infrastructure and the
> `ptp-review-prd` skill). Apply/archive this slice **after** slice 1.

## 1. `ptp-review-prd-full` skill

- [x] 1.1 Create `skills/ptp-review-prd-full/SKILL.md` with front matter mirroring
  `ptp-review-brainstorm-full` (dual-reviewer inline-fix PRD loop; epic-scoped; no `openspec validate`).
- [x] 1.2 Write **Inputs** (resolved epic + PRD path, pre-resolved `codex.mode` decision) and the note
  that branch guard / mode are pre-resolved by the outer session.
- [x] 1.3 Write **Phase 1 — Superpowers `kind = prd` loop**: invoke `ptp-review-loop` with `kind = prd`,
  `reviewer = superpowers`, the epic/PRD path, `deferMarker = true`.
- [x] 1.4 Write the **Phase-1-gates-Phase-2 gate**: Phase 2 only if Phase 1 `DONE` AND `ptp-codex-mode`
  permits; skip decision → green `PHASE 1 DONE — CODEX SKIPPED (mode=…)`; Phase 1 cap → STOP.
- [x] 1.5 Write **Phase 2 — Codex `kind = prd` loop**: invoke `ptp-review-loop` with `kind = prd`,
  `reviewer = codex`, `deferMarker = true`; fresh loop state (Phase 1 rejected set does not carry).
- [x] 1.6 Write the **single combined marker write** to `openspec/prds/reviews/<epic>-<slug>.json` per
  slice 1's marker protocol (`kind: "prd"`, `reviewers` = union of phases that ran,
  `terminalState`/`iterations` = last phase that ran, atomic write-temp-then-rename; no phase writes its
  own marker).
- [x] 1.7 Write the **combined summary + terminal states** (identical shape to `review-plan-full`) and
  the explicit **no `openspec validate`** divergence; iterate per epic for a multi-epic selector.

## 2. `/ptp:review-prd-full` command

- [x] 2.1 Create `commands/review-prd-full.md` (thin) mirroring `commands/review-plan-full.md`,
  retargeted to `kind = prd`, epic-scoped, no `openspec validate`.
- [x] 2.2 Write **Branch safety** (outer `ptp-branch-guard`) and **Preconditions** (resolve `codex.mode`
  per `ptp-codex-mode`, only `required` + `codex` missing STOPs; selector disambiguation STOP; PRD-file
  existence is NOT an outer abort).
- [x] 2.3 Write the `ptp-run-at-model` at `opus.high` wrapper (whole two-phase orchestration in one
  subagent, no phase-splitting/nesting guard) delegating to `ptp-review-prd-full`.
- [x] 2.4 Write the **Hard rules** (retargeted from `review-plan-full`: Phase-2-only-if-Phase-1-DONE,
  no `/ptp:apply`, no archive, no auto-commit, never fix unconfirmed, don't count manual-check/test-only,
  never regenerate the PRD via `/ptp:prd`, **no `openspec validate`**, Codex read-only over stdin only,
  cap per phase from `review.maxIterations`).

## 3. `ptp-prd-full` skill

- [x] 3.1 Create `skills/ptp-prd-full/SKILL.md` with front matter mirroring `ptp-brainstorm-full`
  (two-phase author→gate→review; epic-scoped; no `openspec validate`).
- [x] 3.2 Write **Inputs** (resolved epic + original selector, pre-resolved `codex.mode`) and the
  precondition note (branch guard / mode / epic pre-resolved by the outer session; do not redo).
- [x] 3.3 Write **Phase A — author**: `ptp-run-at-model` at `opus.high` runs `ptp-prd` over the epic;
  `/ptp:prd` terminal STOP/next-step suppressed; subagent branch guard is a no-op (no `ptp-branch-prep`).
- [x] 3.4 Write the **prd-gate**: read `openspec/prds/<epic>-<slug>.md`; present → Phase B; missing →
  STOP (do not invoke Phase B), recommend `/ptp:prd <epic>` then `/ptp:review-prd-full <epic>`.
- [x] 3.5 Write **Phase B — review**: `ptp-run-at-model` at `opus.high` runs `ptp-review-prd-full` over
  the epic with the pre-resolved `codex.mode`; relay its combined terminal state exactly.
- [x] 3.6 Write the **Terminal report** five-row table and the **Hard rules** (mirror
  `ptp-brainstorm-full`: outer-session branch safety; `codex.mode` pre-resolved; never re-resolve the
  epic; prd-gate blocks Phase B; never archive; never auto-commit; no `openspec validate`; relay
  terminal states accurately; one `ptp-run-at-model` call per phase). Multi-epic → author→gate→review
  per epic.

## 4. `/ptp:prd-full` command

- [x] 4.1 Create `commands/prd-full.md` (thin) mirroring `commands/brainstorm-full.md`, retargeted to
  the PRD pipeline (epic-selector input).
- [x] 4.2 Write the **outer preconditions in order**: (1) resolve `codex.mode` FIRST — `required` +
  `codex` missing → STOP before any work; (2) resolve the epic selector — empty/no active epic →
  nothing-to-do exit without cutting a branch; (3) run `ptp-branch-guard`.
- [x] 4.3 Write the delegation to `ptp-prd-full` (pass resolved epic, original selector, resolved
  `codex.mode`), the **model posture** (no effort gate; both phases `opus.high`; below-`opus.high` →
  reminder not stop), and the **Hard rules** (Codex per `codex.mode`; prd-gate blocks Phase B; never
  archive; never auto-commit; never re-confirm scope; no `openspec validate`; never re-resolve the epic).

## 5. Spec deltas

- [x] 5.1 Create `specs/review-prd/spec.md` (`## ADDED Requirements`) with four requirements:
  `review-prd-full` command, `ptp-review-prd-full` skill, `prd-full` command, `ptp-prd-full` skill.
  Each requirement has ≥1 `#### Scenario:` covering: Phase-1-gates-Phase-2 gate; the green mode-skip
  state; the single combined epic-scoped marker write; no `openspec validate`; the prd-gate STOP; and
  the `required` + `codex` missing STOP.

## 6. Docs + registration

- [x] 6.1 Update `README.md`: add `/ptp:review-prd-full` and `/ptp:prd-full` to the review/PRD-pipeline
  sections, add `ptp-review-prd-full` and `ptp-prd-full` to the Skills table, add a version-history row.
- [x] 6.2 Bump `version` in `.claude-plugin/plugin.json` (and `.claude-plugin/marketplace.json` if it
  carries a version) — no command/skill enumeration to update (auto-discovered).

## 7. Verification

- [x] 7.1 Run `npx -y openspec validate 0021_02_prd-full-orchestrators --strict` and confirm it passes.
- [x] 7.2 Cross-read check: `review-prd-full` drives `ptp-review-loop` `kind = prd` for both phases with
  `deferMarker = true` and writes exactly one combined marker to
  `openspec/prds/reviews/<epic>-<slug>.json`; neither orchestrator runs `openspec validate`; `prd-full`
  gates Phase B on the PRD file and STOPs on `required` + `codex` missing up front; terminal states
  match `review-plan-full` / `brainstorm-full`. Maps to the `## Success criteria` in `proposal.md`.
