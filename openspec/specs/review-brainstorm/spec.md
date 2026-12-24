# review-brainstorm Specification

## Purpose
TBD - created by archiving change 0011_01_review-brainstorm-command. Update Purpose after archive.

## Requirements

### Requirement: Read-only brainstorm-review command

The system SHALL provide a read-only `/ptp:review-brainstorm` command that audits a change's
`brainstorm.md` for quality before it is transcribed into OpenSpec artifacts — the gate one step
earlier than `/ptp:review-plan`, sitting between `/ptp:brainstorm` and `/ptp:plan`. The command
SHALL be a thin entry point that delegates its review methodology to a shared
`ptp-review-brainstorm` skill. The command SHALL run its review work at `opus.high` via the
`ptp-run-at-model` skill. The command SHALL be read-only: it SHALL NOT run `ptp-branch-guard`,
SHALL NOT perform any git operation, SHALL NOT edit, fix, or write any file (including the
brainstorm), and SHALL NOT invoke or trigger any other ptp command.

#### Scenario: Command delegates the review work at opus.high and stops

- **WHEN** the user runs `/ptp:review-brainstorm` with a change selector
- **THEN** the command runs its outer abort-preconditions, then invokes `ptp-run-at-model` with
  target `opus.high` to run the `ptp-review-brainstorm` skill over the resolved scope, and relays
  the subagent's terminal result without editing any file

#### Scenario: Command is exempt from the branch guard

- **WHEN** `/ptp:review-brainstorm` runs on any branch (including `master`)
- **THEN** the command does not invoke `ptp-branch-guard`, does not switch or create a branch, and
  performs no git operation

#### Scenario: Empty argument reviews all active changes' brainstorms

- **WHEN** the user runs `/ptp:review-brainstorm` with no argument
- **THEN** the command reviews every active change's `brainstorm.md`, mirroring `/ptp:review-plan`'s
  empty-argument review-all-active default

#### Scenario: Command triggers no other ptp command

- **WHEN** `/ptp:review-brainstorm` completes its review
- **THEN** it recommends the next command in text (`/ptp:plan <change-id>` on PASS, or re-running
  `/ptp:brainstorm` on WARN/FAIL) but does not invoke `/ptp:plan`, `/ptp:brainstorm`, or any other
  ptp command itself

### Requirement: Shared ptp-review-brainstorm methodology skill

The system SHALL provide a shared `ptp-review-brainstorm` skill that owns the brainstorm-review
methodology as the single source of truth the `/ptp:review-brainstorm` command delegates to. The
skill SHALL locate the brainstorm file, apply a brainstorm-specific rubric, classify findings,
assign a verdict, and report findings with a next-step recommendation, editing nothing.

The brainstorm rubric SHALL be a semantic-sufficiency rubric aligned with the artifact rubric owned by
`commands/review-plan.md`. It SHALL check that the brainstorm records the **decision**, the
alternatives that were **materially** available, and the assumptions taken. It SHALL NOT require a
fixed number of options, SHALL NOT require a fixed set of tradeoff axes per option, and SHALL NOT
require boilerplate sections populated with `None`. Where no material design choice existed, a
brainstorm recording a single direction SHALL be sufficient without an "only one viable" incantation;
what SHALL block is a brainstorm that omits an alternative a reader can see was materially available,
or that fails to state a usable decision.

The rubric SHALL also carry four decision-quality checks that the agent holding the reviewer role
actively runs: **A, missed impact** (omitted flows, entry points, consumers, state transitions,
permissions, caches, background work, parallel functionality, or downstream effects); **B,
unnecessary complexity** (new services, managers, interfaces, persistence, state, config, duplicate
abstractions, extra UI steps, or parallel mechanisms, asking why the existing architecture cannot own
the behavior); **C, flow correctness** (stale state, other views not updating, reload breaking,
alternate paths bypassing the mechanism, wrong permissions, an unnecessary extra action, failure or
retry inconsistency, or technical success without the requested behavior); and **D, wrong-approach
counterexample** (a realistic scenario in which the approach is consistent and implementable yet the
requested outcome is not delivered). The rubric SHALL apply identically under every `tdd-plugin`
value and to every reviewer dispatch.

Every finding SHALL state the specific problem, its evidence from the repository or the flow, why it
matters to the requested behavior, and the minimal correction or question. The rubric SHALL separate
defects from preferences: a preference between equivalent designs SHALL NOT be reported, and a
materially simpler approach on the existing architecture that delivers the same behavior SHALL be
reported as a defect. A finding the reviewer cannot evidence from the material it holds SHALL be
phrased as a question and SHALL NOT be classified High.

The skill SHALL block only on: a missing or placeholder brainstorm; a missing decision; a materially
available alternative that is neither compared nor named; a decision unusable as a handoff to
`/ptp:plan` (apply-level direction would have to be re-decided); an internal contradiction;
coexisting current and obsolete truth; a check-A missed impact; a check-B unnecessary complexity; a
check-C flow defect; or a check-D counterexample. It SHALL NOT block on prose depth, option count,
section count, or a preference.

#### Scenario: Brainstorm located change-scoped first, general fallback

- **WHEN** the skill reviews a named change
- **THEN** it prefers `openspec/changes/<change-id>/brainstorm.md` (the `/ptp:brainstorm` output),
  and only if that change-scoped file is absent does it fall back to a general
  `openspec/brainstorms/*-brainstorm.md` (the `/ptp:brainstorm-only` output) — and only when **exactly
  one** such general file is unambiguously associated with the change (it names the change id or its
  story/epic token in its filename or body); zero matches or two-or-more matches yield no fallback
  (see the missing-brainstorm scenario), mirroring `/ptp:plan`'s Preconditions ordering

#### Scenario: Missing brainstorm is a Critical finding

- **WHEN** a selector names a change but no `openspec/changes/<change-id>/brainstorm.md` exists and
  no unambiguous general brainstorm is associated
- **THEN** the skill records a Critical "no brainstorm to review" finding, assigns the FAIL verdict,
  and recommends running `/ptp:brainstorm <change-id>` first

#### Scenario: Semantic-sufficiency rubric is applied

- **WHEN** the skill audits a brainstorm that exists
- **THEN** it checks that the file is non-placeholder; that a decision is stated; that every
  materially available alternative is named with the reason it was not taken; that autonomous
  assumptions are recorded; and that the decision is a usable handoff to `/ptp:plan` — and it does
  **not** check for a fixed option count, a fixed set of tradeoff axes, or the presence of any
  particular section heading

#### Scenario: A single-direction brainstorm with no material choice passes

- **WHEN** the skill audits a brainstorm that records one direction because no material design choice
  existed, and states the decision and its assumptions
- **THEN** no finding is raised on account of there being only one option, and no "only one viable"
  incantation is required

#### Scenario: An omitted material alternative blocks

- **WHEN** the skill audits a brainstorm that takes one direction while a materially different
  direction was plainly available and is neither named nor dismissed
- **THEN** the skill records a High finding naming the omitted alternative

#### Scenario: A missed impact that breaks the behavior is High

- **WHEN** the brainstorm changes how a record is stored and omits a consumer that reads the old shape
- **THEN** the skill records a High check-A finding citing that consumer and naming the minimal correction

#### Scenario: A flow defect is High

- **WHEN** the chosen design updates state that a reload or an alternate path would bypass
- **THEN** the skill records a High check-C finding naming the flow step that breaks

#### Scenario: A simpler existing mechanism is a defect

- **WHEN** the brainstorm adds a new settings file while an existing layered config key could own the behavior
- **THEN** the skill records a High check-B finding naming the existing mechanism, not a Low preference

#### Scenario: A counterexample is Medium unless it defeats the outcome

- **WHEN** the reviewer finds a realistic scenario that only raises risk for a consistent design
- **THEN** it records a Medium check-D finding, and it records High only when the scenario shows the approach cannot deliver the requested outcome

#### Scenario: Equivalent designs raise no finding

- **WHEN** the reviewer prefers a different but behaviorally equivalent design
- **THEN** no finding is reported

#### Scenario: An unevidenced finding is a question

- **WHEN** the reviewer suspects a missed impact it cannot evidence from the material it holds
- **THEN** it records the finding as a question at Medium, never High

#### Scenario: Findings classified with the review vocabulary

- **WHEN** the skill records findings
- **THEN** each finding is classified **Critical** (brainstorm missing entirely), **High**
  (placeholder/empty content, no stated decision, an omitted materially available alternative, an
  internal contradiction, coexisting current and obsolete truth, an unusable handoff, a check-B
  defect, a check-A impact that breaks the requested behavior, a check-C flow defect, or a check-D
  counterexample showing the approach cannot deliver the outcome), **Medium** (undocumented
  assumptions, a usable-but-gappy handoff, a check-D counterexample that only raises risk, a check-A
  impact that only raises risk, or an unevidenced decision-quality question), or **Low** (wording,
  formatting, ordering nits)

#### Scenario: Verdict assigned from finding severities

- **WHEN** the skill has classified all findings for a brainstorm
- **THEN** it assigns **PASS** when there is no Critical or High finding, **WARN** when a High is
  present but no Critical, and **FAIL** when any Critical is present

#### Scenario: No openspec validate step is run

- **WHEN** the skill reviews a brainstorm
- **THEN** it does NOT run `openspec validate`, because a brainstorm precedes any proposal or spec
  delta and there is nothing to validate; the skill states this omission explicitly as a deliberate
  difference from `/ptp:review-plan`

#### Scenario: Report recommends the next step without fixing

- **WHEN** the skill finishes a single-change review
- **THEN** it groups findings by severity, states the verdict, and recommends the next step
  (`/ptp:plan <change-id>` on PASS; re-running `/ptp:brainstorm` to revise on WARN/FAIL), and it does
  NOT edit or fix the brainstorm

#### Scenario: All-changes review reports a summary table then per-non-PASS detail

- **WHEN** the skill reviews more than one change in a single run
- **THEN** it reports a summary table mapping each change id to its PASS/WARN/FAIL verdict and finding
  counts, followed by a detail block for each non-PASS change, with PASS changes needing no detail

### Requirement: Read-only dual-reviewer brainstorm-review command

The system SHALL provide a write-capable `/ptp:review-brainstorm-full` command — the dual-reviewer
(Superpowers + Codex) variant of `/ptp:review-brainstorm` — that audits a change's `brainstorm.md`
with two independent reviewers as **inline-fix convergence loops**, editing `brainstorm.md` to
resolve confirmed findings until each phase converges to zero confirmed findings or the configured
iteration cap is reached. The command SHALL be a thin entry point that delegates its dual-reviewer
loop methodology to a shared `ptp-review-brainstorm-full` skill, and SHALL run that work at
`opus.high` via the `ptp-run-at-model` skill. Because both phases apply inline edits, the command
SHALL run the `ptp-branch-guard` preamble before any write: on `master` it SHALL derive a branch whose
leaf is `<change-id>`, per the branch-name shape the `workspace` capability owns, and launch the
minimal `ptp-branch-prep` workflow before writing anything; on a feature branch it SHALL be a no-op.
Before delegating, the command SHALL run its outer
abort-preconditions: selector disambiguation that STOPs and asks the user, resolution of `codex.mode`
per the `ptp-codex-mode` skill (and under `codex.mode = required` with `codex` not on PATH it SHALL
STOP with the install-or-change-mode message), and a check that `openspec/changes/<change-id>/`
exists (STOP and redirect to `/ptp:plan` if missing). The command SHALL NOT run `openspec validate`
(a brainstorm precedes any proposal or spec delta, so there is nothing to validate — the one
deliberate divergence from `/ptp:review-plan-full`), SHALL NOT archive the change, SHALL NOT
auto-commit, and SHALL NOT regenerate the brainstorm via `/ptp:brainstorm`. It SHALL run Codex only
under `codex exec -s read-only` with the prompt over stdin, and Codex SHALL run no commands.

#### Scenario: Command delegates the dual-reviewer loop at opus.high

- **WHEN** the user runs `/ptp:review-brainstorm-full` with a change selector, `openspec/changes/<change-id>/` exists, and `codex.mode` permits Codex
- **THEN** the command runs the `ptp-branch-guard` preamble and its outer abort-preconditions, then invokes `ptp-run-at-model` with target `opus.high` to run the `ptp-review-brainstorm-full` skill over the resolved scope, and relays the subagent's combined terminal result

#### Scenario: Command runs the branch guard before editing

- **WHEN** `/ptp:review-brainstorm-full` runs on `master`
- **THEN** the command derives a branch whose leaf is `<change-id>`, per the branch-name shape the `workspace` capability owns, and launches the minimal `ptp-branch-prep` workflow (stash → checkout master → pull → cut the branch) before any edit to `brainstorm.md`; on a feature branch the guard is a no-op and the command proceeds as-is

#### Scenario: Missing change folder stops and redirects to plan

- **WHEN** `/ptp:review-brainstorm-full` names a change whose `openspec/changes/<change-id>/` folder does not exist
- **THEN** the command STOPs in its outer preconditions and redirects the user to run `/ptp:plan` first, spawning no subagent

#### Scenario: Required mode with missing Codex stops in the outer preconditions

- **WHEN** `/ptp:review-brainstorm-full` runs with `codex.mode = required` and `codex` is not on PATH
- **THEN** the command STOPs in its outer preconditions with the install-Codex-or-change-mode message and spawns no subagent

#### Scenario: Auto-missing or off mode skips Phase 2 and reports the mode-skip terminal state

- **WHEN** `/ptp:review-brainstorm-full` runs with `codex.mode = off`, or with `codex.mode = auto` and `codex` not on PATH
- **THEN** Phase 2 (the Codex loop) is skipped, the run proceeds Superpowers-only, the summary contains the non-silent `Codex phase skipped (mode=…)` line, and the combined terminal state is `PHASE 1 DONE — CODEX SKIPPED (mode=…)` when Phase 1 converged to `DONE`

#### Scenario: Command runs no openspec validate

- **WHEN** `/ptp:review-brainstorm-full` runs either phase
- **THEN** it runs no `openspec validate` step at any point, because a brainstorm precedes any proposal or spec delta — the deliberate divergence from `/ptp:review-plan-full`, stated explicitly

#### Scenario: Command recommends the next step without archiving or committing

- **WHEN** `/ptp:review-brainstorm-full` completes
- **THEN** it recommends the next command in text (`/ptp:plan <change-id>` on `BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`; resolving remaining findings then re-running on a `ITERATION CAP REACHED` / `PHASE 2 ITERATION CAP REACHED`), does not archive the change, does not auto-commit, and does not regenerate the brainstorm via `/ptp:brainstorm`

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

### Requirement: brainstorm-full command

The system SHALL provide a `/ptp:brainstorm-full` command that combines `/ptp:brainstorm` and
`/ptp:review-brainstorm-full` into one uninterrupted flow: it runs the brainstorm phase first
(allocates a change id, produces `brainstorm.md`), then — without a manual re-invocation — continues
into the dual-reviewer brainstorm-review loop. The command SHALL be a thin entry point that
delegates its two-phase orchestration to a shared `ptp-brainstorm-full` skill. The command SHALL
resolve `codex.mode` once up front per the `ptp-codex-mode` skill: under `required` with `codex`
not on PATH it SHALL STOP with the install-or-change-mode message before any work; under `auto` or
`off` it SHALL proceed. The command SHALL allocate the change id in the outer session per the
`ptp-change-selector` skill (§4 epic allocation), then run the `ptp-branch-guard` preamble before
any file write: on `master` it SHALL derive a branch whose leaf is `<change-id>`, per the branch-name
shape the `workspace` capability owns, and launch the minimal `ptp-branch-prep` workflow; on a feature
branch it SHALL be a no-op. The command's report SHALL
include the review tally the `ptp-brainstorm-full` skill relayed at every terminal state: rendered in
the shared review-tally table format where the wrapped review step returned a tally, and — on the
brainstorm-gate STOP, where Phase B never ran — as the non-table line `Review tally: unknown`
instead of a table. The command SHALL NOT archive
the change, SHALL NOT auto-commit, and SHALL NOT re-confirm scope between phases.

#### Scenario: Happy path — brainstorm then review without stopping

- **WHEN** the user runs `/ptp:brainstorm-full <request>` on a feature branch with `codex.mode`
  permitting Codex
- **THEN** the command allocates a change id, runs the brainstorm phase (producing `brainstorm.md`),
  checks the brainstorm-gate, runs the dual-reviewer review loop, and reports the combined terminal
  state and the relayed review tally — all without requiring a manual re-invocation in between

#### Scenario: Required codex.mode with missing codex stops before any work

- **WHEN** `/ptp:brainstorm-full` runs with `codex.mode = required` and `codex` is not on PATH
- **THEN** the command STOPs in its outer preconditions with the install-Codex-or-change-mode message
  and writes no files

#### Scenario: Brainstorm-gate stops before review if brainstorm.md is missing

- **WHEN** the brainstorm phase completes but `openspec/changes/<id>/brainstorm.md` is not present
- **THEN** the command STOPs at the brainstorm-gate and does NOT enter the review phase, recommending
  `/ptp:brainstorm <change-id>` to debug

#### Scenario: Green terminal state recommends /ptp:plan

- **WHEN** the review phase terminates `BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`
- **THEN** the command recommends `/ptp:plan <change-id>` as the next step

#### Scenario: Iteration cap recommends re-running review-brainstorm-full

- **WHEN** the review phase terminates `ITERATION CAP REACHED` or `PHASE 2 ITERATION CAP REACHED`
- **THEN** the command recommends fixing open findings then re-running `/ptp:review-brainstorm-full
  <change-id>` (not `/ptp:brainstorm-full` — the brainstorm is already written), and prints the
  relayed review tally alongside that recommendation

#### Scenario: Command is the producer-orchestrator — allocates the change id

- **WHEN** the user passes a free-text request to `/ptp:brainstorm-full`
- **THEN** the command allocates a new epic container id `XXXX_00_<desc>` per `ptp-change-selector` §4
  epic allocation, and uses that same id for both the brainstorm phase and the review phase

#### Scenario: A full id is kept verbatim

- **WHEN** the user passes an existing story id `XXXX_NN_<desc>` to `/ptp:brainstorm-full`
- **THEN** the command allocates nothing and both phases run on that story's own `brainstorm.md`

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

### Requirement: Brainstorm review falls back to the epic container

`ptp-review-brainstorm` SHALL locate a resolved story's brainstorm by the `ptp-change-selector` epic-level file lookup: the story's own `brainstorm.md` first, then its epic container's, and only then the general `openspec/brainstorms/` fallback.  When several resolved changes locate the same container file in one run, the run SHALL review that file once and report it under the lowest story.  `ptp-review-brainstorm-full` SHALL apply its fixes to the located file.

#### Scenario: A planned story reviews its container brainstorm

- **WHEN** `/ptp:review-brainstorm 0091_01_add-export` runs, that folder has no `brainstorm.md`, and `0091_00_add-export/brainstorm.md` exists
- **THEN** the container's `brainstorm.md` is reviewed and no "no brainstorm to review" finding is raised

#### Scenario: A container is reviewed once per run

- **WHEN** `/ptp:review-brainstorm epic:0091` resolves to `0091_01_a` and `0091_02_b`, neither has its own `brainstorm.md`, and the container has one
- **THEN** the container's `brainstorm.md` is reviewed once and reported under `0091_01_a`

### Requirement: Brainstorm review and orchestration carry behavior-test fixtures

The plugin SHALL contain `behavior-tests.md` fixtures, in the shape the `skill-behavior-tests`
capability defines, beside `skills/ptp-review-brainstorm/SKILL.md`,
`skills/ptp-brainstorm-full/SKILL.md`, and `skills/ptp-review-brainstorm-full/SKILL.md`, and
`scripts/ptp-skill-behavior-tests.js` SHALL discover and pass all three.

The `ptp-review-brainstorm` fixture SHALL assert each decision-quality check's label, the B and D
trigger questions, each check's severity rule, the concrete-finding rule, the preference rule, and the rubric's section order,
and SHALL carry pressure sections for a missed impact, a flow flaw, an over-engineered design revised
to an existing mechanism, and a reviewer counterexample.

The two orchestration fixtures SHALL assert that the existing orchestration holds: Phase A, the
brainstorm-gate, and Phase B in that order; the Phase 1 main loop, the convergence gate, and the
Phase 2 reviewer loop in that order; role reversal through `ptp-agent-roles`; the
`review.maxIterations` limit and fresh Phase 2 loop state; every combined terminal state; and the
pre-resolved, `ptp-codex-mode`-gated Codex phase.

The `ptp-review-loop` fixture SHALL assert that the `ptp`/`brainstorm` dispatch points to the
`ptp-review-brainstorm` rubric and does not restate its sufficiency list.

#### Scenario: Removing a decision-quality check fails the harness

- **WHEN** check D is deleted from `skills/ptp-review-brainstorm/SKILL.md`
- **THEN** `node scripts/ptp-skill-behavior-tests.js` prints a `FAIL ptp-review-brainstorm` line and exits non-zero

#### Scenario: Reordering the brainstorm-full phases fails the harness

- **WHEN** the brainstorm-gate section of `skills/ptp-brainstorm-full/SKILL.md` is moved after Phase B
- **THEN** `node scripts/ptp-skill-behavior-tests.js` prints a `FAIL ptp-brainstorm-full` line and exits non-zero

#### Scenario: A restated rubric copy in the review loop fails the harness

- **WHEN** the old `semantic-sufficiency check (existence …)` parenthetical returns to `skills/ptp-review-loop/SKILL.md`
- **THEN** `node scripts/ptp-skill-behavior-tests.js` prints a `FAIL ptp-review-loop` line and exits non-zero

### Requirement: brainstorm-full holds one scout map across its phases

`/ptp:brainstorm-full` SHALL parse and strip the `scout:on|off` token before any other use of its
argument text, per `ptp-run-at-model`'s scout
gate, refusing an invalid token before the branch guard, and pass the effective decision to
`ptp-brainstorm-full` as its `scout` input. With the gate
`on`, the skill SHALL run the brainstorm scout pre-step once, in the outer session, on the Phase A
`ptp-run-at-model` call, and SHALL hand that same checked map as part (i) to Phase A and to the
Phase B call, never re-running the scout for Phase B. Before Phase B it SHALL omit part (i), with
the pre-step's one-line omission note, when a map line cites a path inside the change's folder or
its epic container. A failed pre-step SHALL NOT STOP the flow. With the gate `off`, no pre-step SHALL
run and neither phase prompt SHALL carry part (i). The gate SHALL leave Phase A, the brainstorm-gate, Phase B,
the terminal states and the pre-resolved `codex.mode` unchanged, and a behavior-test fixture beside the skill SHALL pin both the pre-step and that
orchestration.

Phase A SHALL invoke `ptp-brainstorming` under both `tdd-plugin` values, and the fixture SHALL pin that plain step.

#### Scenario: One scout, three consumers

- **WHEN** the gate is `on` and the map cites only source files
- **THEN** the scout runs once, Phase A and Phase B both carry that map as part (i), and the Phase 2 reviewer receives it through the Phase B run

#### Scenario: A map citing the rewritten brainstorm is dropped for Phase B

- **WHEN** the map cites `openspec/changes/<change-id>/brainstorm.md`, which Phase A then rewrites
- **THEN** Phase B carries no part (i), and the omission line is reported

#### Scenario: Gate off changes nothing

- **WHEN** no `scout:` token is given and `brainstorm.scout` is unset
- **THEN** no scout runs and neither the Phase A nor the Phase B prompt carries part (i)

#### Scenario: Reordering the phases fails the harness

- **WHEN** the scout pre-step section is moved after `## Phase A` in `skills/ptp-brainstorm-full/SKILL.md`
- **THEN** `node scripts/ptp-skill-behavior-tests.js` prints a `FAIL ptp-brainstorm-full` line and exits non-zero

#### Scenario: Phase A brainstorms with ptp-brainstorming under superpowers

- **WHEN** `/ptp:brainstorm-full` runs under `tdd-plugin=superpowers`
- **THEN** Phase A invokes `ptp-brainstorming` and writes a capsule in its Decision / Alternatives / Assumptions shape
