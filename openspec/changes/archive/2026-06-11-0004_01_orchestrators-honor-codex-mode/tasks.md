# Tasks — dual-reviewer orchestrators honor `codex.mode`

> Markdown authoring only (one new skill + precondition edits to six orchestrator files). No
> executable code, so "tests" are `openspec validate` + manual scenario walkthroughs from the spec.

## 1. Author the `ptp-codex-mode` skill (single source of truth)

- [x] 1.1 Create `skills/ptp-codex-mode/SKILL.md` with frontmatter `name: ptp-codex-mode` and a
  one-line `description` covering "resolve codex.mode + decide whether a dual-reviewer step runs
  Codex".
- [x] 1.2 Document **resolution**: read global `~/.claude/ptp/config.json` then project
  `<repo>/.claude/ptp/config.json` (project overrides key-by-key); extract `codex.mode`; missing
  file/key, unparseable JSON, or out-of-enum value → default `auto`; never fail/stop over a typo.
  Mirror `skills/ptp-deploy/SKILL.md:60-74`; cross-reference `ptp-config` (writer) and README (schema).
- [x] 1.3 Document the **decision contract** table: `required`→run (STOP if codex missing);
  `auto`→run if on PATH else skip+Superpowers-only+report; `off`→skip without probing PATH+report.
  State that the Superpowers phase always runs.
- [x] 1.4 Document the **explicit-override rule**: the five `/ptp:codex-*` commands are not gated by
  mode — they always attempt Codex and STOP only if it is genuinely missing.
- [x] 1.5 Document the **non-silent-skip rule**: a skipped Codex phase is reported in the end-of-run
  summary as `Codex phase skipped (mode=…)` (and "codex not found" for the auto-missing case).
- [x] 1.6 Document the **mode-skip terminal state** `PHASE 1 DONE — CODEX SKIPPED (mode=…)` and that
  the `/ptp:full` and `ptp-full-run` convergence gates MUST treat it as success.

## 2. Wire `/ptp:review-full`

- [x] 2.1 In `commands/review-full.md`, replace the hard-require precondition (currently "STOP …
  do not fall back to Superpowers-only and do not start Phase 1") with: resolve `codex.mode` per the
  `ptp-codex-mode` skill; only `required`+missing STOPs; Phase 1 always runs.
- [x] 2.2 Gate Phase 2 (Codex) on the decision; on skip, terminate in the mode-skip terminal state
  and add the `Codex phase skipped (mode=…)` line to the combined summary.

## 3. Wire `/ptp:review-plan-full`

- [x] 3.1 In `commands/review-plan-full.md`, apply the symmetric precondition rewrite (resolve mode;
  only `required`+missing STOPs; Phase 1 artifact loop always runs).
- [x] 3.2 Gate the Codex artifact phase on the decision; on skip, terminate in the mode-skip state
  and report the skip in the combined summary.

## 4. Wire `/ptp:full` + `ptp-full`

- [x] 4.1 In `commands/full.md`, make precondition #1 mode-aware (`required`+missing → STOP up front;
  `auto`/`off` → proceed) and reword the "Codex is required" hard rule to "Codex per `codex.mode`
  (see `ptp-codex-mode`); only `required` hard-requires it".
- [x] 4.2 In `skills/ptp-full/SKILL.md`, update the up-front Precondition section and the
  corresponding hard rule the same way, referencing `ptp-codex-mode`.
- [x] 4.3 In `skills/ptp-full/SKILL.md`, update the **plan-convergence gate** to accept the mode-skip
  terminal state (`PHASE 1 DONE — CODEX SKIPPED`) as converged, alongside `BOTH PHASES DONE`.

## 5. Wire `/ptp:full-run` + `ptp-full-run`

- [x] 5.1 In `commands/full-run.md`, make precondition #1 mode-aware (`required`+missing → STOP
  without launching; `auto`/`off` → launch) and reword the "Codex is required" hard rule.
- [x] 5.2 In `skills/ptp-full-run/SKILL.md`, update handoff step 3 (the `codex --version`
  precondition) and the "Codex is required" hard rule to be mode-aware, referencing `ptp-codex-mode`.
- [x] 5.3 In `skills/ptp-full-run/SKILL.md`, update the **review-convergence gate** wording so a
  story whose `review-full` ends in the mode-skip terminal state counts as converged (not `halted`).
  Note in the skill that the `ptp-review` agent treats a mode-skipped review as `BOTH_PHASES_DONE`
  (or otherwise gate-success) so `workflows/ptp-full-run.js` needs no logic change.

## 6. Validate

- [x] 6.1 Run `npx -y openspec validate 0004_01_orchestrators-honor-codex-mode --strict` and fix any
  errors without changing the agreed direction.

## 7. Verification (maps to proposal Success criteria)

- [x] 7.1 Trace `auto` + codex present → both phases run (no regression).
- [x] 7.2 Trace `auto` + codex absent → Superpowers-only + summary line `Codex phase skipped
  (mode=auto, codex not found)`.
- [x] 7.3 Trace `off` → Codex phase skipped without probing PATH + summary line `Codex phase skipped
  (mode=off)`.
- [x] 7.4 Trace `required` + codex absent → STOP with install/change-mode message.
- [x] 7.5 Trace the convergence gates: a mode-skipped `review-full` / `review-plan-full` is accepted
  as success by `ptp-full-run` and `/ptp:full` (no halt, no pre-run stop).
- [x] 7.6 Trace a `/ptp:codex-*` command with `mode=off` → still attempts Codex (override).
- [x] 7.7 Trace malformed/missing config → resolves to `auto`, review not broken.
- [x] 7.8 Confirm `npx -y openspec validate 0004_01_orchestrators-honor-codex-mode --strict` passes.
