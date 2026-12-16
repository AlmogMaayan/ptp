# Proposal — convert /ptp:review-brainstorm-full from report-only to an inline-fix convergence loop

## Why

`/ptp:review-brainstorm-full` is the only `-full` reviewer in the ptp pipeline that is **report-only**: it runs each reviewer once and tells the user to hand-revise, while its siblings `/ptp:review-full` (code) and `/ptp:review-plan-full` (artifacts) are inline-fix convergence loops. The user wants the `-full` suffix to mean "dual-reviewer inline-fix loop" at every pipeline stage (brainstorm, artifact, code), making brainstorm review symmetric with `review-plan-full`.

## What Changes

- **BREAKING** `/ptp:review-brainstorm-full` becomes write-capable: it now **edits `brainstorm.md`** inline to fix confirmed findings, converging to zero confirmed findings or an iteration cap, instead of reporting findings for manual revision.
- `skills/ptp-review-loop/SKILL.md` gains a `brainstorm` kind (`kind∈{code,artifact,brainstorm}`): two dispatch entries, a fix-pass directive, a verify=N/A note (no `openspec validate`), and a `brainstorm.md` stable key.
- `skills/ptp-review-brainstorm-full/SKILL.md` is rewritten from report-only to a dual-phase fix loop driving `ptp-review-loop(kind=brainstorm)` — Phase 1 Superpowers, Phase 2 Codex gated on Phase 1 convergence — with `DONE` / `ITERATION CAP REACHED` terminal vocabulary.
- `commands/review-brainstorm-full.md` adds the `ptp-branch-guard` preamble, drops the read-only constraint, and updates its description and hard rules to fix-loop semantics.
- The single-reviewer `/ptp:review-brainstorm` (and `ptp-review-brainstorm` skill) stays **report-only and unchanged**.

## Context

`/ptp:review-brainstorm-full` shipped in epic `0012_01` as a deliberately report-only dual-reviewer command. Its skill (`skills/ptp-review-brainstorm-full/SKILL.md`) carries a "Resolved tension: report-only, NOT a fix loop" section documenting that choice; the command (`commands/review-brainstorm-full.md`) declares itself "read-only — runs no branch guard." Both `/ptp:review-full` and `/ptp:review-plan-full` (`commands/review-plan-full.md`) instead drive the shared `ptp-review-loop` skill (`skills/ptp-review-loop/SKILL.md`) as a two-phase fix loop: Phase 1 Superpowers to convergence, then Phase 2 Codex (gated on Phase 1 reaching `DONE`), editing the reviewed file each iteration until zero confirmed findings or `review.maxIterations` (default 5).

The gap: `ptp-review-loop` only supports `kind∈{code,artifact}` — there is no `brainstorm` kind — so the brainstorm `-full` skill cannot drive the loop until one is added. The behavioral contract for the current report-only flow is spec'd in `openspec/specs/review-brainstorm/spec.md` (two requirements: the command and the skill) and the loop in `openspec/specs/review-loop/spec.md`.

This change converts the brainstorm `-full` command + skill to the loop pattern and adds the prerequisite `brainstorm` kind to `ptp-review-loop`, so the `-full` suffix is consistent across all three pipeline stages.

## Goals

- `ptp-review-loop` accepts `kind=brainstorm` and, for it, dispatches Superpowers/Codex brainstorm review, fixes confirmed findings by editing `brainstorm.md` (never regenerating via `/ptp:brainstorm`), runs **no** `openspec validate` as verification (reports verify=N/A), and uses an artifact-style stable key keyed on `brainstorm.md`.
- `/ptp:review-brainstorm-full <change-id>` runs Phase 1 `ptp-review-loop(kind=brainstorm, reviewer=superpowers)` to convergence, then — only if Phase 1 reaches `DONE` and `codex.mode` permits — Phase 2 `ptp-review-loop(kind=brainstorm, reviewer=codex)`, editing `brainstorm.md` inline each iteration.
- The command runs the `ptp-branch-guard` preamble before any edit (no-op on a feature branch; cuts a branch off master otherwise) and is no longer declared read-only.
- Terminal states use the loop vocabulary: `BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `ITERATION CAP REACHED` / `PHASE 2 ITERATION CAP REACHED`.
- The single-reviewer `/ptp:review-brainstorm` stays report-only and its spec requirements are untouched.
- `npx -y openspec validate 0013_01_review-brainstorm-full-fix-loop --strict` passes.

## Non-goals

- **Not** converting the single-reviewer `/ptp:review-brainstorm` (or `ptp-review-brainstorm` skill) to a fix loop — it stays report-only.
- **Not** adding standalone `review-brainstorm-loop` / `codex-review-brainstorm-loop` commands (analysis Option B / brainstorm Option C). Possible follow-on, not this change.
- **Not** changing the brainstorm-quality *rubric* (the criteria that detect findings). Only what happens to findings (fix-loop vs. report) changes; the rubric stays in `ptp-review-brainstorm`.
- **Not** adding an `openspec validate` step to brainstorm review — a brainstorm precedes any proposal/spec, so there is nothing to validate; verify stays N/A.

## Alternatives considered

- **Option A — one coherent unit, all three files (CHOSEN).** Land the `ptp-review-loop` `brainstorm` kind, the `-full` skill rewrite, and the command update together. Risk low (three prompt-markdown files, one feature); effort low–moderate; reversibility high (one commit); blast radius limited because the `ptp-review-loop` change is purely additive (a new kind leaves `code`/`artifact` callers untouched). Wins because the three files are co-designed and tightly coupled: the `brainstorm` kind's shape is dictated by what the `-full` skill needs, and the command-backed-by-a-skill pair must stay self-consistent — splitting would ship a self-contradictory or value-less intermediate state.
- **Option B — two slices (loop kind first, then skill+command).** Rejected: slice 1 alone delivers nothing a user can run (a dispatch row with no caller), so it is not independently shippable in the sense that matters; the split's overhead (two proposals/plans/reviews) exceeds any isolation benefit. YAGNI.
- **Option C — full symmetry, also add standalone loop commands.** Rejected as out of scope: not required by the request; adds two new commands + files. Clean follow-on once the `brainstorm` kind exists.

## Design

**`ptp-review-loop` `brainstorm` kind (additive).** Generalize the skill from `kind∈{code,artifact}` to `kind∈{code,artifact,brainstorm}`:
- *Dispatch (step b):* add `superpowers/brainstorm` — run the `ptp-review-brainstorm` rubric inline over the located `brainstorm.md`; and `codex/brainstorm` — the `codex-review-plan.md` closed-book protocol retargeted to `brainstorm.md` with **no** `openspec validate` (the caller reads `brainstorm.md` + cited context, builds one self-contained prompt, pipes to `codex exec -s read-only` over stdin).
- *Precondition:* `kind=brainstorm` → caller verifies the change folder exists; the brainstorm-file existence itself is a Phase-1 Critical finding handled inside the review pass (not an abort), mirroring `ptp-review-brainstorm`.
- *Fix pass (step g):* `kind=brainstorm` → minimal targeted edits to `brainstorm.md`; **never** regenerate via `/ptp:brainstorm`; corrections only (add a missing option, expand a thin tradeoff, document a missing assumption).
- *Verify (step h):* `kind=brainstorm` → **N/A** — no `openspec validate` (a brainstorm precedes any proposal/spec). Report `verify = N/A (brainstorm precedes any spec)` in `per_iteration_summary`.
- *Stable key:* `kind=brainstorm` reuses the artifact-style key with `artifact_filename = "brainstorm.md"`, `section_heading`, `summary`.
- *Terminal-state next-commands:* `kind=brainstorm` `DONE` → recommend `/ptp:plan <change-id>`.

**`ptp-review-brainstorm-full` skill (rewrite).** Replace the "Resolved tension: report-only" section and report-only methodology with:
- *Phase 1* — invoke `ptp-review-loop(kind=brainstorm, reviewer=superpowers, change-id)`. The loop drives review→confirm→fix `brainstorm.md`→verify(N/A) to `DONE` or `ITERATION CAP REACHED`.
- *Gate* — if Phase 1 terminates `ITERATION CAP REACHED`, STOP; do not start Phase 2 (convergence-based, mirroring `review-plan-full`). A missing brainstorm surfaces as a Phase-1 Critical finding the loop cannot fix, terminating with a "author/revise the brainstorm" recommendation.
- *Phase 2* — mode-gate per `ptp-codex-mode`; if Phase 1 `DONE` and mode permits, invoke `ptp-review-loop(kind=brainstorm, reviewer=codex, change-id)` with fresh loop state.
- *Combined summary* — `BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `PHASE 2 ITERATION CAP REACHED`, or `ITERATION CAP REACHED` (Phase 1 capped). Keep the `Codex phase skipped (mode=…)` non-silent line.
- *Hard rules* — now edits `brainstorm.md` inline, but still: never archive, never commit, never regenerate via `/ptp:brainstorm`, never run `openspec validate`, Codex read-only over stdin only.

**`review-brainstorm-full` command (update).** Add the `ptp-branch-guard` preamble as the first write-affecting step (no-op on a feature branch; the minimal `ptp-branch-prep` workflow off master). Remove the "read-only / no branch guard" prose and hard rules. Keep the `ptp-run-at-model` opus.high wrapper and `ptp-codex-mode` gating (including the `required`+missing outer STOP). Update the front-matter `description`, the prose, and the next-command recommendations to the loop terminal states. The change-folder existence check becomes an outer abort precondition (the loop needs `openspec/changes/<change-id>/`), matching `review-plan-full`.

## Risks & edge cases

- **Additive `ptp-review-loop` regression risk.** The new `brainstorm` kind must not alter `code`/`artifact` dispatch, verify, or stable-key behavior. Mitigation: all `brainstorm` clauses are added alongside existing ones (new rows / new bullets), never replacing them; the verification task re-reads the `code`/`artifact` clauses to confirm they are unchanged.
- **Missing brainstorm under a fix loop.** A `brainstorm.md` that does not exist is a Critical finding the loop cannot fix (nothing to edit, nothing to validate). Handled by terminating Phase 1 with the open Critical finding and an "author the brainstorm first" recommendation — it does not loop forever (the finding is unfixable and convergence to zero is impossible, so the iteration cap is the backstop). Documented in the skill and a spec scenario.
- **Branch guard on master.** Because the command is now write-capable, running it on `master` must cut a feature branch first via `ptp-branch-prep`. On a feature branch it is a no-op. Covered by the `ptp-branch-guard` skill (unchanged) and a spec scenario.
- **Fix-pass quality.** Inline targeted edits to `brainstorm.md` may be patchier than a full `/ptp:brainstorm` regeneration — the user accepted this tradeoff by requesting the fix-loop pattern. The fix-pass directive constrains edits to corrections (never re-fabrication), mirroring `kind=artifact`.
- **Codex independence.** Phase 2 starts with fresh loop state; Phase 1 `rejected_findings` do not carry into Phase 2 — same rule as `review-plan-full`.

## Impact

- **Affected spec capabilities:**
  - `openspec/specs/review-brainstorm/spec.md` — two requirements MODIFIED (the `/ptp:review-brainstorm-full` command requirement and the `ptp-review-brainstorm-full` skill requirement) from report-only to dual-phase fix-loop semantics. The single-reviewer `/ptp:review-brainstorm` requirements are untouched.
  - `openspec/specs/review-loop/spec.md` — one requirement ADDED describing the `brainstorm` kind's loop semantics.
- **Backwards-compatibility:** N/A — pre-production developer tooling (a prompt-only plugin). The behavioral change to `/ptp:review-brainstorm-full` is intentional.
- **Telemetry / docs / migration:** None. No persisted state, no migration. The command's own markdown is its documentation.

## Success criteria

- `skills/ptp-review-loop/SKILL.md` documents `kind∈{code,artifact,brainstorm}` with a `brainstorm` dispatch (superpowers + codex), a `brainstorm` fix-pass directive (edit `brainstorm.md`, never regenerate), verify=N/A for `brainstorm`, and a `brainstorm.md`-keyed stable key — and the `code`/`artifact` clauses are unchanged.
- `skills/ptp-review-brainstorm-full/SKILL.md` no longer contains the "Resolved tension: report-only" section or any "report-only / runs each reviewer once / never edits the brainstorm" assertion; it drives `ptp-review-loop(kind=brainstorm)` in both phases with a convergence-based Phase-1-gates-Phase-2 gate and loop terminal vocabulary.
- `commands/review-brainstorm-full.md` runs the `ptp-branch-guard` preamble, contains no "read-only / no branch guard" claim, and its description + hard rules reflect fix-loop semantics.
- The single-reviewer `/ptp:review-brainstorm` command, skill, and spec requirements remain report-only and unchanged.
- `npx -y openspec validate 0013_01_review-brainstorm-full-fix-loop --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0013_01_review-brainstorm-full-fix-loop\brainstorm.md` (brainstorm source)
- `E:\git\AlmogMaayan\ptp\openspec\changes\0013_01_review-brainstorm-full-fix-loop\analysis.md` (read-only diagnostic that motivated the change)
