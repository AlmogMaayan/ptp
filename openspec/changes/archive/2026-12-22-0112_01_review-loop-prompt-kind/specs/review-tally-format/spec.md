## MODIFIED Requirements

### Requirement: The tally table has a fixed caption, column set, and alignment

The format SHALL specify a caption above the table naming the change id, or `prompt` for a `kind = prompt` run, and the producing run's
own terminal-state literal. The terminal-state literal SHALL be reproduced **verbatim** from the run
that produced it; the format SHALL define no terminal-state vocabulary and SHALL NOT
normalize, abbreviate, or substitute a synonym for the run's literal.

The table SHALL carry exactly eight columns, in this order: `Reviewer`, `Cycles`, `Found`, `Accepted`,
`Rejected`, `Below threshold`, `Fixed`, `Capped`. The `Reviewer` column SHALL be left-aligned and the
seven count columns right-aligned. They SHALL map one-to-one onto the
`reviewTally` fields `cycles`, `found`, `accepted`, `rejected`, `belowThreshold`, `fixed`, and `capped`.
The `reviewTally` field `droppedManual` SHALL NOT be given a column; the format SHALL record that its
absence is why `Found` may exceed `Accepted` plus `Rejected` plus `Below threshold`, and that the
reconciliation identity owned by the `review-cycle-tally` capability is checked against the tally
object rather than against this table's visible columns.

#### Scenario: A converged standalone run captions its own state

- **WHEN** a standalone review loop reaches `DONE` for change `0059_02_review-tally-table-format`
- **THEN** the caption names that change id and the literal `DONE`, and the table header carries the
  eight columns in the specified order with the seven count columns right-aligned

#### Scenario: A mode-skipped terminal state is not flattened

- **WHEN** a producing run's terminal state is `PHASE 1 DONE — CODEX SKIPPED (mode=off)`
- **THEN** the caption reproduces that literal verbatim rather than rendering it as a plain done state

#### Scenario: A run with no change id captions its kind

- **WHEN** a `kind = prompt` run, which has no change id, reaches `DONE` and its tally is rendered
- **THEN** the caption names `prompt` and the literal `DONE`
