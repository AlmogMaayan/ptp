# systematic-debugging Specification

## Purpose
TBD - created by archiving change 0057_09_ptp-tdd-and-systematic-debugging-skills. Update Purpose after archive.
## Requirements
### Requirement: PTP owns a `ptp-systematic-debugging` skill stating the six-step sequence in order

PTP SHALL provide a skill at `skills/ptp-systematic-debugging/SKILL.md` that states, as six numbered
steps in this order: **Reproduce** the failure deterministically; **Collect evidence** by reading the
error and stack trace in full, inspecting what changed, and instrumenting the boundaries between
components; **Isolate the failing boundary** by naming the single component or call where correct
input becomes incorrect output; **Form and test one hypothesis** with the smallest possible change,
one variable at a time; **Fix the root cause**; and add a **Regression check**.

The skill SHALL state as an iron law that no fix is proposed or applied before the failure has been
reproduced and its root cause identified, and that a change which makes a symptom disappear without a
named cause is not a fix.

The skill SHALL require upstream components to be exonerated by evidence rather than by assumption,
and SHALL require an unreproducible failure to be met with further data collection rather than a
guessed fix.

#### Scenario: The sequence steps are present and ordered

- **WHEN** the body of `skills/ptp-systematic-debugging/SKILL.md` is read
- **THEN** numbered headings for Reproduce, Collect evidence, Isolate, Form and test one hypothesis,
  Fix the root cause, and Regression check appear, and their first occurrences appear in that order

#### Scenario: A fix is proposed before reproduction

- **WHEN** the acting role has a plausible fix but has not reproduced the failure
- **THEN** the skill forbids applying it and requires reproduction and root-cause identification
  first

### Requirement: Hypotheses are tested one at a time and three failures escalate to design

The skill SHALL require exactly one hypothesis to be under test at a time, stated as a cause and a
mechanism, tested by the smallest change that can disprove it, with one variable changed per test.

A disproved hypothesis SHALL lead to a new hypothesis, never to a second fix stacked on the first.

After three failed hypotheses the skill SHALL require the acting role to stop and question the design
or architecture rather than attempt a fourth fix.

#### Scenario: Third hypothesis fails

- **WHEN** three hypotheses have been formed and disproved for the same failure
- **THEN** the skill requires the work to stop and the design to be questioned, and forbids a fourth
  fix attempt in its place

### Requirement: The fix addresses the root cause and carries a regression check

The skill SHALL require a single change at the boundary identified, with no bundled cleanup,
refactoring, or unrelated improvements.

A symptom-level mitigation SHALL be permitted only when the root cause is external and unreachable,
and then only when it is labelled as a mitigation with the named cause recorded.

The skill SHALL require an automated check that fails on the original defect and passes after the
fix, written through `ptp-test-driven-development`, and SHALL require the reproduction and the
surrounding checks to be re-run with the command and its result recorded. It SHALL state that
verification requirement inline and SHALL NOT reference a skill that does not exist.

#### Scenario: External unreachable cause

- **WHEN** the identified root cause lies in an external system the change cannot reach
- **THEN** the skill permits a mitigation only if it is labelled as such and the external cause is
  named in the record

#### Scenario: Fix without a regression check

- **WHEN** a root-cause fix is ready and no check exists that fails on the original defect
- **THEN** the skill requires such a check to be added before the work is treated as complete

### Requirement: The investigation record is current-state-only

The skill SHALL require the durable record to carry the reproduction, the evidence that located the
failing boundary, the surviving root cause, the fix, and the regression check.

The skill SHALL forbid an investigation diary: discarded hypotheses, a chronology of attempts, and
"what we first thought" narratives SHALL NOT be written into the artifact, because version control
already holds that history.

#### Scenario: Discarded hypotheses

- **WHEN** several hypotheses were disproved during the investigation
- **THEN** the skill requires the record to carry only the surviving root cause and forbids listing
  the discarded attempts as history

### Requirement: The skill is agent-neutral, self-contained, and autonomous

The skill SHALL satisfy the agent-neutrality rule owned by the PTP skill contract rather than restate
it: it SHALL depend on no vendor, model, or product name, and SHALL be usable by any main role PTP
resolves through `ptp-agent-roles`. Where this capability and the skill contract both speak, the skill
contract owns the rule and this capability only binds this skill to it.

The skill SHALL delegate no step to a skill outside PTP; its body SHALL contain no `superpowers:`
reference. Besides the reference to `ptp-skill-contract` that the PTP skill contract requires of
every replacement skill, its only cross-skill reference SHALL be `ptp-test-driven-development`, and
it SHALL NOT name a PTP skill that does not yet exist.

The skill SHALL resolve ambiguity autonomously — choose the defensible option, record it, continue —
and SHALL NOT make any step wait on a human; only a blocking unknown terminates the work, as
`needs-human-action`.

#### Scenario: No external or dangling delegation

- **WHEN** the skill body is searched for `superpowers:` and for the name of a PTP skill that does
  not yet exist
- **THEN** there is no match for either, and the only cross-skill reference besides the
  `ptp-skill-contract` pointer the contract requires is `ptp-test-driven-development`

### Requirement: The skill ships pressure tests for symptom-level fixes and for the investigation diary

`skills/ptp-systematic-debugging/` SHALL ship a colocated fixture carrying at least two named
pressure-test scenarios: an intermittent failure under deadline pressure that a retry would visibly
suppress, and an investigation whose discarded hypotheses the acting role wants to preserve in the
artifact.

Each scenario SHALL state the situation, the pressure, the behavior the skill requires instead, and
the observable failure signature.

#### Scenario: Symptom-fix scenario present

- **WHEN** the fixture is read
- **THEN** it contains a pressure test whose failure signature is a fix landing with no reproduction
  and no named root cause

#### Scenario: Diary scenario present

- **WHEN** the fixture is read
- **THEN** it contains a pressure test whose failure signature is an artifact containing an attempt
  chronology

