# Tasks — 0027_03_symmetric-review-orchestrators

## 1. Inventory the hardcoded phase references
- [x] 1.1 Grep the surface for hardcoded phase assumptions: "Superpowers phase", "Codex phase",
      "Superpowers loop", "Codex loop", "Phase 1 — Superpowers", "Phase 2 — Codex" across
      `commands/review-full.md`, `commands/review-plan-full.md`,
      `commands/review-brainstorm-full.md`, `commands/review-prd-full.md`,
      `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md`,
      `skills/ptp-review-loop/SKILL.md`, the `-full` family
      (`full`/`full-run`/`brainstorm-full`/`prd-full` commands + skills), and
      `workflows/ptp-full-run.js`. Record every site to edit.

## 2. Rewire the four *-full review orchestrators
- [x] 2.1 In each of `review-full`, `review-plan-full`, `review-brainstorm-full`,
      `review-prd-full` (commands + the two `-full` skills), resolve `{ main, reviewer }` via the
      0027_02 symmetric gate and relabel Phase 1 = main-agent review loop (always runs), Phase 2 =
      reviewer-agent review loop (gated).
- [x] 2.2 Keep "Phase 2 starts only if Phase 1 converges" for whichever agent is main/reviewer.
- [x] 2.3 Keep the reviewer=codex terminal/skip strings byte-identical
      (`PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `Codex phase skipped (mode=…)`,
      `BOTH PHASES DONE`, `PHASE 2 ITERATION CAP REACHED`); generalize labels to name the actual
      reviewer for the reversed direction.

## 3. Generalize the shared loop protocol
- [x] 3.1 In `skills/ptp-review-loop/SKILL.md`, generalize phase labels / marker wording to be
      reviewer-neutral or role-named; ensure default marker content and paths are unchanged.

## 4. Rewire the -full family orchestrators
- [x] 4.1 In `full`/`full-run`/`brainstorm-full`/`prd-full` (commands + skills `ptp-full`,
      `ptp-full-run`, `ptp-brainstorm-full`, `ptp-prd-full`), have their `-full` review phase run
      the symmetric main-then-reviewer ordering.
- [x] 4.2 Confirm the convergence gates still key on `BOTH_PHASES_DONE` (mode-skip = gate success)
      symmetrically — do not change the gate value.

## 5. Generalize the workflow
- [x] 5.1 In `workflows/ptp-full-run.js`, generalize the review-agent prompt string ("main loop
      then reviewer loop") and human-facing labels.
- [x] 5.2 Keep the machine `terminalState` enum values (`BOTH_PHASES_DONE`, `PHASE1_CAP`,
      `PHASE2_CAP`) and the `!== 'BOTH_PHASES_DONE'` gate check unchanged. Optionally rename
      telemetry fields `superpowersFixes`/`codexFixes` → `mainFixes`/`reviewerFixes` (internal
      only) without changing the gate.

## 6. Guard the default-preservation invariant
- [x] 6.1 Grep-assert the preserved default strings still exist verbatim
      (`PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `Codex phase skipped (mode=…)`,
      `BOTH PHASES DONE`) and the machine enum values are unchanged.
- [x] 6.2 Confirm no config/`ptp-agent-roles`/`ptp-codex-mode` gate contract file and no
      apply/effort/implementer file is modified in this change.

## 7. Validate
- [x] 7.1 Run `npx -y openspec validate 0027_03_symmetric-review-orchestrators --strict` and fix
      any errors without changing direction.

## 8. Verification (maps to Success criteria)
- [x] 8.1 Confirm phases order main-then-reviewer across all eight orchestrators + loop skill +
      workflow; default is byte-identical (strings + machine enum); reversed direction runs
      Phase 1 = Codex main, Phase 2 = always-run Claude reviewer (never gated) with reviewer-named
      labels; convergence gates and mode-skip=gate-success hold symmetrically. (Maps to
      proposal.md `## Success criteria`.)
