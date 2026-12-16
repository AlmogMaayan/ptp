# review-prd — spec delta

## MODIFIED Requirements

### Requirement: prd-full command

The system SHALL provide a `/ptp:prd-full` command — the seam-free union of `/ptp:prd` and
`/ptp:review-prd-full` in one uninterrupted flow, the PRD-stage analog of `/ptp:brainstorm-full`. It SHALL
be epic-selector-based (like `/ptp:prd`). Its outer session SHALL, in order: (1) resolve `codex.mode` per
`ptp-codex-mode` FIRST and, under `required` with `codex` not on PATH, STOP immediately with no work done
(no PRD authored, no subagent spawned); (2) resolve the epic selector and, if it resolves to no active
epic, report nothing-to-do and exit without cutting a branch; (3) run the `ptp-branch-guard` preamble (it
writes the PRD). It SHALL then delegate to a `ptp-prd-full` skill that runs Phase A (author the PRD via `ptp-prd`,
writing `openspec/changes/<id>/prd.md`), a prd-gate (read `openspec/changes/<id>/prd.md`; if missing →
STOP and do not enter Phase B, recommending `/ptp:prd <epic>` to debug), and Phase B (run
`ptp-review-prd-full` over the resolved epic with the pre-resolved `codex.mode`) — without a manual
re-invocation between phases. Both phases SHALL run at `opus.high` via `ptp-run-at-model`. The command's
report SHALL include the review tally the `ptp-prd-full` skill relayed at every terminal state:
rendered in the shared review-tally table format where the wrapped review step returned a tally, and
— on the prd-gate STOP, where Phase B never ran — as the non-table line `Review tally: unknown`
instead of a table. The command
SHALL NOT archive, SHALL NOT auto-commit, SHALL NOT re-confirm scope between phases, SHALL NOT re-resolve
the epic in the skill, and SHALL run **no** `openspec validate`. On a green terminal state it SHALL
recommend `/ptp:plan <change-id>`.

#### Scenario: Seam-free author then review

- **WHEN** the user runs `/ptp:prd-full epic:XXXX` on a feature branch with a permitting `codex.mode`
- **THEN** Phase A authors `openspec/changes/<id>/prd.md` via `ptp-prd`, the prd-gate confirms it
  exists, and Phase B runs `ptp-review-prd-full` over the epic without a manual re-invocation, ending in
  a combined terminal state whose green form recommends `/ptp:plan <change-id>`, with the relayed
  review tally printed in the report

#### Scenario: prd-gate blocks Phase B

- **WHEN** Phase A completes but `openspec/changes/<id>/prd.md` is absent
- **THEN** the prd-gate STOPs, Phase B is not entered, and the report recommends `/ptp:prd <epic>` to
  debug, then `/ptp:review-prd-full <epic>`

#### Scenario: Required mode with Codex missing STOPs before any work

- **WHEN** `codex.mode` resolves to `required` and `codex` is not on PATH
- **THEN** the command STOPs immediately with the install-or-change-mode message, authoring no PRD and
  spawning no subagent

#### Scenario: Empty selection — nothing to do, no branch cut

- **WHEN** the selector resolves to no active epic
- **THEN** the command reports nothing-to-do and exits without cutting a branch and without authoring a
  PRD

### Requirement: ptp-prd-full skill

The system SHALL provide a `ptp-prd-full` skill that owns the two-phase author→gate→review orchestration
behind `/ptp:prd-full` (mirroring `ptp-brainstorm-full`). The skill SHALL receive the resolved epic, the
original selector, and the pre-resolved `codex.mode` decision, and SHALL NOT re-run the branch guard,
re-resolve `codex.mode`, or re-allocate/re-resolve the epic. It SHALL run Phase A by invoking `ptp-prd`
via `ptp-run-at-model` at `opus.high` (the wrapped subagent's branch guard a no-op that does not launch
`ptp-branch-prep`), which writes `openspec/changes/<id>/prd.md`; apply the prd-gate (missing
`openspec/changes/<id>/prd.md` → STOP, do not invoke Phase B); and run Phase B by invoking
`ptp-review-prd-full` via `ptp-run-at-model` at `opus.high` with the pre-resolved `codex.mode`. It SHALL
relay terminal states accurately (never collapsing the mode-skip green state), SHALL NOT archive, SHALL
NOT auto-commit, and SHALL run no `openspec validate`. For a multi-epic selector it SHALL run
author→gate→review per epic in sequence. The skill SHALL also relay the per-change review tally
`ptp-review-prd-full` returned, rendering it in its terminal report in the shared
review-tally table format between the Phase B summary and the next-step
recommendation, at **every** terminal state including a non-converged one, and one table per epic
inside that epic's report block on a multi-epic selector. The skill SHALL render the tally as
`unknown` when the wrapped step returned none — notably on the prd-gate STOP, where Phase B never ran
— and SHALL NOT substitute zero counts, recompute the tally from `stages/` records, or re-derive it
from the phase summaries.

#### Scenario: Phase A suppresses the /ptp:prd terminal stop

- **WHEN** the skill runs Phase A
- **THEN** it invokes `ptp-prd` to author the PRD but suppresses `/ptp:prd`'s terminal STOP/next-step so
  the flow continues to the prd-gate

#### Scenario: Skill relays the review terminal state accurately

- **WHEN** Phase B's `ptp-review-prd-full` returns a combined terminal state (including
  `PHASE 1 DONE — CODEX SKIPPED (mode=…)`)
- **THEN** the skill relays it exactly, never collapsing the mode-skip green state into a plain done
  state

#### Scenario: Skill does not redo outer-session work

- **WHEN** the skill is invoked
- **THEN** it does not re-run the branch guard, does not re-resolve `codex.mode`, and does not
  re-allocate or re-resolve the epic — it uses the values passed in by the outer session

#### Scenario: Tally is printed at a non-converged terminal state

- **WHEN** Phase B terminates `ITERATION CAP REACHED` or `PHASE 2 ITERATION CAP REACHED` and
  returned a tally
- **THEN** the skill still prints the relayed tally table, positioned before the next-step
  recommendation, rather than omitting it because the run did not converge

#### Scenario: One tally per epic on a multi-epic selector

- **WHEN** the selector resolves to more than one epic and each epic's Phase B returns its own tally
- **THEN** the skill prints that epic's tally table inside that epic's report block and never merges
  the epics into a single table

#### Scenario: Gate STOP renders the tally as unknown

- **WHEN** the prd-gate STOPs so Phase B never ran and no tally was returned
- **THEN** the skill's terminal report renders the tally as `unknown` and does not print zero counts
