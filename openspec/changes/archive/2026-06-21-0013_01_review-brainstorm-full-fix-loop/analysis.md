# Analysis — review-brainstorm-full is report-only instead of an inline-fix convergence loop

> Date: 2026-06-21 — read-only diagnostic, not a change.

## Subject

`/ptp:review-brainstorm-full` was shipped as a **report-only** dual-reviewer command: each reviewer runs once, findings are listed, and the user must manually re-run `/ptp:brainstorm` to apply revisions. It should instead follow the same pattern as `/ptp:review-plan-full` — a **dual-reviewer inline-fix convergence loop** (Phase 1: Superpowers loop → Phase 2: Codex loop, Phase 2 gated on Phase 1 convergence, inline edits to `brainstorm.md` on each confirmed finding, iteration cap per phase).

## Summary / TL;DR

The report-only behavior was an **intentional design decision** documented in the skill's "Resolved tension" section, not a bug. The rationale — that brainstorm revisions should go through the generative `/ptp:brainstorm` step rather than inline mechanical patching — has been superseded by the user's stated preference for the `-full` pattern to be consistent across all stages. Changing it to a fix loop requires: (1) adding a `brainstorm` kind to `ptp-review-loop`, (2) rewriting the `ptp-review-brainstorm-full` skill from report-only to loop-based, and (3) updating the command to add branch guard and remove the read-only constraints.

## What was observed

When a user runs `/ptp:review-brainstorm-full <change-id>`, the command:
- Runs the Superpowers rubric once over `brainstorm.md` → reports PASS/WARN/FAIL
- Runs Codex closed-book once over `brainstorm.md` → reports PASS/WARN/FAIL
- Emits a combined verdict (`BOTH REVIEWERS PASS` / `REVIEW FINDINGS — REVISE BRAINSTORM` / `PHASE 1 DONE — CODEX SKIPPED`)
- **Never edits `brainstorm.md`**; on non-PASS, tells the user to re-run `/ptp:brainstorm`

By contrast, `/ptp:review-plan-full` drives `ptp-review-loop(kind=artifact)` in both phases: it loops review→confirm→fix→re-review until zero confirmed findings or the iteration cap, writing inline edits each iteration.

## Investigation

### Source of the report-only decision

`skills/ptp-review-brainstorm-full/SKILL.md:23–42` contains a section titled **"Resolved tension: report-only, NOT a fix loop"** that explicitly documents the choice:

> "This skill resolves that tension in favor of **report-only**, to stay internally consistent with the shipped `/ptp:review-brainstorm`. It runs each reviewer once and emits a combined verdict — it does not loop, does not count findings to zero, and does not edit the brainstorm."

The documented rationale was: "on a non-pass it tells the user to re-run `/ptp:brainstorm`" — the generative author step was intended as the revision channel.

### What review-plan-full does differently

`commands/review-plan-full.md:43–66` shows Phase 1 invoking `ptp-review-loop` with `kind=artifact, reviewer=superpowers` and Phase 2 with `kind=artifact, reviewer=codex`. The loop (defined in `skills/ptp-review-loop/SKILL.md`) drives the full review→confirm→fix→verify cycle.

### What ptp-review-loop currently supports

`skills/ptp-review-loop/SKILL.md:3` (skill description) states: `kind∈{code,artifact}`. There is no `brainstorm` kind. The skill's dispatch table (`SKILL.md:82–85`) covers:
- `superpowers/code` — `superpowers:requesting-code-review`
- `codex/code` — `codex-review.md` closed-book protocol
- `superpowers/artifact` — `review-plan.md` rubric inline
- `codex/artifact` — `codex-review-plan.md` closed-book protocol

A `brainstorm` kind would need new entries for all four dispatch combinations plus a different verify step (no `openspec validate` — a brainstorm precedes any proposal/spec) and a different fix-pass directive (`brainstorm.md` targeted edits, never regenerate via `/ptp:brainstorm`).

### Branch guard gap

`commands/review-brainstorm-full.md:32–34` states: "This command is read-only — it runs no branch guard." Converting to a fix loop makes it write-capable; branch guard must be added.

### Phase-1-gates-Phase-2 gate change

The current skill (`SKILL.md:73–89`) gates Phase 2 on "was a brainstorm located" (not on convergence). The fix-loop variant must gate Phase 2 on Phase 1 reaching `DONE` (zero confirmed findings), mirroring `review-plan-full.md:53` ("If Phase 1 terminates with `ITERATION CAP REACHED`, STOP here").

### Verify step for brainstorm kind

`ptp-review-loop/SKILL.md:126–130` (step h) runs `npx -y openspec validate <change-id> --strict` for `kind=artifact`. For `kind=brainstorm`, there is nothing to validate — a brainstorm precedes any proposal/spec. The verify step must be defined as N/A and reported as such in `per_iteration_summary`.

### Stable key for brainstorm kind

`ptp-review-loop/SKILL.md:144–156` defines stable keys for `kind=code` (path+line_range_bucket+severity+summary) and `kind=artifact` (artifact_filename+section_heading+summary). For `kind=brainstorm`, the artifact is always `brainstorm.md`; the appropriate key mirrors `kind=artifact` with `artifact_filename = "brainstorm.md"`.

### Scope of changes required

Three files need updating:

| File | Change |
|------|--------|
| `skills/ptp-review-loop/SKILL.md` | Add `brainstorm` kind: two dispatch entries (superpowers/brainstorm, codex/brainstorm), fix-pass directive, verify=N/A, stable key = artifact-style on brainstorm.md |
| `skills/ptp-review-brainstorm-full/SKILL.md` | Replace report-only methodology with `ptp-review-loop(kind=brainstorm)` invocations; update Phase-1-gates-Phase-2 gate to convergence-based; update terminal states to DONE/ITERATION CAP REACHED vocabulary; remove "Resolved tension" section; update hard rules |
| `commands/review-brainstorm-full.md` | Add branch guard preamble; remove read-only constraint; update description and hard rules to match fix-loop semantics |

The single-reviewer sibling `/ptp:review-brainstorm` (and its skill `ptp-review-brainstorm`) is out of scope — the user's request targets only the `-full` variant.

## Findings / Root cause

**Root cause:** The report-only behavior was an intentional design decision made when `0012_01_review-brainstorm-full` was shipped, premised on the view that brainstorm revisions should go through the generative `/ptp:brainstorm` step. The user's preference is that the `-full` suffix should consistently mean "inline-fix convergence loop" at all pipeline stages (brainstorm, artifact, code), making `review-brainstorm-full` symmetric with `review-plan-full`.

**Technical blocker:** `ptp-review-loop` has no `brainstorm` kind, so the loop cannot be invoked until one is added.

**Complexity:** The change is moderate — additive in the loop skill, rewrite of the `-full` skill, targeted update to the command. No behavioral change to any other command is needed.

## Confidence & open questions

**Confidence: High** — all relevant files were read; the root cause is clearly the documented intentional decision; the gap in `ptp-review-loop` (no `brainstorm` kind) is directly observable.

**Open questions:**

1. **Fix-pass quality concern:** Inline targeted edits to `brainstorm.md` (e.g. "add a missing option", "expand thin tradeoffs") may produce patchier results than a full `/ptp:brainstorm` regeneration at opus.high. The user has accepted this tradeoff by requesting the fix-loop pattern; documenting it in the skill's "Deliberate difference" note would be prudent.
2. **Single-reviewer loop commands:** Should standalone `review-brainstorm-loop` and `codex-review-brainstorm-loop` commands exist (mirroring `review-plan-loop` / `codex-review-plan-loop`)? Not required for this change, but may be wanted for consistency.
3. **`/ptp:review-brainstorm` (single-reviewer):** Remains report-only. If the user wants that command to also become a fix loop, it would be a separate change.

## Implications / options

**Option A — Minimal: convert `-full` only, add `brainstorm` kind to loop**
Touch the three files identified above. This is what the user requested. Estimated scope: three file rewrites, no new commands.

**Option B — Full symmetry: also add `review-brainstorm-loop` / `codex-review-brainstorm-loop` commands**
Mirror the `review-plan-loop` / `codex-review-plan-loop` standalone commands for per-phase brainstorm loops. Adds two new commands and two new command files. More consistent but not strictly required.

The analysis recommends Option A as the minimal correct change; Option B can be a follow-on.

## Recommended next step

`/ptp:plan 0013_01_review-brainstorm-full-fix-loop` — produce proposal/design/tasks/spec-delta artifacts for converting `review-brainstorm-full` from report-only to an inline-fix convergence loop (Option A).
