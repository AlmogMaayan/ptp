---
description: Apply the fixes for findings a review already raised, without running a new review
argument-hint: "[change-selector] (optional — id, epic:XXXX, story:NN, or epic:XXXX story:NN; used to locate the contract for artifact re-validation)"
disable-model-invocation: true
---

You are running the **fix** step of the ptp flow — the explicit, user-invoked counterpart to the review commands. Every ptp review command (`/ptp:review`, `/ptp:codex-review`, `/ptp:codex-review-uncommitted`, `/ptp:review-plan`, `/ptp:codex-review-plan`) carries one hard rule: **review never fixes.** This command is the deliberate other half. It takes the findings a review already produced, independently **confirms** which ones are real, and **fixes the confirmed ones**.

It runs **only** when the user explicitly types `/ptp:review-fix`. It is never auto-invoked in response to review findings.

## Inputs

Change id (optional): $ARGUMENTS — only needed to locate `openspec/changes/<change-id>/` when re-validating after artifact fixes. The findings themselves come from the conversation, not from arguments.

Resolve `$ARGUMENTS` as a change selector per the `ptp-change-selector` skill. The selector only locates the contract folder(s) for re-validation — the findings themselves come from the conversation, not from arguments. If it resolves to more than one change, re-validate each resolved change in story order, reporting per change.

## Branch safety (first step)

This command edits code/artifacts, so before any fix run the **`ptp-branch-guard`** preamble: check `git rev-parse --abbrev-ref HEAD`; if it is the base branch (`master`/`main`), derive a feature-branch name from the change under review (leaf: the change id; shape per `ptp-workspace`) and launch the minimal `ptp-branch-prep` workflow (stash → checkout the base branch → pull → cut the branch) **before** writing anything; if you are already on a feature branch it is a **no-op** — proceed as-is. The full rule lives in the **`ptp-branch-guard`** skill — do not restate it here.

## Where the findings come from

Reviews in this workflow are **displayed in the conversation, not persisted to a file**. So "the latest review" means the most recent review output present in the current conversation context. This command operates on that.

## Steps

1. **Locate and freeze the latest review in the conversation context (outer session).** Find the most recent review output and determine its kind:
   - **Code review** — produced by `/ptp:review`, `/ptp:codex-review`, or `/ptp:codex-review-uncommitted`. Findings target source code.
   - **Artifact review** — produced by `/ptp:review-plan` or `/ptp:codex-review-plan`. Findings target `proposal.md` / `design.md` / `tasks.md` / spec deltas.
   - **Brainstorm review** — produced by `/ptp:review-brainstorm` (or the main-agent/Codex brainstorm review phases). Findings target `brainstorm.md`. Confirmed brainstorm findings are fixed by minimal targeted edits to `brainstorm.md` (never regenerated via `/ptp:brainstorm`), and there is no `openspec validate` step for a brainstorm (a brainstorm precedes any proposal/spec) — the post-fix verification is simply that every CONFIRMED brainstorm finding was resolved.

   If several reviews are present, use the **latest** one and say which you picked. Extract (freeze) its findings: severity, file:line, description, and any suggested fix.

   **If NO review is present in the conversation, STOP — in the outer session, without spawning a subagent.** Tell the user to run a `/ptp:review*` command first. Do **not** run a review yourself, do **not** invent findings, and do **not** fix anything. (This is an abort-guaranteeing precondition — a guaranteed abort must never spawn a subagent.)

   **Evaluate the fix target (outer session).** Once the finding set is frozen — and only after the
   STOP precondition above has passed — evaluate `fixTarget` per the fix-scoped `/ptp:effort` mode
   (`/ptp:effort mode:fix`, `commands/effort.md` § *Fix mode (`mode:fix`)*) over that frozen set plus
   the resolved change's artifacts. When the evaluation is unavailable, errors, or returns a value
   that is not a parseable `{model}.{effort}`, use the literal `opus.high` and **note the
   defaulting** — never throw, never STOP, never skip the fix. This is the frozen
   **pre-confirmation** set: confirmation is step 3, *inside* the dispatched run, so the evaluation
   may score findings that are later `REJECTED`. That is accepted (an over-estimate in the safe
   direction) and it does **not** license fixing an unconfirmed finding — every finding still passes
   step 3 on its own merits. The evaluation rule, the dispatch modes, the fallback, and the
   reporting obligation live in `ptp-review-loop` (§ *Fix dispatch* and step (g)) — this command does
   not restate them.

2. **Run the confirm-and-fix work at a deterministic model via `ptp-run-at-model` at the evaluated
   `fixTarget`.**
   With the branch guard (above), the frozen findings, and the evaluated `fixTarget` already
   established in the outer session, invoke the **`ptp-run-at-model`** skill with target `fixTarget`,
   passing the frozen findings and the resolved change id(s) into the subagent prompt. That spawns
   one foreground main run at `fixTarget`, carrying that target's effort directive, which runs the
   confirm/fix/verify/report steps below (3–6) on the passed findings, and its terminal result is
   relayed back per `ptp-run-at-model`'s *Result relay*. The subagent never invents findings — it
   operates only on the frozen set handed to it. This is the `dispatched` fix mode of
   `ptp-review-loop` § *Fix dispatch*, which this command adopts directly rather than by passing a
   loop input (it drives no loop). The dispatched run's prompt carries this command's hard rules
   **explicitly** — never invoke `/ptp:apply`, never regenerate artifacts via `/ptp:plan` or
   `/ptp:brainstorm`, never archive, never commit — because a fresh main run does not inherit them
   by osmosis.

3. **Confirm every finding independently.** Invoke the `ptp-receiving-code-review` skill (or `superpowers:receiving-code-review` when the skill-set directive names `tdd-plugin=superpowers`) via the Skill tool and apply its rigor: for **each** finding, read the actual code or artifact at the cited location and judge whether it describes a **real defect** — not a false positive, not already-correct code, not a misunderstanding of intent or conventions.
   - Mark each finding `CONFIRMED` or `REJECTED`, each with a one-line reason.
   - Do this for **all** findings regardless of severity. Confirmation is **especially** important for findings from the external Codex reviewer — never fix a Codex finding you cannot independently verify.

4. **Fix every CONFIRMED finding — all severities.** Do not filter by severity; the user asked for the confirmed ones.
   - **Code-review findings** → edit the source **inline**. Do **not** invoke `/ptp:apply` (per the ptp role split, review-driven fixes are applied inline, not through the apply command).
   - **Artifact-review findings** → make **minimal, targeted edits** directly to the affected artifact(s). Do **not** regenerate them via `/ptp:plan`. These are corrections (fix a spec-delta format, add a missing scenario, map a goal to a task, fill a thin section) — not re-fabrication, so the proposal's derivation from brainstorming is preserved.
   - **Brainstorm-review findings** → make **minimal, targeted edits** directly to `brainstorm.md` (add a missing option, expand a thin tradeoff, document a missing assumption). Do **not** regenerate it via `/ptp:brainstorm`.
   - Keep diffs minimal and on-point; group related fixes.

5. **Verify the fixes.**
   - **Code** → run the relevant tests, lint, and type checks for the files you touched. Report results.
   - **Artifacts** → re-run `npx -y openspec validate <change-id> --strict` (use the `$ARGUMENTS` change-id, or infer it from the review). Report results.
   - **Brainstorm** → there is no `openspec validate` for a brainstorm (it precedes any proposal/spec); the verification is simply that every CONFIRMED brainstorm finding was resolved by the edits above. Report the result.
   - Do **not** auto-commit.

6. **Report.** Produce a per-finding table with one of: `CONFIRMED + FIXED`, `REJECTED (reason)`, or `CONFIRMED but could not fix (reason)`. Group by severity. Then show the verification results, then the suggested next step:
   - Code fixes → re-run the same review (or `/ptp:review <change-id>`) to confirm resolution, then `/ptp:archive <change-id>` once clean.
   - Artifact fixes → `/ptp:apply <change-id>` (if not yet implemented) or `/ptp:review-plan <change-id>` to re-check the artifacts.

   **Fix-target reporting (an addition to the report above, not a rewrite of it).** This command
   drives no loop and so keeps no per-iteration summary; its per-finding report is the surface that
   stands in for one. Record the evaluated `fixTarget`, whether it was **defaulted** to `opus.high`
   because the evaluation failed, and whether it was **fully honored**. Under `roles.main = codex`
   the dispatched run is a `codex exec` shell-out taking `codex.model` / `codex.reasoningEffort`, so
   record `fixTarget` as **advisory** rather than fully honored and emit the divergence line naming
   the evaluated model alongside the configured `codex.model` — or `unknown` when that key is unset.
   The obligation itself lives in `ptp-review-loop` (the fix-target reporting rules under step (h))
   and is referenced here, not restated.

7. **Stamp the review-convergence marker (artifact / brainstorm fixes only).** `/ptp:review-fix` does NOT drive `ptp-review-loop` (no loop, no iteration cap), but on completion it stamps the **same** per-kind marker the loops write, with the script call of `ptp-review-loop`'s **## Review-convergence marker** section. Mapping the single confirm→fix→verify pass to marker fields:
   - **`kind`** — from the **frozen review's** kind: a frozen **artifact** review → `stages/plan.json`; a frozen **brainstorm** review → `stages/brainstorm.json`; a frozen **code** review → **NO marker**, because a single frozen-set fix pass is not a convergence proof, and because its edits move the code marker's content fingerprint, so any existing `stages/code.json` self-invalidates. Note that a `kind = code` loop **does** now write `stages/code.json` (per `ptp-review-loop`'s **## Review-convergence marker** section) — `/ptp:review-fix` is the deliberate exception, not an instance of the old rule.
   - **`reviewers`** — the frozen review's reviewer(s): `["ptp"]` for a main-phase review, `["codex"]` for a Codex review. When the frozen review carries the legacy literal `"superpowers"`, write `"ptp"` in the new marker and leave the frozen review file unmodified. `/ptp:review-fix` runs no second reviewer, so it **never** synthesizes a combined set.
   - **`terminalState`** — `"converged"` **only** when the post-fix verification is **fully clean** (every CONFIRMED finding fixed AND `npx -y openspec validate <id> --strict` / the re-check passes), **including the all-`REJECTED` no-op** outcome (nothing to fix, artifact clean as-reviewed). `"cap-reached"` in **every** non-clean post-fix outcome — whether CONFIRMED findings remain unfixed (`CONFIRMED but could not fix`) OR all findings were applied but the post-fix verification is still not clean (e.g. a fix introduced a validation error).
   - **`iterations`** — `1` (the single pass; there is no loop count).
   - **`minSeverity`** — always the constant `"low"`, because `/ptp:review-fix` fixes every CONFIRMED finding in its frozen set without applying a severity floor. It resolves no threshold and reads no `review.minSeverity` config.
   - **`dispatch`** — the run step 2 dispatched, under the single key `fix`, never under a reviewer's key: the values put in that run's prompt, filled per `skills/ptp-run-at-model/references/dispatch-record.md`.
   - **`reviewTally`** — **synthesized** from this single pass, because there is no loop (the same move already made for `iterations: 1` and `minSeverity: "low"`). Exactly **one key**, for the frozen review's single reviewer (`ptp` or `codex` — the same identity written to `reviewers`), holding every counter, each a non-negative integer: **`cycles`** = `1` (the one confirm→fix→verify pass, matching the synthesized `iterations: 1`); **`found`** = the size of the **frozen finding set** handed to this command; **`droppedManual`** = `0` (it applies no manual-check / tests-required filter — its set is already frozen); **`belowThreshold`** = `0` (it resolves no threshold and fixes every CONFIRMED finding, its `minSeverity` being the constant `"low"`); **`rejected`** = the findings marked `REJECTED` during confirmation; **`accepted`** = the findings marked `CONFIRMED`; **`fixed`** = the CONFIRMED findings whose edit was applied and which survived the post-fix verification; **`capped`** = `0` (no loop runs, so no finding can be open at an iteration cap). The reconciliation identity `found = droppedManual + belowThreshold + rejected + accepted` therefore reduces here to `found = rejected + accepted`. If the tally cannot be produced, omit the field **entirely** — never partial, never zero-filled — and note the omission per `ptp-review-loop`'s **## Review-convergence marker** *omit, never fabricate* note (referenced, not restated here); it is reported, not fatal. A frozen **code** review stamps **no** `stages/code.json` from this command, so it writes no tally either. `reviewTally` is non-deciding and rides the same single atomic write below.

   Write it with one run of `node scripts/ptp-stage-record.js write --folder "<absolute change folder>" --kind <plan|brainstorm>`, with the fields above except `kind` as one JSON object on stdin. The script is named relative to the ptp checkout; a Codex work prompt carries the script's absolute path. The script adds `kind` and `timestamp`. Never write your own script for a record. A failed run is **reported with the script's reason, not fatal** (the fix pass already happened); it leaves the prior marker intact, and nothing else writes the file.

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.

## Hard rules

- **Runs only on explicit invocation.** Never trigger this command automatically from review findings or from a phrase like "fix the findings" issued to a review command — those commands report and stop; this is a separate, deliberate user action.
- **Never fix an unconfirmed finding.** If you cannot independently confirm a finding is a real defect, mark it `REJECTED` and leave the code/artifact alone. A reviewer (especially an external one) can be wrong.
- **Never invoke `/ptp:apply`.** Code fixes are applied inline by editing the source directly.
- **Never regenerate artifacts via `/ptp:plan`.** Artifact fixes are targeted hand-edits only.
- **Never archive** and **never auto-commit.** Report status and let the user take the next step.
- If the latest review's findings are all `REJECTED`, fix nothing, report why, and stop — that is a valid outcome. For an **artifact** or **brainstorm** review this all-`REJECTED` no-op still stamps a `converged` marker (the artifact is clean as-reviewed); a frozen **code** review stamps no marker **from this command** (a code loop or `-full` run writes its own `stages/code.json`).
- **Marker write:** on completion, stamp the per-kind review-convergence marker for the frozen review's kind/reviewer (artifact → `stages/plan.json`, brainstorm → `stages/brainstorm.json`, **code → none**, this command being the deliberate exception to the loop's now-universal marker write: a single frozen-set pass proves no convergence, and its edits move the code fingerprint so an existing `stages/code.json` self-invalidates) per Step 7, only with the stage-record script. `/ptp:review-fix` runs no loop and hits no iteration cap; `iterations` is always `1`, and a failed run is reported but not fatal.
