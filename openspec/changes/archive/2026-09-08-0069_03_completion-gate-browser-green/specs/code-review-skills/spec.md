## MODIFIED Requirements

### Requirement: A completion claim requires fresh, risk-proportional evidence

`ptp-verification-before-completion` SHALL forbid any completion, success, or "fixed" claim that is not backed by evidence produced in the **current** run. Evidence produced before the most recent edit SHALL be treated as stale and SHALL be re-run, and a delegated run's own success report SHALL NOT count as evidence — the resulting files or diff SHALL be checked.

Each claim SHALL be reported as the claim, the command that establishes it, and that command's result — or as the unresolved gap. Evidence SHALL be **proportional to risk**: the higher the blast radius of the claim, the more complete the check backing it. The concrete per-kind verification commands remain owned by `review-loop` and SHALL NOT be restated by this skill.

A verification that genuinely does not apply SHALL be reported as `N/A: <reason>`, which SHALL be distinguished from an unresolved gap and SHALL NOT be used where a runnable check exists. An unresolved gap SHALL be stated explicitly and SHALL withhold the completion claim, the partial state being reported instead.

Hedging or satisfaction wording — "should", "probably", "seems to", and expressions of satisfaction — SHALL NOT stand in for evidence and SHALL NOT precede it.

For render-affecting work (per the trigger `ptp-test-driven-development` defines), a completion claim's evidence SHALL additionally include the browser assertion's GREEN output — the command and its passing result. This SHALL be a **local** completion gate: CI SHALL NOT run the browser lane and SHALL NOT gate on it.

#### Scenario: A claim without a fresh run is refused

- **WHEN** an agent is about to report work complete and has not run the establishing command since its last
  edit
- **THEN** the claim is withheld until the command is re-run, and hedging wording is not accepted in its place

#### Scenario: A not-applicable verification is declared, not passed

- **WHEN** the work is of a kind for which the relevant verification genuinely does not apply
- **THEN** it is reported as `N/A: <reason>`, distinct from an unresolved gap, and is not reported as a pass

#### Scenario: An unresolved gap withholds the claim

- **WHEN** one of several claims cannot be evidenced
- **THEN** that gap is stated explicitly, the completion claim is withheld, and the partial state is reported

#### Scenario: A delegated agent's self-report is not evidence

- **WHEN** a delegated run reports success
- **THEN** the resulting files or diff are checked before any completion claim is made

#### Scenario: A render-affecting completion claim includes the browser GREEN output

- **WHEN** work being claimed complete is render-affecting
- **THEN** the completion evidence includes the browser assertion's GREEN output, and this requirement is enforced locally, never as a CI gate
