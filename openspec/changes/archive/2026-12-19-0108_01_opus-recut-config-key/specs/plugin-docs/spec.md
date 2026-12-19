## ADDED Requirements

### Requirement: README documents plan.recutOpusSlices and its release bump

The README *Key reference* table SHALL carry a `plan.recutOpusSlices` row directly after the `review.autoRecutOnBudgetExceeded` row, with values `boolean` and default `false`.  Its effect cell SHALL say that `true` runs the opus re-cut pass of `/ptp:full` and `/ptp:full-plan`, and that `false` skips it, so opus-rated slices are applied at opus.

The `/ptp:full` and `/ptp:full-plan` rows SHALL say that the opus re-cut runs only when `plan.recutOpusSlices` is `true`, which is off by default.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this change is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0108_01`.  Existing rows SHALL NOT change.

#### Scenario: The key is documented

- **WHEN** the README is read
- **THEN** the `plan.recutOpusSlices` row follows the `review.autoRecutOnBudgetExceeded` row, and both orchestrator rows say the opus re-cut is off by default

#### Scenario: Versions and changelog agree for the opus key

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, one row for it heads the changelog tagged `0108_01`, and the row below it is unchanged

## MODIFIED Requirements

### Requirement: README documents the opus re-cut and the 0.40.0 bump

The `/ptp:full` and `/ptp:full-plan` rows of `README.md` SHALL say that, when `plan.recutOpusSlices` is `true`, a slice whose `effort.md` explicitly rates it `opus` is offered one best-effort re-cut aimed at sonnet-rated children, and that a declined attempt is a no-op.  They SHALL keep their existing `NEEDS SPLIT` re-cut text.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move from `0.39.0` to `0.40.0`, changing nothing else.  The changelog SHALL gain one `0.40.0` row directly above the `0.39.0` row, tagged `0103_01–0103_05`.  Existing rows SHALL NOT change.

#### Scenario: Both orchestrator rows describe the opus re-cut

- **WHEN** the README `/ptp:full` and `/ptp:full-plan` rows are read
- **THEN** each says that, when `plan.recutOpusSlices` is `true`, an explicitly `opus`-rated slice is offered a best-effort re-cut aimed at sonnet-rated children and that a declined attempt is a no-op, and each still names the `NEEDS SPLIT` re-cut

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare `0.40.0`, one `0.40.0` row tagged `0103_01–0103_05` heads the changelog, and the `0.39.0` row below it is unchanged
