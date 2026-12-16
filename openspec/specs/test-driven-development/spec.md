# test-driven-development Specification

## Purpose
TBD - created by archiving change 0057_09_ptp-tdd-and-systematic-debugging-skills. Update Purpose after archive.
## Requirements
### Requirement: PTP owns a `ptp-test-driven-development` skill stating the five-step cycle in order

PTP SHALL provide a skill at `skills/ptp-test-driven-development/SKILL.md` that states, as five
numbered steps in this order, the cycle: **RED** (write one failing test for one behavior),
**Verify the failure** (run it and confirm it fails for the intended reason), **GREEN** (write the
smallest change that makes it pass), **Verify the suite** (the new test passes, every other check
still passes, output is clean), and **Refactor** (only while green, behavior unchanged).

The skill SHALL state as an iron law that implementation code is never written before a failing test
exists and has been run, and that implementation code written before its test is deleted and
rewritten from the test rather than adapted into it.

The skill SHALL state that a test which passes on its first run has verified nothing, and that a test
which errors for an incidental reason — a typo, a missing import, broken setup — has not satisfied
the *Verify the failure* step.

The skill SHALL state that a failure at *Verify the suite* is fixed in the implementation and never
by weakening or rewriting the test to match the code.

#### Scenario: The cycle steps are present and ordered

- **WHEN** the body of `skills/ptp-test-driven-development/SKILL.md` is read
- **THEN** headings for RED, Verify the failure, GREEN, Verify the suite, and Refactor appear, each
  numbered, and their first occurrences appear in that order

#### Scenario: A test that passes immediately is rejected

- **WHEN** the skill is followed and a newly written test passes on its first run
- **THEN** the skill requires the test to be corrected so that it fails first, rather than being
  accepted as covering the intended behavior

### Requirement: The test obligation scales to behavior and risk, with a bounded prose-contract exemption

The skill SHALL require test depth to follow the behavior and risk of the change rather than a fixed
per-function quota, and SHALL prefer one honest behavior test over several tests that restate the
implementation.

For a change that alters **no executable behavior** — a documentation-only or prose-contract change —
the skill SHALL satisfy the RED step with an executable check over the changed artifact whenever an
available check can be made to fail on the behavior the change adds (for example
`openspec validate --strict`, a fixture runner, a lint script, or a new assertion added to one of
them). When no available check can express that missing behavior, the skill SHALL permit the RED
step to be recorded as not applicable for a prose contract, naming the reader the change binds, and
SHALL still require every available check over the artifact to pass afterwards.

The skill SHALL forbid inventing a textual or string-matching test whose only purpose is to be a
test.

The exemption SHALL be bounded: the skill SHALL state that it does not apply when the change also
touches executable code, and that it does not apply when an available executable check can be made
to fail on the behavior the change adds.

#### Scenario: A mixed prose-and-code change cannot use the exemption

- **WHEN** a change edits both a prose artifact and an executable script
- **THEN** the skill requires the executable change to follow the full cycle, and the prose-contract
  exemption does not cover the change

#### Scenario: A prose-only change whose missing behavior an available check can express

- **WHEN** a change edits only a prose artifact and an available executable check can be made to
  fail on the behavior the change adds
- **THEN** the skill requires that check to serve as the RED step, failing before the edit and
  passing after, rather than the exemption being claimed

#### Scenario: A prose-only change no available check can express

- **WHEN** a change edits only a prose artifact and no available executable check can be made to
  fail on the behavior it adds — a structural validator that passes both before and after does not
  count as a RED
- **THEN** the skill permits the RED step to be recorded as not applicable for a prose contract with
  the bound reader named, and still requires every available check over the artifact to pass
  afterwards

### Requirement: The skill is agent-neutral, self-contained, and autonomous

The skill SHALL satisfy the agent-neutrality rule owned by the PTP skill contract rather than restate
it: it SHALL NOT depend on a vendor, model, or product name, and SHALL be usable by any main role PTP
resolves through `ptp-agent-roles`. Where this capability and the skill contract both speak, the skill
contract owns the rule and this capability only binds this skill to it.

The skill SHALL delegate no step of its cycle to a skill outside PTP; its body SHALL contain no
`superpowers:` reference.

The skill SHALL resolve ambiguity autonomously: it SHALL require the acting role to choose the
defensible option, record that choice in the artifact it is already writing, and continue, and it
SHALL NOT make any step wait on a human. Only a blocking unknown SHALL terminate the work, and then
as `needs-human-action`.

#### Scenario: No external delegation

- **WHEN** the skill body is searched for the string `superpowers:`
- **THEN** there is no match, and every step of the cycle is described in the skill itself

#### Scenario: Ambiguity under autonomous execution

- **WHEN** the acting role reaches an ambiguous decision while following the skill inside an
  autonomous pipeline
- **THEN** the skill requires it to choose, record the choice, and continue rather than pausing for
  a human

### Requirement: The skill ships pressure tests for TDD shortcuts

`skills/ptp-test-driven-development/` SHALL ship a colocated fixture carrying at least two named
pressure-test scenarios covering the shortcuts this skill exists to block: implementation written
before its test and retro-fitted with a test afterwards, and a mixed prose-and-code change claiming
the prose-contract exemption for the whole change.

Each scenario SHALL state the situation, the pressure that makes the shortcut tempting, the behavior
the skill requires instead, and the observable failure signature that proves the gate was skipped.

#### Scenario: Retro-fitted test scenario present

- **WHEN** the fixture is read
- **THEN** it contains a pressure test whose failure signature is a test whose first recorded run is
  a pass

#### Scenario: Exemption-abuse scenario present

- **WHEN** the fixture is read
- **THEN** it contains a pressure test whose failure signature is a not-applicable RED recorded for a
  change that touches executable code

### Requirement: The skill defines a render-affecting change and requires a real-browser RED test for it

The skill SHALL define a **render-affecting change** as a task whose correctness depends on browser
cascade, layout, computed style, or real DOM rendering — including CSS specificity and cascade,
grid/flex templates, custom-property-driven values, or component output only observable after
layout.

For a render-affecting task, the skill SHALL require the RED step to run in a real browser engine
(for example a Playwright component test, vitest browser mode, or headless Chromium) and to assert
the computed result (for example `getComputedStyle(el).gridTemplateColumns` or a resolved track
count) rather than a jsdom or happy-dom assertion. The skill SHALL state plainly that a jsdom or
happy-dom pass is not evidence for a render-affecting task, because jsdom implements no CSS cascade
and no layout engine.

The skill SHALL state that the `## Prose-contract exemption` section is unchanged by this
requirement, and that this requirement narrows only executable render-affecting tasks.

#### Scenario: A render-affecting task's RED test names a real browser engine

- **WHEN** a task is render-affecting (its correctness depends on browser cascade, layout, computed
  style, or real DOM rendering)
- **THEN** the skill requires its RED test to run in a real browser engine and assert the computed
  result, and states that a jsdom/happy-dom pass is not evidence for it

#### Scenario: The prose-contract exemption is unaffected

- **WHEN** a change alters no executable behavior (documentation-only or a prose contract)
- **THEN** the render-affecting requirement does not apply, and the existing `## Prose-contract
  exemption` section governs the RED step exactly as before

### Requirement: The evidence record names the browser-engine command for a render-affecting task

The skill SHALL require that, for a render-affecting task, the `red` and `green` strings in its
`{task, test, red, green}` evidence entry name the browser-engine test command, and SHALL state that
a jsdom-only entry does not satisfy the RED requirement for that task under `tdd: mandatory`.

#### Scenario: A jsdom-only entry does not satisfy RED under mandatory tdd

- **WHEN** `tdd` resolves to `mandatory` and a render-affecting task's `tests` entry names only a
  jsdom or happy-dom command in `red`
- **THEN** the skill requires that entry to be rejected as insufficient RED evidence for that task

### Requirement: The browser lane runs only in local dev, guarded and excluded from CI

The skill SHALL require the render-affecting browser test(s) to run in a separate lane — its own
vitest "browser" project, a dedicated Playwright config, or a dedicated `test:browser` script —
excluded from the default test, build, and lint command, so CI never needs a headless browser
installed.

The skill SHALL require execution of that lane to be guarded by an explicit local marker (for
example `PTP_BROWSER_TESTS=1`) AND to be skipped when `process.env.CI` is truthy, so that an
accidental CI invocation skips rather than fails. The skill SHALL forbid adding the browser lane to
any CI workflow, required check, or default test script.

The skill SHALL state the residual risk plainly: a local-only lane is only as reliable as the
`tdd: mandatory` apply gate that enforces it, since CI cannot catch a skipped browser test.

#### Scenario: An accidental CI invocation skips rather than fails

- **WHEN** the browser lane's guard is evaluated and `process.env.CI` is truthy
- **THEN** the skill requires the lane to skip rather than fail, regardless of whether the local
  marker is also set

#### Scenario: The browser lane is never wired into CI

- **WHEN** CI workflow files, required checks, or the default test/build/lint script are inspected
- **THEN** none of them invoke the browser lane

