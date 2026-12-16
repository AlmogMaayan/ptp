# Design — 0027_03_symmetric-review-orchestrators

## Component interactions

```
ptp-agent-roles (0027_01) ─► { main, reviewer }
ptp-codex-mode  (0027_02) ─► symmetric gate (reviewer=codex → codex.mode; reviewer=claude → always)
        │
        ▼
Orchestrators (this slice):
  *-full review commands + skills, ptp-review-loop, -full family, ptp-full-run.js
    Phase 1 = main-agent review loop (always runs)
    Phase 2 = reviewer-agent review loop (gated per 0027_02)
    gates: Phase-2-iff-Phase-1-converges; mode-skip = BOTH_PHASES_DONE (gate success)
```

## Surface inventory (files to touch)

| File | Action | What changes |
|------|--------|--------------|
| `commands/review-full.md` | modify | Phase labels → main/reviewer; Phase 2 gate via 0027_02; print sites name reviewer |
| `commands/review-plan-full.md` | modify | same, for artifact review |
| `commands/review-brainstorm-full.md` | modify | same, for brainstorm review (no `openspec validate`) |
| `commands/review-prd-full.md` | modify | same, for PRD review |
| `skills/ptp-review-brainstorm-full/SKILL.md` | modify | phase ordering + labels |
| `skills/ptp-review-prd-full/SKILL.md` | modify | phase ordering + labels |
| `skills/ptp-review-loop/SKILL.md` | modify | generalize phase labels / marker wording to reviewer-neutral / role-named |
| `commands/full.md`, `skills/ptp-full/SKILL.md` | modify | consume symmetric review; convergence gate unchanged (`BOTH_PHASES_DONE`) |
| `commands/full-run.md`, `skills/ptp-full-run/SKILL.md` | modify | same |
| `commands/brainstorm-full.md`, `skills/ptp-brainstorm-full/SKILL.md` | modify | Phase B review runs symmetric |
| `commands/prd-full.md`, `skills/ptp-prd-full/SKILL.md` | modify | Phase B review runs symmetric |
| `workflows/ptp-full-run.js` | modify | review-agent prompt + human labels generalized; **machine `terminalState` enum unchanged** |

Plus the `review-loop` spec delta in this change folder. (The exact file set is confirmed during
apply by grepping for "Superpowers phase"/"Codex phase"/"Phase 1"/"Phase 2" references.)

## State machine (unchanged shape, role-parameterized)

```
Phase 1 (main) loop → converged? ──no──► STOP at Phase-1 cap (report), no Phase 2
                          │yes
                          ▼
Phase 2 (reviewer) gate:
    reviewer=codex: codex.mode decision (run | skip+report | STOP if required+missing)
    reviewer=claude: always run
    → run loop → BOTH PHASES DONE | PHASE 2 ITERATION CAP REACHED
    → skip (codex only): PHASE 1 DONE — CODEX SKIPPED (mode=…)  [gate success]
```

Machine value returned to `ptp-full-run.js`: `BOTH_PHASES_DONE` for both the both-phases-done and
the mode-skip-success cases (as today), `PHASE1_CAP`/`PHASE2_CAP` for caps.

## Non-obvious wiring / ordering

- **Machine enum stability is load-bearing.** `workflows/ptp-full-run.js` gates on
  `review.terminalState !== 'BOTH_PHASES_DONE'`. Do NOT rename or add enum values; only change
  the human-facing prompt string and labels. A mode-skipped Codex reviewer must still surface
  `BOTH_PHASES_DONE` to the workflow (as 0027_02 specifies) so the gate passes.
- **Reviewer=codex strings preserved verbatim.** Keep `PHASE 1 DONE — CODEX SKIPPED (mode=…)` and
  `Codex phase skipped (mode=…)` exactly; they are the default path and are asserted by grep.
- **No Claude-skip state.** A Claude reviewer always runs, so do not invent a
  `CLAUDE SKIPPED` terminal state — the reversed direction always runs both phases.
- **Phase-1 content when main=codex.** Phase 1 becomes the Codex review loop (the same read-only
  `codex exec` review mechanics `ptp-codex-mode` owns), now as the always-run main phase. This is
  an ordering/label change; the underlying Codex review invocation already exists.
- **`ptp-review-loop` markers.** The per-kind review-convergence markers it writes should be
  reviewer-neutral or name the reviewer; ensure the default marker content/paths are unchanged.

## Testing / verification approach

Prompt/workflow change, verified by inspection + grep against the spec scenarios:
- Grep confirms the default reviewer=codex strings (`PHASE 1 DONE — CODEX SKIPPED (mode=…)`,
  `Codex phase skipped (mode=…)`, `BOTH PHASES DONE`) and the machine enum values
  (`BOTH_PHASES_DONE`, `PHASE1_CAP`, `PHASE2_CAP`) still exist unchanged.
- Read-through confirms every hardcoded "Superpowers"/"Codex" phase reference is now
  role-conditional (main/reviewer).
- Confirm the convergence gates in `ptp-full`/`ptp-full-run` still key on `BOTH_PHASES_DONE`.
- `npx -y openspec validate 0027_03_symmetric-review-orchestrators --strict` passes.

## Tradeoffs

Touching many files is unavoidable because the two-phase assumption is replicated across all
orchestrators — but each edit is small (relabel + role-conditional). Keeping the machine enum
stable trades a slightly less "pure" role-neutral vocabulary for zero risk to the convergence
gate, which is the correct priority.
