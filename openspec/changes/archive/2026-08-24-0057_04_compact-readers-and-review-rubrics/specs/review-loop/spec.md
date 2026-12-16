# review-loop Spec Delta

## ADDED Requirements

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
`design.md`; effort justification; `TLDR.md` presence or consistency; or restated happy-path /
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
finding on its own), `tasks.md`, `specs/**/spec.md`, and **line 1 only** of `effort.md`. It SHALL NOT
load `TLDR.md`. `brainstorm.md` SHALL NOT be a default input and SHALL be read only to adjudicate a
disputed decision source; a `Source` path that does not resolve SHALL NOT be a blocking condition.

`review.maxIterations` (default `5`), `review.minSeverity` (default `low`) with its report / fix /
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
  the absence of a second, no `TLDR.md`, an `effort.md` with no justification lines, and no
  restatement of happy-path or unhappy-path prose outside the spec scenarios
- **THEN** the review raises no finding on account of the alternative count, the missing `TLDR.md`,
  the missing effort justification, or the absent path prose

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
  exactly as they did before this change

### Requirement: The compactness lint runs before the model review pass and findings return in one structured pass

Each artifact-review pass SHALL run, in order: (1) `npx -y openspec validate <change-id> --strict`;
(2) the deterministic compactness lint defined by
`0057_02_compact-artifact-contract-and-schema`; and (3) exactly **one** model review pass, which
receives the validation result and the lint report as inputs and SHALL return **all** findings for
that iteration in a single structured emission. An iteration SHALL NOT run a second model review pass
over the same artifact state.

Lint output SHALL NOT form a separate finding stream: each lint report SHALL be classified by the
same severity mapping as any other observation, so a lint report matching a blocking condition
becomes a blocking finding and every other lint report is Medium or Low.

When the lint is unavailable, errors, or cannot be run, the pass SHALL record a non-blocking note and
continue. A lint failure SHALL NOT STOP the review, SHALL NOT change the verdict, and SHALL NOT
change the terminal state the loop reaches.

For the closed-book Codex readers the lint SHALL be run **caller-side**, exactly as `openspec
validate` already is, and its report inlined into the prompt as authoritative text; Codex SHALL still
run no commands.

#### Scenario: Lint precedes the model pass

- **WHEN** an artifact review pass runs for a change
- **THEN** validation and the compactness lint have both completed before the model review pass
  begins, and their results are inputs to it

#### Scenario: All findings arrive in one pass

- **WHEN** a review iteration produces validation findings, lint findings, and model findings
- **THEN** they are returned together as one structured finding set for that iteration, and no
  second model review pass is run inside the same iteration

#### Scenario: An unavailable lint does not stop the review

- **WHEN** the compactness lint cannot be run or exits with an error
- **THEN** the pass records a non-blocking note, the model review pass still runs, and the verdict
  and terminal state are unaffected

#### Scenario: Codex receives the lint report inlined

- **WHEN** a closed-book Codex artifact review is built
- **THEN** the caller runs the lint and inlines its report as authoritative text alongside the
  `openspec validate` result, and Codex is instructed to run no commands

### Requirement: Artifact readers tolerate legacy change folders

Artifact-review readers SHALL accept change folders created under the pre-compaction contract. The
presence of `TLDR.md`, an `effort.md` with more than one line, or a `design.md` on mechanical work
SHALL NOT be a finding at any severity, and SHALL NOT affect a verdict, a convergence decision, or a
terminal state.

An absent `effort.md`, or a first line that does not match `^(haiku|sonnet|opus)\.(low|medium|high|xhigh)$`,
SHALL remain at most a **Medium** finding and SHALL NOT block `/ptp:apply`. Content on lines 2 and
beyond of `effort.md` SHALL be ignored rather than validated.

#### Scenario: A legacy change produces no legacy-shape findings

- **WHEN** an artifact review audits an archived-era change carrying `TLDR.md`, a multi-line
  `effort.md`, and a `design.md` that only restates the proposal
- **THEN** no finding is raised on account of the `TLDR.md`, the extra `effort.md` lines, or the
  presence of `design.md`

#### Scenario: A malformed effort first line stays Medium

- **WHEN** `effort.md` is absent, or its first line does not match the `{model}.{effort}` pattern
- **THEN** the finding is at most Medium, it does not block `/ptp:apply`, and the verdict rules are
  unchanged
