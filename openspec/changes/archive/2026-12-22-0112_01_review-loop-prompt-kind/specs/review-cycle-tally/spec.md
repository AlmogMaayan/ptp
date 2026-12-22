## MODIFIED Requirements

### Requirement: The terminal outcome returns reviewTally in both marker modes

At both terminal states — `DONE` and `ITERATION CAP REACHED` — `ptp-review-loop` SHALL return
`reviewTally` in its terminal outcome, beside `terminalState`, `reviewer`, `iterations` and
`minSeverity` — the singular `reviewer` the loop's terminal outcome already carries, not the
`reviewers` array of the review-convergence marker. This SHALL hold identically in the standalone `deferMarker = false` mode and in the
`deferMarker = true` mode a `-full` orchestrator drives, and for every loop kind.

The addition SHALL be purely additive: no existing consumer keys on the field, no marker version is
bumped, and no stored record is rewritten. A consumer reading a return that carries no `reviewTally`
SHALL treat it as **not reported**, never as a tally of zeroes.

#### Scenario: A deferred-marker phase returns its tally to the orchestrator

- **WHEN** a `-full` orchestrator drives a phase loop with `deferMarker = true` and that phase reaches
  a terminal state
- **THEN** the phase writes no marker and returns `terminalState`, `reviewer`, `iterations`,
  `minSeverity` and `reviewTally` to the orchestrator

#### Scenario: Every kind returns a tally

- **WHEN** the loop is driven with `kind` set to `code`, `artifact`, `brainstorm` or `prompt`
- **THEN** each run's terminal outcome carries a `reviewTally` for the reviewer that ran it

#### Scenario: An absent tally is not zero

- **WHEN** a consumer receives a terminal outcome carrying no `reviewTally` field
- **THEN** it reports the tally as not reported rather than rendering zeroes
