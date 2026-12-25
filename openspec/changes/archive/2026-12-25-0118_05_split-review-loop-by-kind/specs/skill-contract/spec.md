## MODIFIED Requirements

### Requirement: Structured findings use one closed six-field format

The contract SHALL define the structured-finding emission format used by every PTP-owned skill that
emits review findings, as a closed set of exactly six fields, named literally: **`key`**, **`severity`**,
**`location`**, **`defect`**, **`evidence`**, and **`remedy`**. `key` is the one canonical field
name, not `stable key`.

The `key` field SHALL be the stable finding key computed per
`skills/ptp-review-loop/references/<kind>-kind.md` for the review kind in play, and the contract SHALL NOT restate that computation. The `severity` field SHALL
take a value from the `review-severity` capability's four-label domain and ordering, which the contract
SHALL NOT redefine.

A skill emitting findings SHALL emit nothing besides those six fields per finding — no rubric
restatement, no review essay, no per-iteration narrative. Widening or narrowing the field set SHALL
amend this capability rather than an individual skill.

The format SHALL be an emission shape only: it SHALL NOT alter `review.minSeverity` or
`review.maxIterations` resolution, convergence counting, rejection carry-over, stage records, or code
fingerprints.

#### Scenario: A finding carries the six fields and nothing else

- **WHEN** a PTP-owned reviewing skill emits a finding under this contract
- **THEN** the finding carries `key` (the stable finding key), `severity`, `location`, `defect`,
  `evidence`, and `remedy`, and carries no rubric restatement or review narrative

#### Scenario: The contract defers to the existing owners

- **WHEN** the finding format is compared with the kind files of `ptp-review-loop` and the
  `review-severity` capability
- **THEN** the contract cites both as authoritative for key computation and for the severity domain, and
  restates neither
