## MODIFIED Requirements

### Requirement: Shared ptp-review-brainstorm-full methodology skill

The system SHALL provide a shared `ptp-review-brainstorm-full` skill that owns the dual-reviewer
**inline-fix convergence loop** brainstorm-review contract as the single source of truth the
`/ptp:review-brainstorm-full` command delegates to. The skill SHALL run a Phase 1 Superpowers
brainstorm loop by invoking `ptp-review-loop` with `kind = brainstorm` and `reviewer = superpowers`,
gate Phase 2 on Phase 1 terminating `DONE` (convergence-based — on any other Phase 1 state the skill SHALL STOP and SHALL NOT start Phase 2), and run a Phase 2 Codex brainstorm loop
(mode-gated per `ptp-codex-mode`) by invoking `ptp-review-loop` with `kind = brainstorm` and
`reviewer = codex` and fresh loop state, except the document names Phase 1 trimmed. Each phase SHALL edit `brainstorm.md` to resolve confirmed
findings, SHALL NOT regenerate the brainstorm via `/ptp:brainstorm`, and SHALL run no `openspec
validate`. The skill SHALL emit a combined terminal state — `BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (a green success
state), `PHASE 2 ITERATION CAP REACHED`, `ITERATION CAP REACHED`, `PHASE 2 ARTIFACT BUDGET EXCEEDED`, or `ARTIFACT BUDGET EXCEEDED` — keeping the
`Codex phase skipped (mode=…)` line non-silent. The skill SHALL NOT archive the change and SHALL NOT
auto-commit. The brainstorm-quality rubric SHALL remain the existing `ptp-review-brainstorm` skill's — only the disposition of findings (inline fix vs. report) changes.

#### Scenario: Phase 1 drives the Superpowers brainstorm loop

- **WHEN** the skill runs Phase 1 over a resolved change
- **THEN** it invokes `ptp-review-loop` with `kind = brainstorm`, `reviewer = superpowers`, and the resolved `change-id`, and the loop drives review→confirm→fix-`brainstorm.md`→verify(N/A) until it terminates `DONE`, `ITERATION CAP REACHED`, or `ARTIFACT BUDGET EXCEEDED`, applying the existing `ptp-review-brainstorm` rubric for the review pass without re-authoring it

#### Scenario: Phase 1 convergence gates Phase 2

- **WHEN** Phase 1 terminates `ITERATION CAP REACHED` or `ARTIFACT BUDGET EXCEEDED`
- **THEN** the skill STOPs, reports the Phase 1 outcome and open findings, and does NOT start Phase 2 — mirroring `/ptp:review-plan-full`'s convergence-based gate

#### Scenario: A missing brainstorm is an unfixable Critical that stops the loop

- **WHEN** Phase 1 finds no `brainstorm.md` to review (the Critical "no brainstorm to review" finding)
- **THEN** the loop cannot fix it (there is nothing to edit and nothing to validate), Phase 1 terminates at the iteration-cap backstop rather than looping forever, the skill recommends authoring the brainstorm via `/ptp:brainstorm <change-id>` first, and Phase 2 does not start

#### Scenario: Phase 2 Codex loop runs only on Phase 1 DONE and a permitting mode

- **WHEN** Phase 1 terminates `DONE` and `codex.mode` permits Codex
- **THEN** the skill invokes `ptp-review-loop` with `kind = brainstorm`, `reviewer = codex`, and fresh loop state (Phase 1 `rejected_findings` do NOT carry over; the names of the documents Phase 1 trimmed do), the loop drives the closed-book Codex review with no `openspec validate`, and confirmed findings are fixed by editing `brainstorm.md`

#### Scenario: Mode-skipped Codex yields the green mode-skip state

- **WHEN** Phase 1 terminates `DONE` and `codex.mode` skips Codex (`off`, or `auto` with `codex` not on PATH)
- **THEN** Phase 2 is not started, the combined terminal state is `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (a green success state), and the `Codex phase skipped (mode=…)` line is reported (never silent)

#### Scenario: Skill edits the brainstorm but never regenerates, validates, archives, or commits

- **WHEN** either phase confirms a finding
- **THEN** the skill fixes it by minimal targeted edits to `brainstorm.md` (corrections only — add a missing option, expand a thin tradeoff, document an assumption), does NOT regenerate the brainstorm via `/ptp:brainstorm`, runs no `openspec validate`, does not archive the change, and does not auto-commit

#### Scenario: Combined summary reports both phases and the next step

- **WHEN** the skill finishes a single-change review
- **THEN** it reports the Phase 1 loop summary (per-iteration table, total fixes, rejected/carry-over set, terminal state), the Phase 2 loop summary or the `Codex phase skipped (mode=…)` line (neither when Phase 1 halted), the combined terminal state, and the next step (`/ptp:plan <change-id>` on `BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`; resolving remaining findings then re-running `/ptp:review-brainstorm-full <change-id>` on a cap; `/ptp:plan-multiple <change-id>` on an artifact budget halt)

#### Scenario: All-changes review reports a summary table then per-unconverged detail

- **WHEN** the skill reviews more than one change in a single run
- **THEN** it reports a summary table mapping each change id to its combined terminal state, followed by a detail block for each change that did not reach `BOTH PHASES DONE` (or the green mode-skip state), with fully-converged changes needing no detail

### Requirement: ptp-brainstorm-full skill

The system SHALL provide a shared `ptp-brainstorm-full` skill that owns the two-phase brainstorm →
review orchestration contract as the single source of truth the `/ptp:brainstorm-full` command
delegates to. The skill receives the allocated change id, the resolved `codex.mode` and targets,
and the already-run branch guard from the command's outer session — it SHALL NOT re-allocate the id
or re-run the branch guard. The skill SHALL: (1) in Phase A, call `ptp-run-at-model` at `target`
to run the brainstorm-production subagent (steps 2–7 of `/ptp:brainstorm`; step 8's STOP and
`/ptp:plan` recommendation are suppressed);
(2) apply the brainstorm-gate (missing `brainstorm.md` → STOP); (3) in Phase B, call
`ptp-run-at-model` at `review-target` to run the `ptp-review-brainstorm-full` skill with the
pre-resolved `codex.mode`. The skill SHALL relay the combined terminal state exactly as
`ptp-review-brainstorm-full` emits it, with correct next-step recommendations. On either artifact budget halt it SHALL print the open findings and recommend a split. The skill SHALL also
relay the per-change review tally `ptp-review-brainstorm-full` returned, rendering it in its terminal
report in the shared review-tally table format between the Phase B summary and the
next-step recommendation, at **every** terminal state including a non-converged one. The skill SHALL
render the tally as `unknown` when the wrapped step returned none and SHALL NOT substitute zero counts, recompute the tally from
`stages/` records, or re-derive it from the phase summaries. The skill SHALL NOT
archive the change, SHALL NOT auto-commit, and SHALL NOT allow Phase B to start if the
brainstorm-gate fails.

#### Scenario: Phase A runs brainstorm production steps and writes brainstorm.md

- **WHEN** the skill runs Phase A for a given request
- **THEN** it calls `ptp-run-at-model` with its `target` input and the brainstorm subagent performs
  the brainstorm-production work (steps 2–7 of `/ptp:brainstorm`) and writes
  `openspec/changes/<id>/brainstorm.md`; step 8's STOP and `/ptp:plan` recommendation are suppressed
  so the outer session can continue to the brainstorm-gate and Phase B

#### Scenario: Brainstorm-gate blocks Phase B on a missing brainstorm

- **WHEN** Phase A completes but `openspec/changes/<id>/brainstorm.md` does not exist
- **THEN** the skill STOPs at the brainstorm-gate and does NOT invoke `ptp-run-at-model` for Phase B

#### Scenario: Phase B runs review-brainstorm-full at opus.high with pre-resolved codex.mode

- **WHEN** Phase A succeeds, the brainstorm-gate passes, and `review-target` is the built-in `opus.high`
- **THEN** the skill calls `ptp-run-at-model` at `opus.high` to run the `ptp-review-brainstorm-full`
  skill, passing the pre-resolved `codex.mode` so the review subagent does not re-resolve it

#### Scenario: Terminal states are relayed accurately

- **WHEN** Phase B terminates in any of its six states
- **THEN** the skill relays the exact terminal state (`BOTH PHASES DONE`, `PHASE 1 DONE — CODEX
  SKIPPED (mode=…)`, `ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`, `ARTIFACT BUDGET EXCEEDED`, `PHASE 2 ARTIFACT BUDGET EXCEEDED`) without collapsing
  or misreporting it

#### Scenario: Tally is printed at a non-converged terminal state

- **WHEN** Phase B terminates `ITERATION CAP REACHED` or `PHASE 2 ITERATION CAP REACHED` and
  returned a tally
- **THEN** the skill still prints the relayed tally table, positioned before the next-step
  recommendation, rather than omitting it because the run did not converge

#### Scenario: Gate STOP renders the tally as unknown

- **WHEN** the brainstorm-gate STOPs so Phase B never ran and no tally was returned
- **THEN** the skill's terminal report renders the tally as `unknown` and does not print zero counts

#### Scenario: A budget halt is relayed with its open findings

- **WHEN** Phase B terminates `ARTIFACT BUDGET EXCEEDED` with one open finding
- **THEN** the terminal report prints that finding, says the second reviewer never ran, and recommends `/ptp:plan-multiple <change-id>`

#### Scenario: Open findings that were not returned show as unknown

- **WHEN** Phase B terminates in a budget halt and returned no open-findings list
- **THEN** the terminal report prints the open findings as `unknown`, never as `None`
