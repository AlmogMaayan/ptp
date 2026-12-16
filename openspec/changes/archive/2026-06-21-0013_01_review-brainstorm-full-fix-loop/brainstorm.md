# Brainstorm — convert /ptp:review-brainstorm-full from report-only to an inline-fix convergence loop

> Date: 2026-06-21 — autonomous brainstorm (run inline from /ptp:plan). No clarifying questions were asked; assumptions are documented below. Source thinking: co-located `analysis.md`.

## Problem

`/ptp:review-brainstorm-full` shipped (epic `0012_01`) as a **report-only** dual-reviewer command: each reviewer (Superpowers, then Codex) runs **once** over `brainstorm.md`, findings are listed, a combined verdict is emitted, and on a non-pass the user is told to re-run `/ptp:brainstorm` by hand. Every other `-full` reviewer in the pipeline — `/ptp:review-full` (code) and `/ptp:review-plan-full` (artifacts) — is instead an **inline-fix convergence loop**: it drives `ptp-review-loop` (Phase 1 Superpowers → Phase 2 Codex, Phase 2 gated on Phase 1 convergence) with a fix pass and an iteration cap, editing the reviewed file each iteration until zero confirmed findings or the cap is hit.

The user wants the `-full` suffix to mean the same thing at **every** pipeline stage (brainstorm, artifact, code). So `review-brainstorm-full` must become symmetric with `review-plan-full`: a dual-reviewer inline-fix loop over `brainstorm.md`.

## Assumptions

- **A1** — "Independently-shippable" for a prompt-only plugin means each landing leaves the repo internally self-consistent (no command claiming behavior its skill does not deliver). There is no compiled artifact or test suite gating a ship.
- **A2** — The single-reviewer sibling `/ptp:review-brainstorm` (and its skill `ptp-review-brainstorm`) stays **report-only** and **out of scope**. Only the `-full` variant converts. (The analysis flagged this; the user's request targets `-full`.)
- **A3** — No new standalone `review-brainstorm-loop` / `codex-review-brainstorm-loop` commands are added (analysis Option B). That is a possible follow-on, not this change.
- **A4** — The Phase 1 / Phase 2 review *rubric* (the brainstorm-quality criteria: ≥2 options with the four tradeoff axes + spec-interaction, recommendation with rationale, assumptions, scope/blast-radius, usable handoff) is unchanged and continues to live in the existing `ptp-review-brainstorm` skill. This change alters *what happens to findings* (fix-loop instead of report), not *how findings are detected*.
- **A5** — `brainstorm` kind reuses the `kind=artifact` machinery wherever it already fits (stable key, fix-pass "minimal targeted edits, never regenerate"), diverging only where a brainstorm genuinely differs (verify=N/A: no `openspec validate`, because a brainstorm precedes any proposal/spec).

## Scope — three tightly-coupled files

| File | Change |
|------|--------|
| `skills/ptp-review-loop/SKILL.md` | **Add a `brainstorm` kind.** Two dispatch entries (`superpowers/brainstorm`, `codex/brainstorm`); fix-pass directive (minimal targeted edits to `brainstorm.md`, **never** regenerate via `/ptp:brainstorm`); verify = **N/A** (no `openspec validate` — nothing to validate yet) reported as such in `per_iteration_summary`; stable key = artifact-style with `artifact_filename = "brainstorm.md"`. Also generalize the description, the precondition table, the verify step, and terminal-state next-commands to admit `kind∈{code,artifact,brainstorm}`. |
| `skills/ptp-review-brainstorm-full/SKILL.md` | **Rewrite report-only → dual-phase fix loop.** Replace the "Resolved tension: report-only" section and the report-only methodology with `ptp-review-loop(kind=brainstorm, reviewer=superpowers)` for Phase 1 and `ptp-review-loop(kind=brainstorm, reviewer=codex)` for Phase 2; change the Phase-1-gates-Phase-2 gate from "was a brainstorm located" to **convergence-based** (Phase 2 starts only if Phase 1 terminates `DONE`); adopt `DONE` / `ITERATION CAP REACHED` / `PHASE 2 ITERATION CAP REACHED` / `PHASE 1 DONE — CODEX SKIPPED (mode=…)` terminal vocabulary; update hard rules to fix-loop semantics (it now edits `brainstorm.md`, but still never archives, never commits, never regenerates via `/ptp:brainstorm`, still no `openspec validate`). |
| `commands/review-brainstorm-full.md` | **Make write-capable.** Add the `ptp-branch-guard` preamble as the first write-affecting step (no-op on a feature branch; cuts a branch off master if needed); remove the "read-only, runs no branch guard" constraint; update the front-matter `description`, the prose, and the hard rules from report-only to fix-loop semantics; keep the `ptp-run-at-model` opus.high wrapper and the `ptp-codex-mode` gating; update next-command recommendations to the loop terminal states. |

The "missing brainstorm" case (no `brainstorm.md` located) remains a Phase-1 Critical finding handled inside the loop's review pass (it has nothing to fix and nothing to validate), terminating with a "revise/author the brainstorm" recommendation — it is no longer a special Phase-2-skip gate, because the gate is now convergence-based.

## Options considered

### Option A — One coherent unit (all three files in a single change) — CHOSEN

Land all three file edits together as `0013_01_review-brainstorm-full-fix-loop`.

- **Risk:** Low. Three prompt-markdown files, one feature, no code/tests.
- **Effort:** Low–moderate (one additive loop-kind, one skill rewrite, one command update).
- **Reversibility:** High (revert one commit).
- **Blast radius:** `ptp-review-loop` is shared by four other loop commands — but the change to it is **purely additive** (a new kind), so existing `code`/`artifact` callers are untouched.
- **Why it wins:** The three files are tightly coupled. The `brainstorm` kind's exact shape (verify=N/A, stable-key-on-brainstorm.md, fix-pass-never-regenerate) is dictated by what the `-full` skill needs; they are co-designed. The skill + command are a documented command-backed-by-a-skill pair that must stay self-consistent. Splitting would ship an intermediate state that either contradicts itself or delivers zero user-facing value (a dispatch row no command uses).

### Option B — Two slices: (1) add `brainstorm` kind to `ptp-review-loop`; (2) convert skill + command — REJECTED

- **Risk:** Low, but introduces cross-slice interface-guessing for no benefit.
- **Why rejected:** Slice 1 alone delivers nothing a user can run (a dispatch row with no caller) — not "independently shippable" in the sense that matters (A1). The only consumer is slice 2, in the same request. The split's overhead (two proposals, two plans, two reviews, cross-reference bookkeeping) exceeds any isolation benefit. YAGNI.

### Option C — Full symmetry: also add standalone `review-brainstorm-loop` / `codex-review-brainstorm-loop` commands (analysis Option B) — REJECTED (out of scope)

- **Why rejected:** Not required by the request (A3). Adds two new commands + two new files. A clean follow-on once the `brainstorm` kind exists, but gold-plating here.

## Recommendation

**Option A** — single coherent change touching all three files. The `brainstorm` kind addition to `ptp-review-loop` is additive (does not disturb `code`/`artifact` callers); the `-full` skill and command convert together so the repo never sits in a self-contradictory half-converted state. The single-reviewer `/ptp:review-brainstorm` stays report-only and untouched.

## Spec interaction

ptp **does** maintain OpenSpec `specs/` for its own command/skill behavior (verified: `openspec list --specs` shows `review-loop`, `review-brainstorm`, etc.). The current report-only contract is spec'd in:

- `openspec/specs/review-brainstorm/spec.md` — two requirements describe `/ptp:review-brainstorm-full`: **"Read-only dual-reviewer brainstorm-review command"** and **"Shared ptp-review-brainstorm-full methodology skill"**. Both assert the report-only / no-fix-loop / no-branch-guard / no-`ptp-review-loop` contract that this change reverses.
- `openspec/specs/review-loop/spec.md` — one requirement (iteration-cap resolution). The `kind` enumeration is not separately spec'd, so adding a `brainstorm` kind is an **ADDED Requirement** describing the new kind's loop semantics (verify=N/A, fix `brainstorm.md`, stable key).

A spec-delta is therefore **required**, not optional. It MODIFIES the two `review-brainstorm`-capability requirements (command + skill) from report-only to dual-phase fix-loop semantics, and ADDS one `review-loop` requirement for the `brainstorm` kind. The single-reviewer `/ptp:review-brainstorm` requirements are untouched (A2).

## Handoff to /ptp:plan

Translate this into `proposal.md` / `design.md` / `tasks.md` plus spec deltas under `specs/review-brainstorm/spec.md` (MODIFIED ×2) and `specs/review-loop/spec.md` (ADDED ×1). Tasks are sequential per file in dependency order: (1) `ptp-review-loop` `brainstorm` kind first (prerequisite), (2) `ptp-review-brainstorm-full` skill rewrite, (3) `review-brainstorm-full` command, (4) spec deltas, (5) verification pass reading all three markdown files for cross-consistency + `openspec validate --strict`.
