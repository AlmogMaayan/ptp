# review-brainstorm Spec Delta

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

The skill SHALL block only on: a missing or placeholder brainstorm; a missing decision; a materially
available alternative that is neither compared nor named; a decision unusable as a handoff to
`/ptp:plan` (apply-level direction would have to be re-decided); an internal contradiction; or
coexisting current and obsolete truth. It SHALL NOT block on prose depth, option count, or section
count.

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

#### Scenario: Findings classified with the review vocabulary

- **WHEN** the skill records findings
- **THEN** each finding is classified **Critical** (brainstorm missing entirely), **High**
  (placeholder/empty content, no stated decision, an omitted materially available alternative, an
  internal contradiction, coexisting current and obsolete truth, or an unusable handoff), **Medium**
  (undocumented assumptions, or a usable-but-gappy handoff), or **Low** (wording, formatting,
  ordering nits)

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
