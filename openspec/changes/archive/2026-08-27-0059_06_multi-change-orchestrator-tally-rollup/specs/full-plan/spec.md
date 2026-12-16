# full-plan Specification Delta

## ADDED Requirements

### Requirement: The plan-phase report renders one review-tally table per slice

`/ptp:full-plan` and `skills/ptp-full/SKILL.md` Phase A SHALL render, for every slice their report
covers, one review-tally table in the shared format defined by `0059_02_review-tally-table-format`,
placed with that slice's existing entry and emitted in the report's existing **ascending change id**
order. This SHALL apply to both plan-phase terminal points: the plan-convergence STOP report and the
plan-phase summary that precedes the apply-phase report. The tally SHALL be taken from that slice's
`review-plan-full` terminal outcome as joined, and SHALL NOT be re-derived by reading any file.

A slice whose member was unsuccessful or reported no tally SHALL render `unknown` per the shared
format's unknown rule, never a fabricated or zeroed table. A slice the run never reviewed — on the
serial fail-fast path, every slice after the first non-green one — SHALL render **no** table, the
report's existing coverage statement remaining the record of why.

A slice that received a post-join cross-slice recheck SHALL render the **key-wise sum** of its passes'
tallies and SHALL name the number of passes, so the extra pass is visible in the tally as it already
is in the report. The tables SHALL be byte-stable with respect to member completion order: the serial
and parallel paths SHALL render byte-identical tables over identical joined results.

For `/ptp:full`, the combined terminal report SHALL render the plan-phase tables under this
requirement and SHALL defer the apply-phase tables to the `ptp-full-apply` three-bucket report,
restating neither. No tally SHALL be read by the plan-convergence gate, whose decision rule remains
the terminal-state rule alone.

#### Scenario: Serial and parallel paths render identical tables

- **WHEN** the same three slices are plan-reviewed once serially and once in a fan-out, with
  identical per-slice outcomes and tallies
- **THEN** both runs render the same tables, in ascending change id order, byte-identical to each
  other

#### Scenario: A rechecked slice sums its passes

- **WHEN** a slice's initial member and one post-join cross-slice recheck each report a tally
- **THEN** that slice renders one table holding the key-wise sum of the two passes and names that two
  passes ran

#### Scenario: An unreviewed slice gets no table

- **WHEN** the serial path stops at the first non-green slice and later slices are never reviewed
- **THEN** those slices render no tally table and no fabricated tally, and the report still states
  that they were not reviewed

#### Scenario: The gate ignores the tally

- **WHEN** a slice reports a tally showing capped or open findings while its terminal state is green
- **THEN** the plan-convergence gate still passes that slice on its terminal state alone, the tally
  changing no gate decision
