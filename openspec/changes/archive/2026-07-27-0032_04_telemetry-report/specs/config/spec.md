# config Specification

## ADDED Requirements

### Requirement: telemetry.retentionDays value selection

`/ptp:config` SHALL offer `telemetry.retentionDays` as an integer parameter at JSON path
`["telemetry","retentionDays"]`, presenting `30` as the default. Only a positive integer SHALL be
writable; a non-numeric, non-integer, zero, or negative value SHALL be rejected and re-prompted rather
than written, in the same manner as `review.maxIterations`.

The parameter SHALL be added to every enumeration in `skills/ptp-config/SKILL.md` that lists
parameters, so that no enumeration lists a different set from another, and it SHALL reuse the existing
`telemetry` parent shape validation and parent-creation clause rather than introducing a second one.

The editor SHALL make clear at the point of selection that the value governs pruning of the raw
telemetry store only, and that the pruning step itself never deletes the run ledger or the CSV exports.
It SHALL additionally state that this is not the same as the CSV keeping its history: because
`/ptp:telemetry export` is always a global re-derivation from the raw store, the next `export` after a
prune rewrites `spans.csv` without the pruned rows. Stating only "the CSV is never pruned" would leave
the user with the opposite practical expectation.

Because a hand-edited config can carry a value `/ptp:config` would have rejected, the specification of
the runtime reader SHALL treat every non-positive-integer value — including zero — as a fallback to the
default, matching the set of values rejected here.

#### Scenario: A non-positive retention value is rejected, not written

- **WHEN** the user supplies a `telemetry.retentionDays` value that is not a positive integer
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: The key joins the existing telemetry parent

- **WHEN** the user writes `telemetry.retentionDays` into a file that already has a `telemetry` object
- **THEN** the sibling telemetry keys are preserved and no second parent is created

#### Scenario: Every enumeration lists the same set

- **WHEN** the registry array, the parameter-count sentence, the selection menu, the value-selection
  subsections, the error-handling table, and the hard rules are compared
- **THEN** each includes `telemetry.retentionDays`, and no enumeration lists a parameter the others omit
