## ADDED Requirements

### Requirement: The terminal outcome lists the open findings

For `kind ∈ {artifact, brainstorm}` every terminal outcome SHALL carry `openFindings`: severity, location, description and suggested fix of each finding still open, or an empty list at `DONE`.  A failed verify of the last completed pass SHALL be listed with only the description `verify failed: <result>`.  A halt without a final-pass fix check SHALL also list that pass's fixes, marked `(fixed, not checked)`.  Both `deferMarker` modes SHALL return it, and it SHALL NOT enter the stage marker.

#### Scenario: A direct halt lists the unchecked fixes

- **WHEN** a size breach halts the run after a pass that fixed two findings and left none unfixed
- **THEN** `openFindings` lists both, each marked `(fixed, not checked)`
- **AND** the tally counts them as `fixed`, with `capped` at `0`

#### Scenario: A failed fix check lists only what it left open

- **WHEN** the last allowed pass fixes two findings and the fix check leaves one open
- **THEN** `openFindings` lists that one finding, without the mark

#### Scenario: A converged run lists nothing

- **WHEN** a run ends in `DONE`
- **THEN** `openFindings` is an empty list, even when the run fixed findings

#### Scenario: A failed verify is an open item

- **WHEN** a size halt ends a pass whose verify step failed
- **THEN** `openFindings` lists `verify failed: <result>`

#### Scenario: The marker keeps its format

- **WHEN** a standalone run halts with open findings and writes its stage marker
- **THEN** the run returns `openFindings`, and the marker has no such field
