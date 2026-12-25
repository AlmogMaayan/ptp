---
description: Review a change's planning artifacts with both reviewers in sequence until each phase converges
argument-hint: "<change-selector> — id, epic:XXXX, story:NN, or epic:XXXX story:NN"
---

You are running **`/ptp:review-plan-full`** — a two-phase artifact-review loop that first runs the **main agent's** artifact-quality loop to convergence, then (when the reviewer gate permits) runs the **reviewer agent's** artifact-quality loop to convergence, in a single invocation. Resolve `{ main, reviewer }` from `roles.main` via the **`ptp-agent-roles`** skill; at the default `roles.main=claude` the main agent is Claude and the reviewer is Codex, so this is byte-identical to "main-agent loop then Codex loop." Both reviewers must sign off on the planning artifacts before the change proceeds to implementation — except when the reviewer gate skips the reviewer phase (only possible for a Codex reviewer: `auto` with `codex` absent, or `off`), in which case a converged main phase alone is a successful single-reviewer run (the skip is reported, never silent). A Claude reviewer (`roles.main=codex`) is never gated and always runs.

This is **not** a code-review loop. It reviews the *planning artifacts* (`proposal.md`, `design.md`, `tasks.md`, and spec deltas), not source code. Use `/ptp:review-full` or `/ptp:codex-review-loop` to review implemented code.

## Inputs

Change id: $ARGUMENTS

Resolve `$ARGUMENTS` as a change selector per the `ptp-change-selector` skill; if it resolves to more than one change, run the steps below for each, in story order, reporting per change.

## Branch safety (first step)

Both phases apply inline artifact fixes, so before Phase 1 run the **`ptp-branch-guard`** preamble: check `git rev-parse --abbrev-ref HEAD`; if it is the base branch (`master`/`main`), derive a feature-branch name from the resolved change id (leaf: the change id; shape per `ptp-workspace`) and launch the minimal `ptp-branch-prep` workflow (stash → checkout the base branch → pull → cut the branch) **before** writing anything; if you are already on a feature branch it is a **no-op** — proceed as-is. The full rule lives in the **`ptp-branch-guard`** skill — do not restate it here.

## Preconditions

Check both before Phase 1 begins:

1. **Resolve `{ main, reviewer }` per `ptp-agent-roles`, then resolve the reviewer gate per the `ptp-codex-mode` skill** and apply its symmetric decision contract — do not hard-require Codex here. Phase 1 (the main agent's artifact loop) always runs regardless of mode. The reviewer phase is gated only when the reviewer is Codex: only `required` + `codex` missing **STOPs** (with the install-or-change-mode message); under `auto` + `codex` missing or `off`, Phase 2 is skipped and the run proceeds main-only (see Phase 2 below). A Claude reviewer is never gated and always runs. The full resolution + decision rule lives in the `ptp-codex-mode` skill — do not restate it here.
2. `openspec/changes/<change-id>/` must exist. If it does not, **STOP** and redirect the user to run `/ptp:plan` first.

## What this command does

This entire two-phase orchestration runs **at a deterministic model** via the **`ptp-run-at-model`**
skill at the `plan-review` family default target (`skills/ptp-run-at-model/references/family-default-target.md`; `opus.high` built in). The outer session runs only the abort-guaranteeing preconditions first — the
`ptp-branch-guard` preamble (above), the role resolution per `ptp-agent-roles` and the reviewer-gate
resolution per `ptp-codex-mode` (including the `required` + `codex` missing STOP for a Codex
reviewer), and the change-folder existence check — so a guaranteed abort
never spawns a subagent. It then invokes **`ptp-run-at-model`** with that resolved target, passing the
already-resolved role pair and reviewer-gate decision, and the **whole** orchestrator below (Phase 1, the
Phase-1-gates-Phase-2 gate, Phase 2 per the resolved mode, and the combined summary) runs inside that
**single** foreground subagent at that target. Do **not** split the phases across
multiple subagents and do **not** add a nesting guard — every inner step is inline skill work or an
external `codex exec` Bash subprocess, neither of which spawns an Agent or a Workflow. The subagent's
terminal state (including the mode-skip success state `PHASE 1 DONE — CODEX SKIPPED (mode=…)`) is
relayed back per `ptp-run-at-model`'s *Result relay* — never downgraded to or away from its true
meaning.

**Fix target.** The fix pass runs at a freshly evaluated fix target rather than at this command's
review target; because this whole orchestration already runs inside one `ptp-run-at-model` main run,
it passes `fixDispatch = inline` and never spawns a second run. The evaluation rule, the dispatch
modes, the fallback, and the reporting obligation live in `ptp-review-loop` — this command does not
restate them.

### Phase 1 — main-agent artifact-review loop

Phase 1 is the **main agent's** artifact loop (always runs). At the default `roles.main=claude` the main agent is Claude and runs the PTP phase, so pass `reviewer = ptp`; when `roles.main=codex` the main agent is Codex, so pass `reviewer = codex`. Invoke the `ptp-review-loop` skill with:

- `kind = artifact`
- `reviewer = <the dispatch of the agent playing main>` (`ptp` by default; `codex` when `roles.main=codex` — the `reviewer` input names the review dispatch running the pass, per `ptp-review-loop` **## Inputs**)
- `change-id = $ARGUMENTS`
- `fixDispatch = inline`
- `runningTarget = <this command's resolved main-run target per ptp-agent-roles>`

The skill drives the full loop. For each iteration's review pass it runs the rubric authored in `commands/review-plan.md` — the exhaustive eight-condition block-list plus the closed must-not-require list, referenced here and never restated — in that file's order: one `scripts/ptp-check.js` run for validation, lint and sizes (its fallbacks included), then exactly one model review pass returning all of the iteration's findings in one structured emission. The banned-manual-task check rides inside the "a task is not agent-executable, or is not verifiable by an automated check" blocking condition. After confirmation, confirmed findings are fixed via minimal targeted edits and one `scripts/ptp-check.js` run is the per-iteration verification.

**Gate:** If Phase 1 terminates in **any** non-`DONE` state — `ITERATION CAP REACHED` or `ARTIFACT BUDGET EXCEEDED` — **STOP** here. Report the Phase 1 outcome and open findings. Do NOT start Phase 2. **Print the aggregate review tally table on this path too** (*Combined summary* item 3): this STOP short-circuits the combined summary but **not** the table — the same carve-out the combined marker write makes. After `ITERATION CAP REACHED` the user should resolve the remaining artifact issues (e.g., by returning to `/ptp:plan`) and then re-run `/ptp:review-plan-full` or run `/ptp:review-plan-loop` directly. After `ARTIFACT BUDGET EXCEEDED` the remedy is a **split**, not another review: recommend `/ptp:plan-multiple <change-id>`, passing the resolved **id** so `plan-multiple` enters re-cut mode and replaces this change with its children rather than allocating a new epic. Neither state is a silent failure, and neither is convergence.

**Size-halt outcome.** On `ARTIFACT BUDGET EXCEEDED` and `PHASE 2 ARTIFACT BUDGET EXCEEDED`, the report and the outcome returned to this command's caller carry these items from the halted phase:

- its halt reason and any documents that reason names, as its loop reports them;
- its open findings (`openFindings`), as its loop returned them: `None` when the list is empty, `unknown` when no list was returned;
- on `ARTIFACT BUDGET EXCEEDED` only, this fixed line, even when the reviewer gate would have skipped Phase 2: `Second reviewer never ran: Phase 1 halted on the artifact budget.`

Both states recommend `/ptp:plan-multiple <change-id>` and never invoke it.

### Phase 2 — reviewer-agent artifact-review loop

**Reviewer gate (per `ptp-codex-mode`).** Before starting Phase 2, apply the symmetric decision contract from the `ptp-codex-mode` skill to the reviewer resolved in Preconditions. The gate applies **only when the reviewer is Codex**; a Claude reviewer is never gated and always runs. If the reviewer is Codex and the decision is to **skip** Codex (`off`, or `auto` with `codex` not on PATH), do **not** start Phase 2: terminate in the mode-skip terminal state **`PHASE 1 DONE — CODEX SKIPPED (mode=…)`** (a green-class, success terminal state) and add the `Codex phase skipped (mode=…)` line to the combined summary. (`required` + `codex` missing already STOPped in Preconditions.)

If and only if Phase 1 terminates with `DONE` **and** the gate permits the reviewer phase, invoke the `ptp-review-loop` skill with:

- `kind = artifact`
- `reviewer = <the dispatch of the agent playing reviewer>` (`codex` by default; `ptp` when `roles.main=codex`)
- `change-id = $ARGUMENTS`
- `fixDispatch = inline`
- `runningTarget = <this command's resolved main-run target per ptp-agent-roles>`
- `trimmedDocuments = <Phase 1's returned `trimmedDocuments`, or an empty list when none was returned>`

The skill drives the full loop. When the reviewer is Codex, each iteration's review pass runs the `codex-review-plan.md` closed-book protocol inline: you (the caller) read all artifacts, run `scripts/ptp-check.js` once with the fallbacks of that file, collect cited source excerpts, build a single self-contained prompt with all of this inlined, and pipe it to `codex exec -s read-only` over stdin (assembled per the `ptp-codex-mode` flag-append rule — `-m`/`-c` always sent before the trailing `-`, from `ptp-codex-mode`'s Codex lookup chain for family `plan-review`). Findings are confirmed via `ptp-receiving-code-review` (or `superpowers:receiving-code-review` when the skill-set directive names `tdd-plugin=superpowers`) before any artifact is touched.

**Note:** Phase 2 starts with fresh loop state, with one exception: the `trimmedDocuments` names above. The list is this change's and this run's only: it is held in the conversation and never written to a stage record. What it does is the loop's rule; this orchestrator measures, trims and halts nothing itself. The `rejected_findings` list from Phase 1 does NOT carry over into Phase 2 — the reviewer agent is an independent reviewer and its findings should be evaluated on their own merits.

### Combined summary

After both phases complete, report:

1. Phase 1 summary (per-iteration table, total fixes, rejected/carry-over set, terminal state).
2. Phase 2 summary (same) — or, if Codex was mode-skipped, the `Codex phase skipped (mode=…)` line in place of a Phase 2 table. On `PHASE 2 ARTIFACT BUDGET EXCEEDED`, add Phase 2's halt reason and open findings per *Size-halt outcome*.
3. The aggregate **review tally**, rendered in the shared tally format
   (`skills/ptp-review-loop/references/review-tally-table.md`) over the aggregate built by
   `ptp-review-loop`'s **### Combined review tally** rule — cited, not restated here. It is printed at
   **every** terminal state this command can reach (`BOTH PHASES DONE`,
   `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `PHASE 2 ITERATION CAP REACHED`,
   `PHASE 2 ARTIFACT BUDGET EXCEEDED`, and the Phase-1 `ITERATION CAP REACHED` /
   `ARTIFACT BUDGET EXCEEDED` reached through the *Gate* STOP above), after the two phase summaries and
   before the verdict.
4. Overall verdict: BOTH PHASES DONE (both converged), PHASE 1 DONE — CODEX SKIPPED (mode=…) (Phase 1 converged, Codex intentionally skipped by `codex.mode` — a success state), PHASE 2 ITERATION CAP REACHED (Phase 1 converged, Phase 2 did not), or PHASE 2 ARTIFACT BUDGET EXCEEDED (Phase 1 converged, Phase 2 halted on the artifact budget). The Phase-1 `ITERATION CAP REACHED` and `ARTIFACT BUDGET EXCEEDED` states are reported under their own names by the *Gate* STOP above.
5. Next command:
   - If BOTH PHASES DONE → `/ptp:apply $ARGUMENTS` (or `/ptp:review-full $ARGUMENTS` if implementation is already complete).
   - If PHASE 1 DONE — CODEX SKIPPED → `/ptp:apply $ARGUMENTS` (the main phase signed off on the artifacts; Codex was skipped by mode — a successful single-reviewer run, not a halt). To add the Codex artifact reviewer, set `codex.mode` via `/ptp:config` (and install `codex`) then run `/ptp:codex-review-plan-loop $ARGUMENTS`.
   - If PHASE 2 ITERATION CAP REACHED → resolve remaining Codex artifact findings (e.g., `/ptp:review-fix`), then re-run `/ptp:review-plan-full $ARGUMENTS` or run `/ptp:codex-review-plan-loop $ARGUMENTS` directly.
   - If ARTIFACT BUDGET EXCEEDED or PHASE 2 ARTIFACT BUDGET EXCEEDED → `/ptp:plan-multiple <change-id>` (the resolved id, so re-cut mode applies). Do **not** recommend another review round; the artifact is over budget or still growing, and more review rounds is the thing that failed.

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.

### Review-convergence marker (single combined write)

This orchestrator drives **both** phase loops with **`deferMarker = true`** (per `ptp-review-loop`'s **## Review-convergence marker** section), so **no phase writes the marker itself** — each phase returns its terminal outcome (`terminalState`, `reviewer`, `iterations`, `minSeverity`, `reviewTally`, `openFindings`, `trimmedDocuments`) to this orchestrator. After the run resolves (after Phase 2, or after Phase 1 if Phase 2 is gated off), the orchestrator performs **exactly ONE** combined `stages/plan.json` write per the combined-outcome rule:

- `reviewers` = the **union of phases that actually ran**, each named by the phase rather than by the agent that ran it — the main phase alone (`["ptp"]`) if Phase 1 capped (Phase 2 never ran) or a Codex reviewer was mode-skipped, else both phases that ran (`["ptp","codex"]`). The same two values are written in either `roles.main` direction; the agent that filled each role travels separately, in the result's `mainAgent`/`reviewerAgent`. Readers accept the legacy literal `"superpowers"` as naming the same identity as `"ptp"`.
- `terminalState` = that of the **last phase that ran** (`converged` if the last phase that ran reached `DONE`, else `cap-reached` — which is what an `ARTIFACT BUDGET EXCEEDED` phase records, the marker's two-value domain being unchanged and the state's distinctness living in the report and this command's returned verdict).
- `iterations` = the **last phase's** iteration count.
- `minSeverity` = the **last phase that ran**'s severity threshold (lowercase canonical), the same last-phase rule as `iterations`. In the normal case both phases resolve the same value and the rule is a no-op.
- `dispatch` = one entry per phase that ran, keyed as in `reviewers`, filled by this orchestrator itself per `skills/ptp-run-at-model/references/dispatch-record.md`.
- `reviewTally` = **the same aggregate** *Combined summary* item 3 renders, built by `ptp-review-loop`'s **### Combined review tally** rule — cited, not restated. Only its two marker-side consequences are stated here: it is **not** resolved last-phase-wins the way `iterations` / `minSeverity` above are, and, whenever the field is written at all, its key set equals `reviewers`. It rides the **same single atomic write** below — **no second write**, no additional file, no change to the write-temp-then-rename protocol. Any `unknown` the table prints is a **print-side** rendering only: the written record instead follows the `stage-records` capability's **unproducible-tally rule**, per `ptp-review-loop`'s **## Review-convergence marker** *omit, never fabricate* note, which also owns where the omission is reported; the note is reported but not fatal and changes no terminal state. `reviewTally` is non-deciding.

The combined write uses the **same atomic write-temp-then-rename protocol** as `ptp-review-loop`: serialize to a uniquely named temp file in `stages/`, then replace `stages/plan.json` via a replace-if-exists rename only after the complete write succeeds; on any failure clean up the temp file and leave the live marker untouched — so a failed overwrite cannot truncate or corrupt the prior marker. Because every phase defers, there is **never a provisional per-phase marker** on disk: on a **first** review a failed single write leaves **no** marker (status falls back) — never a fabricated single-reviewer marker; on a **re-review** a failed overwrite leaves the **prior run's real marker** (the accepted staleness case; no freshness/expiry mechanism). A marker-write failure is reported but does not change the terminal state. The `/ptp:status` plan-review column reads this `stages/plan.json`.

## Hard rules

- Do **not** spawn a second `ptp-run-at-model` run for the fix pass — this command's orchestration already occupies the one Agent-nesting level.
- Do **not** start Phase 2 if Phase 1 did not terminate with `DONE`.
- Do **not** treat `ARTIFACT BUDGET EXCEEDED` (either phase) as convergence, as a failure to retry, or as a silent stop. It is a **halt with a split recommendation**; report it under its own name and recommend `/ptp:plan-multiple <change-id>`, never another review round and never `/ptp:apply`.
- Do **not** invoke `/ptp:apply`. This loop fixes artifacts, not source code; it is not a substitute for the implementation step.
- Do **not** archive the change. Archiving is always an explicit user action (`/ptp:archive <change-id>`).
- Do **not** auto-commit any edits made during either phase.
- Do **not** fix any finding — especially a Codex finding — that was not independently CONFIRMED against the actual artifact text. Rejected findings stay in the artifacts; their stable keys are carried over within each phase to prevent re-confirmation in subsequent iterations of that phase.
- Do **not** count findings whose only suggested remediation is a manual check or a missing test against convergence in either phase.
- A phase converges on findings **at or above the configured severity threshold**; findings below it are **reported**, not fixed, and do not block convergence. The threshold, its resolution, and the partition rule live in `ptp-review-loop` — this command does not restate them.
- Do **not** review source code in this command. If findings about source code appear, note them as out-of-scope and do not fix them here. Use `/ptp:review-full` for code.
- Do **not** regenerate artifacts via `/ptp:plan`. All artifact fixes are minimal targeted hand-edits only — correct a thin section, add a missing scenario, fill a spec-delta gap.
- Per-iteration verification is one `scripts/ptp-check.js` run, which also gives the sizes. A failing run is reported in the iteration summary but does NOT abort the loop.
- Iteration cap per phase is configurable via `review.maxIterations` in ptp config; default 1. Each phase has its own independent cap.
- Run Codex under `codex exec -s read-only` with the prompt piped over **stdin** (`-`), assembled per the `ptp-codex-mode` flag-append rule (`-m`/`-c` always sent before the trailing `-`, from the Codex lookup chain). Never pass `--full-auto`, `--sandbox workspace-write`, or `--dangerously-bypass-approvals-and-sandbox`.
- You (the caller) assemble the closed-book prompt each Codex iteration — read all artifacts yourself (via Read), run `scripts/ptp-check.js` yourself (via Bash), collect cited source excerpts yourself (via Read/Grep), and inline everything, the whole check output included, into one prompt. Codex runs **no** commands — no `npx`, no network, no installs.
