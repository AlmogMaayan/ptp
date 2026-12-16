## ADDED Requirements

### Requirement: review.autoRecutOnBudgetExceeded does not affect the apply-convergence gate

The system SHALL NOT consult `review.autoRecutOnBudgetExceeded` anywhere in `ptp-full-apply`'s
apply-convergence gate. That gate's decision — a slice halts the run unless its apply reaches
`stageReached === 'completed'` and its review reaches `terminalState === 'BOTH_PHASES_DONE'` — SHALL
read no configuration key introduced by this setting and SHALL be unchanged by it in every respect.

#### Scenario: The apply-convergence gate ignores the setting

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and Phase B is entered after full plan
  convergence
- **THEN** the apply-convergence gate's halt condition is evaluated exactly as it was before this
  change, with no reference to `review.autoRecutOnBudgetExceeded`
