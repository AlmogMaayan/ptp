## ADDED Requirements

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

## MODIFIED Requirements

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
