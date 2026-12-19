## MODIFIED Requirements

### Requirement: Artifact review blocks only on eight semantic-sufficiency conditions

The artifact-review rubric SHALL be authored once in `commands/review-plan.md` and SHALL block only
when at least one of the following eight conditions holds:

1. `npx -y openspec validate <change-id> --strict` fails.
2. Scope/capability mapping is missing or contradictory — `proposal.md` does not name the
   capabilities the spec deltas touch, or names capabilities the spec deltas do not touch.
3. A normative requirement (SHALL/MUST) has no `#### Scenario:`.
4. A requirement has no implementing task in `tasks.md`.
5. A task is not agent-executable, or is not verifiable by an automated check.
6. A non-obvious implementation decision or invariant is missing, such that apply could not proceed
   without a human re-deciding it.
7. Two artifacts disagree.
8. One artifact carries current and obsolete truth at the same time — an obsolete statement together
   with its correction is defective even when the later statement is correct.

The rubric SHALL NOT require, and no reader SHALL raise a blocking finding for: a fixed number of
alternatives; boilerplate sections populated with `None`; rationale present in both `proposal.md` and
`design.md`; effort justification; the absence of `tldr.md`, the compactness lint's `TLDR_MISSING`
report included; or restated happy-path /
unhappy-path prose where the spec scenarios already express those cases.

The four-label severity vocabulary and the verdict thresholds SHALL be unchanged. The blocking
conditions SHALL map onto that vocabulary as: **Critical** — a missing `proposal.md`, condition 1, or
a spec delta contradicting the proposal's stated scope; **High** — conditions 2 (missing mapping), 3,
4, 5, 6, 7, and 8. Every other observation SHALL be **Medium** or **Low** and SHALL NOT by itself
produce `WARN` or `FAIL`. `PASS` / `WARN` / `FAIL` SHALL continue to mean no actionable Critical or
High / an actionable High / an actionable Critical.

This rubric SHALL be applied identically by `commands/review-plan.md`, `commands/review-plan-loop.md`,
`commands/review-plan-full.md`, `commands/codex-review-plan.md`,
`commands/codex-review-plan-loop.md`, and the `superpowers` / `artifact` and `codex` / `artifact`
dispatch bullets of `skills/ptp-review-loop/SKILL.md`. Every surface other than
`commands/review-plan.md` SHALL **reference** the two lists rather than restate them.

Artifact review SHALL load `proposal.md`, `design.md` (which may be absent, absence never being a
finding on its own), `tasks.md`, `specs/**/spec.md`, and **line 1 only** of `effort.md`. It SHALL
also load the change's `tldr.md`, matched without regard to case, when one is present, and a
`tldr.md` that contradicts `proposal.md` SHALL be condition 7. A closed-book Codex payload SHALL NOT
inline `tldr.md`, so the Codex readers skip that one check.
`brainstorm.md` SHALL NOT be a default input and SHALL be read only to adjudicate a
disputed decision source; a `Source` path that does not resolve SHALL NOT be a blocking condition.

`review.maxIterations` (default `1`), `review.minSeverity` (default `low`) with its report / fix /
convergence behaviour, the main/reviewer phase gate, the codex-mode skip terminal states, the
terminal states themselves, `stages/<kind>.json` and its `gateState`, `reviewers`, `minSeverity` and
code-fingerprint contents, rejection carry-over, confirmation before any fix, the `(c1)` manual-check
drop with its banned-manual-task carve-out, and the exclusion of `TLDR.md`, `brainstorm.md` and
`effort.md` from the code-review contract and its fingerprint SHALL all be unchanged by this
requirement.

#### Scenario: A compact artifact that satisfies every condition passes

- **WHEN** an artifact review audits a change whose `proposal.md` is a few hundred words with no
  `Alternatives considered` section, whose `design.md` is absent, and whose `effort.md` is a single
  line, and whose spec deltas validate, map to capabilities named in the proposal, carry a scenario
  per requirement, and are each covered by an agent-executable verifiable task
- **THEN** the review raises no Critical or High finding and the verdict is `PASS`

#### Scenario: The retired pressures produce no finding

- **WHEN** an artifact review audits a change with exactly one alternative and no reason stated for
  the absence of a second, no `tldr.md`, an `effort.md` with no justification lines, and no
  restatement of happy-path or unhappy-path prose outside the spec scenarios
- **THEN** the review raises no finding on account of the alternative count, the missing `tldr.md`,
  the missing effort justification, or the absent path prose

#### Scenario: A tldr that contradicts the proposal blocks

- **WHEN** an in-session artifact review audits a change whose `tldr.md` states a scope the
  `proposal.md` does not
- **THEN** the review raises a High finding under condition 7 and the verdict is `WARN`

#### Scenario: A requirement without a scenario still blocks

- **WHEN** a spec delta contains a `### Requirement:` with SHALL text and no `#### Scenario:`
- **THEN** the review raises a High finding and the verdict is `WARN` (or `FAIL` if an actionable
  Critical is also present)

#### Scenario: Coexisting current and obsolete truth blocks

- **WHEN** an artifact states a rule and, later in the same artifact, states that the rule was
  previously different and has been corrected, without migration or backward-compatibility semantics
  depending on the historical fact
- **THEN** the review raises a High finding for coexisting current and obsolete truth

#### Scenario: A non-agent-executable task still blocks at High

- **WHEN** `tasks.md` contains a checkbox whose completion depends on a person acting outside the
  reach of the agent that runs `/ptp:apply`
- **THEN** the review raises a High finding, exactly as the `manual-task-rubric` capability requires,
  and the severity is not lowered by this rubric rewrite

#### Scenario: Every reader references one authored rubric

- **WHEN** a reader consults `commands/review-plan-loop.md`, `commands/review-plan-full.md`,
  `commands/codex-review-plan.md`, `commands/codex-review-plan-loop.md`, or the artifact dispatch
  bullets of `skills/ptp-review-loop/SKILL.md`
- **THEN** each names the blocking conditions and the must-not-require list by reference to
  `commands/review-plan.md` and none of them restates a competing rubric

#### Scenario: Loop semantics are untouched

- **WHEN** an artifact review loop runs under this rubric
- **THEN** its iteration cap, severity floor and below-threshold reporting, phase gate, terminal
  states, `stages/plan.json` contents, rejection carry-over, and confirmation-before-fix behave
  exactly as their own requirements define, unaltered by this rubric

## REMOVED Requirements

### Requirement: Review-loop iteration cap resolved from layered config

**Reason**: The default changes from `5` to `1`.  Two scenario titles name the old default, and a delta cannot rename a scenario.  The new requirement keeps numbers out of its titles.

**Migration**: Replaced by *Review-loop iteration cap is resolved from layered config over a built-in default* below.  It keeps the key, its domain, its layered reader and the fix-check ending, with `1` as the default.

## ADDED Requirements

### Requirement: Review-loop iteration cap is resolved from layered config over a built-in default

The review/codex loop protocol (the `ptp-review-loop` skill) SHALL resolve its maximum iteration
count (`MAX_ITERATIONS`) from layered ptp config under the key `review.maxIterations`, with the JSON
shape `{ "review": { "maxIterations": <int> } }`. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its precedence — the
identical layers and precedence used to resolve `codex.mode`. The default value SHALL be `1`. A valid value SHALL be a positive
integer (`>= 1`); no upper bound SHALL be enforced. Each layer SHALL be evaluated independently: a
layer whose file is missing, is unparseable JSON, lacks the key, or carries an invalid value (a
non-integer, a non-positive integer, or a wrong type such as a string or boolean) SHALL be ignored,
leaving the value established by the prior valid layer in force. The resolved cap SHALL fall back to
the default `1` only when no layer supplies a valid value. Resolution SHALL NOT throw and SHALL NOT
stop the command over a configuration typo. The cap SHALL be resolved once at the start of a loop run and
held fixed for the duration of that run.

The cap SHALL count full review passes, and the loop SHALL NOT run a review pass past it.  A pass numbered by the resolved cap that reaches its loop-back step SHALL instead run the final-pass fix check, terminating at `DONE` when that check leaves nothing open and otherwise reporting and stopping at the `ITERATION CAP REACHED` terminal state.

#### Scenario: The built-in default applies when no config is present

- **WHEN** no configuration layer exists, or no layer defines
  `review.maxIterations`
- **THEN** the resolved iteration cap is `1`, and the loop proceeds
  without stopping

#### Scenario: Project value overrides global

- **WHEN** the global config sets `review.maxIterations` to `3` and the project config sets it to `8`
- **THEN** the resolved iteration cap is `8`

#### Scenario: Valid positive integer is honored

- **WHEN** the resolved `review.maxIterations` is a positive integer such as `10`
- **THEN** the loop uses `10` as its iteration cap and stops at `ITERATION CAP REACHED` only after
  `10` iterations

#### Scenario: No valid value anywhere falls back to the built-in default

- **WHEN** no layer supplies a valid `review.maxIterations` — for example every config file is absent,
  is unparseable JSON, omits the key, or carries an invalid value (such as `"5"`, `5.5`, `0`, `-1`,
  or `true`)
- **THEN** the resolved iteration cap is `1` and the command proceeds without stopping, mirroring the
  forgiving-reader posture used for `codex.mode`

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `review.maxIterations` to `3` and the project config is
  unparseable, omits the key, or carries an invalid value (such as `"5"`, `5.5`, `0`, `-1`, or `true`)
- **THEN** the invalid project layer is ignored, the resolved iteration cap is `3`, and the command
  proceeds without stopping

#### Scenario: Reaching the cap reports and stops

- **WHEN** the last allowed pass fixes confirmed findings and its final-pass fix check leaves a finding open
- **THEN** the loop terminates at `ITERATION CAP REACHED`, reports the open findings, and runs no review pass past the resolved cap
