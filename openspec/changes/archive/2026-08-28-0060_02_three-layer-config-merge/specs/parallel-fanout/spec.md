## MODIFIED Requirements

### Requirement: parallel.mode and parallel.maxConcurrency resolve from layered config

The `ptp-parallel-fanout` skill SHALL resolve `parallel.mode` and `parallel.maxConcurrency` through
the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its
precedence — the same layered, forgiving reader `ptp-agent-roles` uses for `roles.main`.

`parallel.mode` SHALL be one of `on` or `off`, defaulting to `off`. `parallel.maxConcurrency` SHALL
be an integer in the inclusive range 1 to 10, defaulting to `3`. Each layer whose file is missing,
whose key is absent, whose JSON is unparseable, or whose value is out of range or of the wrong type
SHALL leave the previously resolved value unchanged; a valid global value SHALL NOT be overridden by
a missing or malformed project layer. Resolution SHALL NOT throw and SHALL NOT stop the command over
a configuration typo.

The concurrency cap SHALL bound how many members run simultaneously; when there are more members
than the cap, they SHALL be run in successive **batches**, each batch joined before the next begins.
Aggregation SHALL be unaffected by batching — every batch's results accumulate into one set that is
sorted once, at the end.

#### Scenario: Project value overrides global

- **WHEN** the global config sets `parallel.mode` to `off` and the project config sets it to `on`
- **THEN** the resolved mode is `on`

#### Scenario: No valid value anywhere yields the documented defaults

- **WHEN** no configuration layer supplies a valid `parallel.mode` or `parallel.maxConcurrency`
- **THEN** the resolved values are `off` and `3`, and the command proceeds without stopping

#### Scenario: An out-of-range concurrency value is ignored, not fatal

- **WHEN** a config layer sets `parallel.maxConcurrency` to `0`, `-1`, `2.5`, `"3"`, or `11`
- **THEN** the previously resolved value (ultimately the default `3`) stands and the command
  proceeds without stopping

#### Scenario: More members than the cap run in batches

- **WHEN** seven members are fanned out with `parallel.maxConcurrency` resolved to `3`
- **THEN** they run as batches of three, three, and one — each batch joined before the next begins —
  and the final joined report is sorted by ascending change id across all batches
