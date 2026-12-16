# Tasks — 0005_04 review family run-at-model

> Depends on `0005_01_shared-run-at-model-skill` (provides `ptp-run-at-model` + `run-at-model`
> capability). All edits are plugin text. The uniform edit shape per command: keep outer
> abort-preconditions (and, for write-capable, the existing `ptp-branch-guard` "Branch safety"
> preamble) in the outer session, then invoke `ptp-run-at-model` at `opus.high` to run the command's
> existing body in the subagent. Do NOT modify `ptp-review-loop`, `ptp-codex-mode`, or the iteration
> cap. Do NOT add nesting guards (inner work is inline skill + `codex exec` subprocess — no nested
> Agent/Workflow).

## 1. Spec delta

- [x] 1.1 Confirm `openspec/changes/0005_04_review-family-run-at-model/specs/run-at-model/spec.md`
  contains the three ADDED requirements (review-family-runs-at-opus.high; `-full` orchestrators wrap
  whole; outer abort-preconditions never spawn) with scenarios for write-capable, read-only, the
  `-full` orchestrator, and the codex-missing / codex-review-uncommitted aborts — referencing (not
  duplicating) `ptp-codex-mode`.

## 2. Write-capable commands (7) — branch guard stays OUTER, then wrap @ opus.high

For each: keep the existing "Branch safety (first step)" `ptp-branch-guard` preamble and the cheap
abort-preconditions in the outer session; then add a step that invokes `ptp-run-at-model` at
`opus.high` to run the command's existing body (the `ptp-review-loop` skill invocation / the
orchestrator phases / the confirm-and-fix steps) in the subagent, relaying the terminal state.
Preserve all loop/convergence semantics and outputs.

- [x] 2.1 `commands/review-loop.md` — outer: branch guard, change-folder existence, selector
  resolution. Subagent @ opus.high: the `ptp-review-loop` (superpowers, code) invocation. Preserve
  iteration cap 5, rejection carry-over, manual/test-only filter, no-archive/no-apply/no-commit rules.
- [x] 2.2 `commands/review-plan-loop.md` — outer: branch guard, change-folder existence, selector.
  Subagent @ opus.high: `ptp-review-loop` (superpowers, artifact). Preserve per-iteration
  `openspec validate` verification and all loop rules.
- [x] 2.3 `commands/codex-review-loop.md` — outer: branch guard, `codex --version` check (STOP if
  missing), change-folder existence, selector. Subagent @ opus.high: `ptp-review-loop` (codex, code).
  Preserve closed-book `codex exec -s read-only` over stdin and loop rules.
- [x] 2.4 `commands/codex-review-plan-loop.md` — outer: branch guard, `codex --version` (STOP if
  missing), change-folder existence, selector. Subagent @ opus.high: `ptp-review-loop` (codex,
  artifact). Preserve closed-book protocol and loop rules.
- [x] 2.5 `commands/review-full.md` — outer: branch guard, `codex.mode` resolution via `ptp-codex-mode`
  (including the `required`+codex-missing STOP), change-folder existence. Subagent @ opus.high: the
  **whole** two-phase orchestrator (Phase 1 Superpowers loop, Phase-1-gates-Phase-2, Phase 2 Codex
  loop per mode, combined summary). Do NOT split phases across subagents. Preserve the mode-skip
  success terminal state and both per-phase iteration caps.
- [x] 2.6 `commands/review-plan-full.md` — same as 2.5 but artifact kind. Whole orchestrator in one
  subagent; preserve mode-skip success state and caps.
- [x] 2.7 `commands/review-fix.md` — outer: branch guard; locate/freeze the latest review's findings
  and the "no review present in conversation → STOP" abort (no spawn). Subagent @ opus.high: receive
  the frozen findings in the prompt, confirm them via `superpowers:receiving-code-review`, inline-fix
  confirmed findings, verify, report.
  Preserve runs-only-on-explicit-invocation, never-invent-findings, no-apply/no-archive/no-commit.

## 3. Read-only commands (5) — NO branch guard; cheap aborts OUTER, then wrap @ opus.high

For each: do NOT add a branch guard (these never write). Keep the cheap abort-preconditions outer;
then wrap the actual review work at `opus.high`. Preserve the read-only "review never fixes" rule and
the empty-argument review-all-active default where it exists.

- [x] 3.1 `commands/review.md` — outer: change-folder existence (per change), selector resolution,
  empty-arg = review-all-active default. Subagent @ opus.high: load contract + Superpowers code
  review + classify + outcome. Fixes nothing; no archive.
- [x] 3.2 `commands/review-plan.md` — outer: existence, selector resolution, empty-arg = review-all-active default.
  Subagent @ opus.high: the inline artifact rubric + per-change verdict + summary table. Read-only;
  no edits.
- [x] 3.3 `commands/codex-review.md` — outer: `codex --version` (STOP if missing), change-folder
  existence, selector. Subagent @ opus.high: build closed-book prompt + `codex exec -s read-only`
  over stdin + relay + classify. Never fixes; no archive; no sandbox loosening.
- [x] 3.4 `commands/codex-review-plan.md` — outer: `codex --version` (STOP if missing), existence,
  selector resolution, empty-arg = audit-all default. Subagent @ opus.high: closed-book artifact prompt + `codex exec` +
  relay + verdict. Never fixes.
- [x] 3.5 `commands/codex-review-uncommitted.md` — outer: `codex --version` (STOP if missing),
  **resolve to exactly ONE change** (STOP if selector resolves to >1), **non-empty working-tree
  gate** (`git status --porcelain`; STOP if clean). Subagent @ opus.high: capture diff/untracked +
  build prompt + `codex exec` + relay. Must STILL review the working tree exactly once and NEVER
  iterate. Preserve empty-arg = no-contract default and never-fixes.

## 4. Manifests

- [x] 4.1 Bump the patch version in `.claude-plugin/plugin.json` from the then-current value (do NOT
  hardcode — current is `0.1.8`, 0005_01 bumps to `0.1.9`; bump from whatever is current at merge).
- [x] 4.2 Bump the patch version in `.claude-plugin/marketplace.json` to the **same** value as 4.1.

## 5. Docs

- [x] 5.1 `README.md` — add a note that the review family runs at `opus.high` via `ptp-run-at-model`
  (e.g. in the review/commands section or the run-at-model adoption note), consistent with how
  archive/master are documented for 0005_01.

## 6. Verification (maps to Success criteria)

- [x] 6.1 Grep each of the 12 command files for `ptp-run-at-model` and `opus.high` — all 12 present.
- [x] 6.2 Grep the 7 write-capable files for the `ptp-branch-guard` "Branch safety" preamble — still
  present; confirm the 5 read-only files have NOT gained a branch guard.
- [x] 6.3 Confirm `codex-review-uncommitted.md` still resolves to exactly one change and never
  iterates; confirm review / review-plan / codex-review-plan still document the empty-argument
  review-all (audit-all) default.
- [x] 6.4 Confirm `git diff` is empty for `skills/ptp-review-loop/SKILL.md` and
  `skills/ptp-codex-mode/SKILL.md`, and that the iteration cap is still 5.
- [x] 6.5 Confirm both manifests read the same bumped patch version; confirm README has the
  review-family `opus.high` note.
- [x] 6.6 Run `npx -y openspec validate 0005_04_review-family-run-at-model --strict` and confirm it
  passes.
