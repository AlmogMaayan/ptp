# Design — review-brainstorm-full fix loop

This is a prompt-engineering change to three markdown files (one shared skill, one methodology skill, one command) plus the spec deltas that codify their contract. No source code, no runtime. The "substance" is the exact wording that keeps the three files self-consistent and the loop semantics correct.

## Component map

```
commands/review-brainstorm-full.md          (thin front door — write-capable now)
        │  invokes (at opus.high via ptp-run-at-model)
        ▼
skills/ptp-review-brainstorm-full/SKILL.md   (dual-phase orchestrator)
        │  Phase 1: ptp-review-loop(kind=brainstorm, reviewer=superpowers)
        │  Phase 2: ptp-review-loop(kind=brainstorm, reviewer=codex)  [gated on Phase 1 DONE]
        ▼
skills/ptp-review-loop/SKILL.md              (shared loop — gains `brainstorm` kind)
        │  step b dispatch:  superpowers/brainstorm | codex/brainstorm
        │  step g fix pass:  edit brainstorm.md (never regenerate)
        │  step h verify:    N/A (no openspec validate)
        │  stable key:       artifact-style, artifact_filename = "brainstorm.md"
        ▼
   brainstorm.md  (the file being reviewed AND fixed in place)
```

This mirrors the `review-plan-full.md → ptp-review-plan-full → ptp-review-loop(kind=artifact)` chain exactly — this change's `review-brainstorm-full.md → ptp-review-brainstorm-full → ptp-review-loop(kind=brainstorm)` is the same shape. The only structural novelty is the third `kind`.

## Dependency order (drives tasks.md)

1. **`ptp-review-loop` `brainstorm` kind** must exist first — it is the prerequisite both downstream files invoke. Purely additive: every `brainstorm` clause is added next to the existing `code`/`artifact` clauses, never replacing them.
2. **`ptp-review-brainstorm-full` skill** rewrite — depends on (1) existing so its `ptp-review-loop(kind=brainstorm)` invocations resolve.
3. **`review-brainstorm-full` command** update — depends on (2) so its prose/hard-rules match the skill.
4. **Spec deltas** — codify the new contract (MODIFIED ×2 + ADDED ×1).
5. **Verification** — read all three markdown files for cross-consistency; `openspec validate --strict`.

## ptp-review-loop edits (the delicate one — keep additive)

The current skill enumerates `kind` in eight places. Each gets a `brainstorm` clause **added**:

| Location | Current | Add for `brainstorm` |
|----------|---------|----------------------|
| front-matter `description` | `kind∈{code,artifact}` | `kind∈{code,artifact,brainstorm}` |
| Inputs table `kind` row | `code \| artifact` | `code \| artifact \| brainstorm` |
| Precondition bullets | `kind=code` / `kind=artifact` need change folder | add `kind=brainstorm` needs change folder; brainstorm-file existence is a Phase-1 finding, not an abort |
| step (b) dispatch | 4 rows | add `superpowers/brainstorm` (run `ptp-review-brainstorm` rubric inline over `brainstorm.md`) + `codex/brainstorm` (`codex-review-plan.md` closed-book retargeted to `brainstorm.md`, **no** `openspec validate`) |
| step (g) fix pass | `kind=code` / `kind=artifact` | add `kind=brainstorm` → minimal targeted edits to `brainstorm.md`; never regenerate via `/ptp:brainstorm` |
| step (h) verify | `kind=code` tests; `kind=artifact` validate | add `kind=brainstorm` → **N/A**; report `verify = N/A (brainstorm precedes any spec)` in `per_iteration_summary` |
| stable-key section | `code` key; `artifact` key | add a `brainstorm` note: reuse the artifact key with `artifact_filename = "brainstorm.md"` |
| DONE next-command | `code → archive`; `artifact → apply` | add `brainstorm → /ptp:plan <change-id>` |

**Invariant:** after the edit, re-reading the `code` and `artifact` clauses must show them byte-for-byte unchanged. The verification task asserts this.

## ptp-review-brainstorm-full skill edits

Remove:
- The "Resolved tension: report-only, NOT a fix loop" section (the entire `## Resolved tension…` block).
- Every "report-only / runs each reviewer once / never edits / no iteration cap / does not invoke ptp-review-loop" assertion in the methodology and hard rules.
- The Phase-2-skip-on-missing-brainstorm gate framed as the report-only gate.

Replace with (mirroring `review-plan-full.md`'s skill-side shape, but for brainstorm):
- **Phase 1** — invoke `ptp-review-loop(kind=brainstorm, reviewer=superpowers, change-id)`.
- **Gate** — Phase 1 `ITERATION CAP REACHED` ⇒ STOP, do not start Phase 2.
- **Phase 2** — mode-gate per `ptp-codex-mode`; if Phase 1 `DONE` and permitted, `ptp-review-loop(kind=brainstorm, reviewer=codex, change-id)` with fresh state.
- **Combined summary + terminal states** — `BOTH PHASES DONE` / `PHASE 1 DONE — CODEX SKIPPED (mode=…)` / `PHASE 2 ITERATION CAP REACHED` / `ITERATION CAP REACHED`.
- **Missing-brainstorm handling** — surfaces as a Phase-1 Critical finding the loop cannot fix; Phase 1 terminates (cap backstop) with an "author the brainstorm first" recommendation. Stated explicitly so it does not read as an infinite loop.
- **Hard rules** — edits `brainstorm.md` inline; still never archive / commit / regenerate via `/ptp:brainstorm` / run `openspec validate`; Codex read-only over stdin only.

Keep unchanged: the deferral to `ptp-review-brainstorm` for the rubric (the rubric is not re-authored — only the disposition of findings changes); the `ptp-codex-mode` gating; the opus.high `ptp-run-at-model` wrapping (driven by the command); the non-silent `Codex phase skipped (mode=…)` line.

## review-brainstorm-full command edits

- **Front-matter `description`** — from "Dual-reviewer report-only brainstorm review … no inline fixing, no branch guard, edits nothing" to fix-loop semantics ("Dual-reviewer inline-fix brainstorm-review loop … Phase 2 gated on Phase 1 convergence; edits brainstorm.md; no openspec validate").
- **Add Branch safety section** — the `ptp-branch-guard` preamble as the first write-affecting step, mirroring `review-plan-full.md`'s "Branch safety (first step)". On a feature branch: no-op.
- **Add change-folder existence to outer Preconditions** — `openspec/changes/<change-id>/` must exist; STOP→`/ptp:plan` if missing (the loop requires it). Keep the `codex.mode` resolution + `required`-missing STOP.
- **Body prose** — remove the two "deliberate report-only difference" bullets; describe the two-phase loop + convergence gate.
- **Hard rules** — drop "read-only / no branch guard / no inline fix loop / never hand-edit". Add fix-loop rules mirroring `review-plan-full.md`: don't start Phase 2 unless Phase 1 `DONE`; never archive; never auto-commit; never regenerate via `/ptp:brainstorm`; no `openspec validate` (the one brainstorm-specific divergence from `review-plan-full`); Codex read-only over stdin. Keep the next-command recommendations updated to loop terminal states.

## Error handling / edge cases

- **Branch guard on master** → `ptp-branch-prep` cuts `ptp/<change-id>` before any edit. On a feature branch → no-op (the current state).
- **Missing `brainstorm.md`** → Phase-1 Critical finding, unfixable, Phase 1 terminates at the cap (not infinite), recommends authoring the brainstorm. Distinct from a mode-skip.
- **`codex.mode` skip** → Phase 2 skipped, `PHASE 1 DONE — CODEX SKIPPED (mode=…)` green state when Phase 1 `DONE`; non-silent skip line. `required`+missing STOPs in the outer command preconditions.
- **Additive-only invariant on `ptp-review-loop`** → verification re-reads `code`/`artifact` clauses.

## Testing / verification

No automated tests (prompt-only plugin). Verification is:
1. `npx -y openspec validate 0013_01_review-brainstorm-full-fix-loop --strict` passes.
2. Manual cross-read of the three markdown files confirming: no residual "report-only" wording in the `-full` skill/command; `code`/`artifact` `ptp-review-loop` clauses unchanged; the three files agree on terminal vocabulary and the branch guard.
3. Confirm the single-reviewer `/ptp:review-brainstorm` files and spec requirements are untouched.
