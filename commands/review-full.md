---
description: Review a change's code with both reviewers in sequence, fixing findings inline until convergence
argument-hint: "<change-selector> — id, epic:XXXX, story:NN, or epic:XXXX story:NN"
---

You are running **`/ptp:review-full`** — a two-phase code-review loop that first runs the **main agent's** review loop to convergence, then (when the reviewer gate permits) runs the **reviewer agent's** review loop to convergence, in a single invocation. Resolve `{ main, reviewer }` from `roles.main` via the **`ptp-agent-roles`** skill; at the default `roles.main=claude` the main agent is Claude and the reviewer is Codex, so this is byte-identical to "main-agent loop then Codex loop." Both reviewers must sign off before the change is ready to archive — except when the reviewer gate skips the reviewer phase (only possible for a Codex reviewer: `auto` with `codex` absent, or `off`), in which case a converged main phase alone is a successful single-reviewer run (the skip is reported, never silent). A Claude reviewer (`roles.main=codex`) is never gated and always runs.

## Inputs

Change id: $ARGUMENTS

Resolve `$ARGUMENTS` as a change selector per the `ptp-change-selector` skill; if it resolves to more than one change, run the steps below for each, in story order, reporting per change. Pass the **resolved change id** — never the raw `$ARGUMENTS` selector — into every inner skill and next-command below (`ptp-change-selector` mandates the resolved id; `ptp-review-loop` processes exactly one change per invocation).

## Branch safety (first step)

Both phases apply inline code fixes, so before Phase 1 run the **`ptp-branch-guard`** preamble: check `git rev-parse --abbrev-ref HEAD`; if it is the base branch (`master`/`main`), derive a feature-branch name from the resolved change id (leaf: the change id; shape per `ptp-workspace`) and launch the minimal `ptp-branch-prep` workflow (stash → checkout the base branch → pull → cut the branch) **before** writing anything; if you are already on a feature branch it is a **no-op** — proceed as-is. The full rule lives in the **`ptp-branch-guard`** skill — do not restate it here.

## Preconditions

Check both before Phase 1 begins:

1. **Resolve `{ main, reviewer }` per `ptp-agent-roles`, then resolve the reviewer gate per the `ptp-codex-mode` skill** and apply its symmetric decision contract — do not hard-require Codex here. Phase 1 (the main agent) always runs regardless of mode. The reviewer phase is gated only when the reviewer is Codex: only `required` + `codex` missing **STOPs** (with the install-or-change-mode message); under `auto` + `codex` missing or `off`, Phase 2 is skipped and the run proceeds main-only (see Phase 2 below). A Claude reviewer is never gated and always runs. The full resolution + decision rule lives in the `ptp-codex-mode` skill — do not restate it here.
2. `openspec/changes/<change-id>/` must exist. If it does not, **STOP** and redirect the user to run `/ptp:plan` first.

## What this command does

This entire two-phase orchestration runs **at a deterministic model** via the **`ptp-run-at-model`**
skill at the `apply-review` family default target (`skills/ptp-run-at-model/references/family-default-target.md`; `opus.high` built in). The outer session runs only the abort-guaranteeing preconditions first — the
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

### Phase 1 — main-agent code-review loop

Phase 1 is the **main agent's** review loop (always runs). At the default `roles.main=claude` the main agent is Claude and runs the PTP phase, so pass `reviewer = ptp`; when `roles.main=codex` the main agent is Codex, so pass `reviewer = codex`. Invoke the `ptp-review-loop` skill with:

- `kind = code`
- `reviewer = <the dispatch of the agent playing main>` (`ptp` by default; `codex` when `roles.main=codex` — the `reviewer` input names the review dispatch running the pass, per `ptp-review-loop` **## Inputs**)
- `change-id = <the resolved change id>` (the single id being processed this pass — not the raw `$ARGUMENTS` selector)
- `fixDispatch = inline`
- `runningTarget = <this command's resolved main-run target per ptp-agent-roles>`
- `deferMarker = true` (this orchestrator performs the single combined `stages/code.json` write — see **Review-convergence marker** below)

The skill drives the full loop: per-iteration code review by the main agent, manual/test-only finding filter, rejection carry-over check, confirmation via `ptp-receiving-code-review` (or `superpowers:receiving-code-review` when the skill-set directive names `tdd-plugin=superpowers`), inline fix pass on confirmed findings, test/lint/typecheck verification, and termination at DONE or ITERATION CAP REACHED.

**Gate:** If Phase 1 terminates with `ITERATION CAP REACHED`, **STOP** here. Report the Phase 1 outcome and open findings. Do NOT start Phase 2. Perform the single combined marker write **before** stopping (`terminalState: "cap-reached"`, `gateState: "PHASE1_CAP"`) — see **Review-convergence marker** below. **Print the aggregate review tally table on this path too** (*Combined summary* item 3): this STOP short-circuits the combined summary but **not** the table, exactly as it does not short-circuit the marker write. The user should resolve the remaining issues (e.g., via `/ptp:review-fix`) and then re-run `/ptp:review-full` or run `/ptp:review-loop` directly.

### Phase 2 — reviewer-agent code-review loop

**Reviewer gate (per `ptp-codex-mode`).** Before starting Phase 2, apply the symmetric decision contract from the `ptp-codex-mode` skill to the reviewer resolved in Preconditions. The gate applies **only when the reviewer is Codex**; a Claude reviewer is never gated and always runs. If the reviewer is Codex and the decision is to **skip** Codex (`off`, or `auto` with `codex` not on PATH), do **not** start Phase 2: terminate in the mode-skip terminal state **`PHASE 1 DONE — CODEX SKIPPED (mode=…)`** (a green-class, success terminal state) and add the `Codex phase skipped (mode=…)` line to the combined summary. (`required` + `codex` missing already STOPped in Preconditions.)

If and only if Phase 1 terminates with `DONE` **and** the gate permits the reviewer phase, invoke the `ptp-review-loop` skill with:

- `kind = code`
- `reviewer = <the dispatch of the agent playing reviewer>` (`codex` by default; `ptp` when `roles.main=codex`)
- `change-id = <the resolved change id>` (the single id being processed this pass — not the raw `$ARGUMENTS` selector)
- `fixDispatch = inline`
- `runningTarget = <this command's resolved main-run target per ptp-agent-roles>`
- `deferMarker = true` (as in Phase 1 — no phase writes a marker; this orchestrator writes exactly once)

The skill drives the full loop. When the reviewer is Codex, each iteration's review pass runs the `codex-review.md` protocol inline: you (the caller) read the contract, capture the merge-base diff, run `npx -y openspec validate <change-id> --strict` and relevant tests, build a single closed-book prompt with all of this inlined, and pipe it to `codex exec -s read-only` over stdin (assembled per the `ptp-codex-mode` flag-append rule — `-m`/`-c` always sent before the trailing `-`, from `ptp-codex-mode`'s Codex lookup chain for family `apply-review`). Findings are confirmed via `ptp-receiving-code-review` (or `superpowers:receiving-code-review` when the skill-set directive names `tdd-plugin=superpowers`) before any fix is applied.

**Note:** Phase 2 starts with fresh loop state. The `rejected_findings` list from Phase 1 does NOT carry over into Phase 2 — the reviewer agent is an independent reviewer and its findings should be evaluated on their own merits.

### Combined summary

After both phases complete, report:

1. Phase 1 summary (per-iteration table, total fixes, rejected/carry-over set, terminal state).
2. Phase 2 summary (same) — or, if Codex was mode-skipped, the `Codex phase skipped (mode=…)` line in place of a Phase 2 table.
3. The aggregate **review tally**, rendered in the shared tally format
   (`skills/ptp-review-loop/references/review-tally-table.md`) over the aggregate built by
   `ptp-review-loop`'s **### Combined review tally** rule — cited, not restated here. It is printed at
   **every** terminal state this command can reach (`BOTH PHASES DONE`,
   `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `PHASE 2 ITERATION CAP REACHED`, and the Phase-1
   `ITERATION CAP REACHED` reached through the *Gate* STOP above), after the two phase summaries and
   before the verdict.
4. Overall verdict: BOTH PHASES DONE (both converged), PHASE 1 DONE — CODEX SKIPPED (mode=…) (Phase 1 converged, Codex intentionally skipped by `codex.mode` — a success state), or PHASE 2 ITERATION CAP REACHED (Phase 1 converged, Phase 2 did not).
5. Next command (using the **resolved `<change-id>`** for this pass, not the raw `$ARGUMENTS` selector):
   - If BOTH PHASES DONE → `/ptp:archive <change-id>` (or `/ptp:status` first).
   - If PHASE 1 DONE — CODEX SKIPPED → `/ptp:archive <change-id>` (the main phase signed off; Codex was skipped by mode — this is a successful single-reviewer run, not a halt). To add the Codex reviewer, set `codex.mode` via `/ptp:config` (and install `codex`) then run `/ptp:codex-review-loop <change-id>`.
   - If PHASE 2 ITERATION CAP REACHED → resolve remaining Codex findings (e.g., `/ptp:review-fix`), then re-run `/ptp:review-full <change-id>` or run `/ptp:codex-review-loop <change-id>` directly.

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.

### Review-convergence marker (single combined write)

This orchestrator drives **both** phase loops with **`deferMarker = true`** (per `ptp-review-loop`'s **## Review-convergence marker** section), so **no phase writes the marker itself** — each phase returns its terminal outcome (`terminalState`, `reviewer`, `iterations`, `minSeverity`, `reviewTally`) to this orchestrator. After the run resolves, the orchestrator performs **exactly ONE** `openspec/changes/<change-id>/stages/code.json` write, structurally identical to `/ptp:review-plan-full`'s combined `stages/plan.json` write:

- `kind` = `"code"`.
- `reviewers` = the **union of phases that actually ran**, each named by the phase rather than by the agent that ran it — the main phase alone (`["ptp"]`) if Phase 1 capped (Phase 2 never ran) or a Codex reviewer was mode-skipped, else both phases that ran (`["ptp","codex"]`). The same two values are written in either `roles.main` direction; the agent that filled each role travels separately, in the result's `mainAgent`/`reviewerAgent`. Readers accept the legacy literal `"superpowers"` as naming the same identity as `"ptp"`.
- `terminalState` = that of the **last phase that ran** (`converged` if it reached `DONE`, else `cap-reached`).
- `iterations` = the **last phase's** iteration count.
- `minSeverity` = the **last phase that ran**'s severity threshold (lowercase canonical), the same last-phase rule as `iterations`.
- `dispatch` = one entry per phase that ran, keyed as in `reviewers`, filled by this orchestrator itself per `skills/ptp-run-at-model/references/dispatch-record.md`.
- `gateState` = **this run's own terminal outcome**, not merely the verdict list *Combined summary* item 4 renders: `BOTH_PHASES_DONE`, `PHASE1_DONE_CODEX_SKIPPED`, or `PHASE2_CAP` for the three verdicts reached past the Phase-1 gate, **plus `PHASE1_CAP`** for the Phase-1-cap path, which **STOPs at the *Gate*** before that summary is ever reached. **The write happens on that STOP path too** — with `terminalState: "cap-reached"` and `gateState: "PHASE1_CAP"` — so the marker always records the last review that ran and how it ended. A `cap-reached` marker authorizes no skip, so writing it is free of risk.
- `fingerprint` = computed per `skills/ptp-review-loop/references/code-marker-fingerprint.md`, **after the run's last fix edit and final verification, immediately before the write**, so it describes the state the reviewer signed off. If it cannot be computed, the marker is still written with the field **omitted entirely** and the omission noted — never a partial or fabricated fingerprint.
- `reviewTally` = **the same aggregate** *Combined summary* item 3 renders, built by `ptp-review-loop`'s **### Combined review tally** rule — cited, not restated. Only its two marker-side consequences are stated here: it is **not** resolved last-phase-wins the way `iterations` / `minSeverity` above are, and, whenever the field is written at all, its key set equals `reviewers`. It rides the **same single atomic write** below — **no second write**, no additional file, no change to the write-temp-then-rename protocol. Any `unknown` the table prints is a **print-side** rendering only: the written record instead follows the `stage-records` capability's **unproducible-tally rule**, per `ptp-review-loop`'s **## Review-convergence marker** *omit, never fabricate* note, which also owns where the omission is reported; the note is reported but not fatal and changes no terminal state. `reviewTally` is non-deciding: it is no input to the skip predicate and no input to the `fingerprint`.

**The two *Preconditions* STOPs write NO marker** — neither the `required` + `codex` missing STOP for a Codex reviewer, nor the missing-change-folder STOP. Both abort **before Phase 1 begins**, so **no phase ran**: `reviewers` (the reviewer(s) that **actually ran**) and `iterations` (the last phase that ran's count, **≥ 1**) have no value the marker schema admits, and writing one would fabricate them **and** clobber a prior valid marker over an environment problem that recurs identically for every change in a run. This is **not** an exception to the *Gate*'s `PHASE1_CAP` write, which records a Phase 1 that **ran** and hit its iteration cap; it is the same rule stated from the other side — a marker records a review that resolved, and an aborting precondition resolved nothing. `agents/ptp-review.md`, the structurally identical surface, states the same exclusion for its own equivalent return.

The combined write uses the **same atomic write-temp-then-rename protocol** as `ptp-review-loop`: serialize to a uniquely named temp file in `stages/`, then replace `stages/code.json` via a replace-if-exists rename only after the complete write succeeds; on any failure clean up the temp file and leave the live marker untouched. Because every phase defers, there is **never a provisional per-phase marker** on disk: on a **first** review a failed single write leaves **no** marker (a consumer falls back to running the review) — never a fabricated single-reviewer marker; on a **re-review** a failed overwrite leaves the **prior run's real marker** (whose fingerprint now almost certainly mismatches, so it authorizes nothing). **A marker-write failure is reported but never changes the terminal state this run reached.** No `/ptp:status` column reads `stages/code.json`.

## Hard rules

- Do **not** spawn a second `ptp-run-at-model` run for the fix pass — this command's orchestration already occupies the one Agent-nesting level.
- Do **not** start Phase 2 if Phase 1 did not terminate with `DONE`.
- Do **not** skip the combined `stages/code.json` write on a `cap-reached` outcome — **including the Phase-1 cap**, whose `STOP` at the *Gate* short-circuits the combined summary but **not** the write. A cap-reached marker is still written; it simply never authorizes a skip.
- Do **not** write a marker on either *Preconditions* STOP (`required` + `codex` missing, or a missing change folder). Those abort before Phase 1 runs, so there is no review to record and no schema-valid `reviewers` / `iterations` to record it with — and a fabricated one would overwrite a prior valid marker.
- Do **not** invoke `/ptp:apply`. Code fixes are applied inline by each loop phase.
- Do **not** archive the change. Archiving is always an explicit user action (`/ptp:archive <change-id>`).
- Do **not** auto-commit any edits made during either phase.
- Do **not** fix any finding that was not independently CONFIRMED during the confirmation step. Rejected findings stay in the code; their stable keys are carried over within each phase to prevent re-confirmation in subsequent iterations of that phase.
- Do **not** count findings whose only suggested remediation is a manual check or a missing test against convergence in either phase.
- A phase converges on findings **at or above the configured severity threshold**; findings below it are **reported**, not fixed, and do not block convergence. The threshold, its resolution, and the partition rule live in `ptp-review-loop` — this command does not restate them.
- Do **not** edit spec deltas or planning artifacts (`proposal.md`, `design.md`, `tasks.md`) in this command — this is a code-review loop. Use `/ptp:review-plan-full` for artifact fixes.
- Iteration cap per phase is configurable via `review.maxIterations` in ptp config; default 1. Each phase has its own independent cap.
- Run Codex under `codex exec -s read-only` with the prompt piped over **stdin** (`-`), assembled per the `ptp-codex-mode` flag-append rule (`-m`/`-c` always sent before the trailing `-`, from the Codex lookup chain). Never pass `--full-auto`, `--sandbox workspace-write`, or `--dangerously-bypass-approvals-and-sandbox`.
- You (the caller) assemble the closed-book prompt each Codex iteration — capture the merge-base diff (via Bash), run `openspec validate` yourself (via Bash), read all relevant source files yourself (via Read), and inline everything into one self-contained prompt. Codex runs no commands — no `npx`, no network, no installs.
