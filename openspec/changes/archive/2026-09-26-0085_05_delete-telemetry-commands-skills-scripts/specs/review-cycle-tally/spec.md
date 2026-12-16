## ADDED Requirements

### Requirement: The tally decides nothing and needs no external record

Capturing the tally SHALL change no loop behavior.  Convergence, the severity threshold, the iteration cap, the terminal states, the fix target, fix dispatch, and the review-convergence markers SHALL all behave as they did before the tally existed.  No counter SHALL be an input to any gate, skip predicate, or terminal-state decision.

The in-memory `reviewTally` SHALL be the **primary source of truth** for review-cycle counts.  No external record SHALL be required for a tally to be produced.

#### Scenario: Convergence is unaffected by the tally

- **WHEN** a loop run's `reviewTally` records a non-zero `belowThreshold` or `rejected` count
- **THEN** the step (f) exit check is decided solely by the count of confirmed in-scope findings, exactly as before

#### Scenario: A tally is produced from the loop alone

- **WHEN** a loop run completes on a default installation
- **THEN** its terminal outcome carries a fully populated `reviewTally`

## REMOVED Requirements

### Requirement: The tally decides nothing and depends on no telemetry

**Reason**: Epic 0085 removes ptp telemetry, so a dependency on it can no longer arise.  The requirement's lasting content moves to "The tally decides nothing and needs no external record".

**Migration**: None.  Tally behavior is unchanged.
