# review-severity Spec Delta

## MODIFIED Requirements

### Requirement: Below-threshold findings remain classified, listed, and labelled non-blocking

Raising `review.minSeverity` SHALL change only what **blocks**, never what is **seen**. Each
standalone reviewer SHALL continue to classify every finding as Critical, High, Medium, or Low using
**its own rubric**, and SHALL continue to list every finding in its report grouped by severity. The
four-label vocabulary and each reviewer's PASS/WARN/FAIL thresholds SHALL be independent of the
content of that rubric: a change to what a rubric requires SHALL NOT change the labels, the
threshold machinery, or the reporting obligations defined by this capability.

Findings whose severity is **below** the resolved threshold SHALL be marked in the report as below
the configured `review.minSeverity` and therefore non-blocking, and SHALL NOT by themselves produce
a `WARN`, `FAIL`, `NEEDS FIXES`, `FIX BEFORE COMMIT`, or archive refusal.

A report in which every finding is below the threshold SHALL still enumerate those findings and
SHALL NOT be rendered as "no findings".

#### Scenario: A demoted High still appears in the report

- **GIVEN** `review.minSeverity` is `critical` and a High finding was classified
- **WHEN** any of the eight reviewers reports
- **THEN** the High finding is listed under its own severity heading, marked as below the configured
  threshold and non-blocking
- **AND** the outcome is that reviewer's **passing** outcome in its own vocabulary — `PASS` at the
  five `PASS`/`WARN`/`FAIL` surfaces, `READY TO ARCHIVE` at `/ptp:codex-review`, `SAFE TO COMMIT` at
  `/ptp:codex-review-uncommitted`, and "ready to archive" prose at `/ptp:review`

#### Scenario: An all-below-threshold finding set is not reported as empty

- **GIVEN** every classified finding is below the resolved threshold
- **WHEN** the reviewer reports
- **THEN** each finding is still enumerated
- **AND** the report does not claim that no findings were found

#### Scenario: A rewritten rubric does not disturb the threshold machinery

- **GIVEN** the artifact rubric has been rewritten around semantic sufficiency
- **WHEN** a reviewer classifies and reports findings under it
- **THEN** the labels are still Critical/High/Medium/Low, the resolved threshold is still stated with
  its source layer, below-threshold findings are still listed and marked non-blocking, and every
  verdict rule this capability defines is unchanged
