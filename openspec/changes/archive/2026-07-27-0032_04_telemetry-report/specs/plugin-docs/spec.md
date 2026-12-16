# plugin-docs Specification

## ADDED Requirements

### Requirement: README documents the telemetry report and its concurrency invariant

`README.md` SHALL document `/ptp:telemetry report`, including that it accepts the standard change
selector grammar with no additions, that a `write` keyword — stripped before the selector sees the
argument — is what asks it to write `report.md`, and what each section of its output contains.

It SHALL describe the command's posture as "creates no file, modifies no existing file, and deletes only
aged raw files" and SHALL NOT call it read-only, because a default invocation prunes.

It SHALL explain the two headline numbers and why they are never conflated, SHALL state plainly that
an "other time" figure derived by subtracting LLM and tool time from wall time is wrong under
concurrency and is deliberately not produced, and SHALL include a worked reading of a
`concurrency_factor` value so a reader can interpret one without further explanation.

It SHALL state that the wall figure is elapsed wall time — a union of span intervals together with the
process window of **every** closed ledger run, so that a run only partly covered by spans contributes its
uncovered remainder — and that it is not a critical path in the scheduling sense, so a reader does not
credit the number with a dependency analysis the recorded data cannot support.

The worked `concurrency_factor` reading SHALL describe the value as how much counted work overlapped on
average and SHALL state that it is not a count of agents, since LLM and tool spans overlap within a
single agent as well as across agents.

#### Scenario: The docs do not call a pruning command read-only

- **WHEN** the README's telemetry report section is read
- **THEN** it describes the command as creating and modifying nothing while deleting aged raw files, and
  nowhere calls it read-only

It SHALL document the mandatory data-quality footer and why it exists, and SHALL document
`telemetry.retentionDays` including that pruning touches only the reported epic's raw store, never the
store-wide `_unattributed/` store, runs only during `report`, and — because `export` is always a global
re-derivation from the raw store — causes the next `export` to rewrite `spans.csv` without the pruned
rows.

The plugin version in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` SHALL be
bumped in lockstep and the README version history SHALL record the change.

#### Scenario: The banned subtraction is documented as banned

- **WHEN** the README's telemetry report section is read
- **THEN** it states that an "other time" figure derived by subtraction is wrong under concurrency and
  is deliberately not produced

#### Scenario: A concurrency factor can be interpreted from the docs alone

- **WHEN** a reader encounters a `concurrency_factor` value in a report
- **THEN** the README's worked reading lets them interpret it without further explanation

#### Scenario: Retention's export consequence is documented

- **WHEN** the README's retention documentation is read
- **THEN** it states that the next `export` after a prune rewrites `spans.csv` without the pruned rows,
  so pruning removes that history from the CSV rather than merely limiting a rebuild's reach

#### Scenario: Versions stay in lockstep

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after this
  change
- **THEN** both declare the same bumped version and the README version history records the change
