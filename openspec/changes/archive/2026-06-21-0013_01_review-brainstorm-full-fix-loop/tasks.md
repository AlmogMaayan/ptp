# Tasks — review-brainstorm-full fix loop

Sequential, in dependency order. Each task is independently verifiable.

## 1. Add the `brainstorm` kind to `skills/ptp-review-loop/SKILL.md` (prerequisite — additive only)

- [x] 1.1 Front-matter `description`: change `kind∈{code,artifact}` to `kind∈{code,artifact,brainstorm}` (and any other inline enumeration of the two kinds in the description/purpose prose).
- [x] 1.2 Inputs table `kind` row: change values to `code \| artifact \| brainstorm`.
- [x] 1.3 Precondition bullets: add a `kind=brainstorm` bullet requiring `openspec/changes/<change-id>/` to exist (redirect to `/ptp:plan` if missing); note that the `brainstorm.md`-file existence is a Phase-1 Critical finding handled inside the review pass, NOT an abort precondition — mirroring `ptp-review-brainstorm`.
- [x] 1.4 Step (b) dispatch: add two rows — `superpowers/brainstorm` (run the `ptp-review-brainstorm` rubric inline over the located `brainstorm.md`) and `codex/brainstorm` (the `codex-review-plan.md` closed-book protocol retargeted to `brainstorm.md`, with **no** `openspec validate`: caller reads `brainstorm.md` + cited context, builds one self-contained prompt, pipes to `codex exec -s read-only` over stdin; Codex runs no commands).
- [x] 1.5 Step (g) fix pass: add a `kind=brainstorm` bullet — minimal targeted edits to `brainstorm.md`; **never** regenerate via `/ptp:brainstorm`; corrections only (add a missing option, expand a thin tradeoff, document a missing assumption), not re-fabrication.
- [x] 1.6 Step (h) verify: add a `kind=brainstorm` bullet — verification is **N/A** (no `openspec validate`; a brainstorm precedes any proposal/spec). Report `verify = N/A (brainstorm precedes any spec)` in `per_iteration_summary`.
- [x] 1.7 Stable-finding-key section: add a `brainstorm` note — reuse the `kind=artifact` key with `artifact_filename = "brainstorm.md"` (plus `section_heading`, `summary`).
- [x] 1.8 DONE terminal-state next-command list: add `kind=brainstorm → /ptp:plan <change-id>`.
- [x] 1.9 Verify additive invariant: re-read the `code` and `artifact` clauses in every edited location and confirm they are unchanged.

## 2. Rewrite `skills/ptp-review-brainstorm-full/SKILL.md` from report-only to a dual-phase fix loop

- [x] 2.1 Update the front-matter `description` from report-only ("runs each reviewer once, never loops, never hand-edits") to dual-phase fix-loop semantics (drives `ptp-review-loop(kind=brainstorm)`; Phase 2 gated on Phase 1 convergence; edits `brainstorm.md`; still no `openspec validate`, still no archive/commit).
- [x] 2.2 Delete the entire "## Resolved tension: report-only, NOT a fix loop" section.
- [x] 2.3 Replace the Phase 1 section with: invoke `ptp-review-loop(kind=brainstorm, reviewer=superpowers, change-id)`; the loop drives review→confirm→fix `brainstorm.md`→verify(N/A) to `DONE` or `ITERATION CAP REACHED`. Keep the deferral to `ptp-review-brainstorm` for the rubric (do not re-author the rubric).
- [x] 2.4 Replace the "Phase-1-gates-Phase-2 gate" with a convergence-based gate: Phase 2 starts only if Phase 1 terminates `DONE`; if Phase 1 terminates `ITERATION CAP REACHED`, STOP and do not start Phase 2 (mirroring `review-plan-full`).
- [x] 2.5 Reframe the missing-brainstorm case: a missing `brainstorm.md` is a Phase-1 Critical finding the loop cannot fix; Phase 1 terminates (iteration-cap backstop, not infinite) with an "author the brainstorm first" recommendation — stated explicitly. Remove its old framing as the report-only Phase-2-skip gate.
- [x] 2.6 Replace the Phase 2 section with: mode-gate per `ptp-codex-mode`; if Phase 1 `DONE` and mode permits, invoke `ptp-review-loop(kind=brainstorm, reviewer=codex, change-id)` with fresh loop state (Phase 1 `rejected_findings` do not carry over). Keep the closed-book / no-`openspec validate` mechanics and the non-silent `Codex phase skipped (mode=…)` line.
- [x] 2.7 Replace the combined-verdict/report section's terminal vocabulary with loop states: `BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `PHASE 2 ITERATION CAP REACHED`, `ITERATION CAP REACHED` (Phase 1 capped). Update next-command recommendations: `/ptp:plan <change-id>` on `BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED`; resolve remaining findings / re-run on a cap.
- [x] 2.8 Update the "## Hard rules": remove "read-only / edit nothing / no inline fix loop / run each reviewer once / no iteration cap / does not invoke ptp-review-loop / never hand-edit". Add fix-loop rules: edits `brainstorm.md` inline; never archive; never auto-commit; never regenerate via `/ptp:brainstorm` (targeted corrections only); never run `openspec validate`; Codex read-only over stdin only; iteration cap per phase from `review.maxIterations` (default 5); don't start Phase 2 unless Phase 1 `DONE`.

## 3. Update `commands/review-brainstorm-full.md` to fix-loop semantics

- [x] 3.1 Update the front-matter `description` from "report-only … no inline fixing, no openspec validate, no branch guard, edits nothing" to the inline-fix loop (dual-reviewer inline-fix brainstorm loop; Phase 2 gated on Phase 1 convergence; edits `brainstorm.md`; still no `openspec validate`).
- [x] 3.2 Add a "## Branch safety (first step)" section with the `ptp-branch-guard` preamble (mirroring `review-plan-full.md`): check HEAD; if `master`, derive `ptp/<change-id>` and launch `ptp-branch-prep` before any write; on a feature branch it is a no-op. Defer the full rule to the `ptp-branch-guard` skill.
- [x] 3.3 Add `openspec/changes/<change-id>/` existence to the outer Preconditions (STOP → `/ptp:plan` if missing). Keep the `codex.mode` resolution and the `required`+`codex`-missing outer STOP.
- [x] 3.4 Rewrite the body prose: remove the two "deliberate report-only difference" bullets and the "read-only — runs no branch guard" paragraph; describe the two-phase loop with the convergence gate, still running at `opus.high` via `ptp-run-at-model`.
- [x] 3.5 Rewrite the "## Hard rules": remove read-only / no-branch-guard / no-fix-loop / never-hand-edit rules. Add fix-loop rules mirroring `review-plan-full.md` (don't start Phase 2 unless Phase 1 `DONE`; never archive; never auto-commit; never regenerate via `/ptp:brainstorm`; Codex read-only over stdin) PLUS the brainstorm-specific divergence: **no** `openspec validate`. Update next-command recommendations to the loop terminal states.

## 4. Spec deltas

- [x] 4.1 `specs/review-brainstorm/spec.md` — MODIFIED Requirement for the `/ptp:review-brainstorm-full` **command**: from "Read-only dual-reviewer brainstorm-review command" to a write-capable inline-fix loop command (runs `ptp-branch-guard`; edits `brainstorm.md`; Phase 2 gated on Phase 1 convergence; still no `openspec validate`), with updated scenarios.
- [x] 4.2 `specs/review-brainstorm/spec.md` — MODIFIED Requirement for the `ptp-review-brainstorm-full` **skill**: from report-only to driving `ptp-review-loop(kind=brainstorm)` in both phases with a convergence-based gate and loop terminal vocabulary, with updated scenarios (including missing-brainstorm-is-an-unfixable-Critical and Phase-1-cap-stops-Phase-2).
- [x] 4.3 `specs/review-loop/spec.md` — ADDED Requirement describing the `brainstorm` kind: dispatch (superpowers + codex), fix `brainstorm.md` (never regenerate), verify N/A (no `openspec validate`), artifact-style stable key on `brainstorm.md`, with scenarios.

## 5. Verification

- [x] 5.1 Run `npx -y openspec validate 0013_01_review-brainstorm-full-fix-loop --strict` and fix any errors without changing direction.
- [x] 5.2 Cross-read the three markdown files: confirm no residual "report-only" / "read-only" / "runs each reviewer once" / "never hand-edit" wording in the `-full` skill or command; confirm the three agree on terminal vocabulary, the branch guard, and the no-`openspec validate` divergence.
- [x] 5.3 Confirm the `code`/`artifact` clauses in `ptp-review-loop` are unchanged (additive invariant) by re-reading each edited location.
- [x] 5.4 Confirm the single-reviewer `/ptp:review-brainstorm` command, `ptp-review-brainstorm` skill, and their spec requirements are untouched (this change targets only the `-full` variant).
- [x] 5.5 Confirm all success criteria in `proposal.md` are satisfied.
