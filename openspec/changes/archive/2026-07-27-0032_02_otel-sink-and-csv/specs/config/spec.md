# config Specification

## ADDED Requirements

### Requirement: telemetry.port value selection

`/ptp:config` SHALL offer `telemetry.port` as an integer parameter at JSON path
`["telemetry","port"]`, presenting `4318` as the default. Only an integer within the valid TCP port
range SHALL be writable; a non-numeric, non-integer, zero, negative, or out-of-range value SHALL be
rejected and re-prompted rather than written, in the same manner as `review.maxIterations`.

The parameter SHALL be added to every enumeration in `skills/ptp-config/SKILL.md` that lists
parameters — the registry array, the parameter-count sentence, the parameter-selection menu, the
per-kind value-selection subsections, the error-handling table, and the hard rules — so no enumeration
lists a different set from another. It SHALL reuse the existing `telemetry` parent shape validation and
parent-creation clause rather than adding a second one.

The reader SHALL resolve `telemetry.port` with the same layered forgiving posture as the other
telemetry keys — which means **ignoring an invalid layer**, not jumping to the default. A missing file,
missing key, parse error, non-integer, or out-of-TCP-range value in a layer SHALL leave in force
whatever value an earlier layer validly resolved, and `4318` SHALL apply only when **no** layer
supplied a valid value. A valid global port therefore survives an invalid project one, exactly as
`telemetry.mode` and `telemetry.root` already behave. The reader SHALL never throw or STOP.

#### Scenario: An out-of-range port is rejected, not written

- **WHEN** the user supplies a `telemetry.port` value that is not an integer in the valid TCP port range
- **THEN** the value is rejected and re-prompted, and nothing is written to the target file

#### Scenario: The port is settable alongside the other telemetry keys

- **WHEN** the user reaches the parameter-selection menu
- **THEN** `telemetry.port` appears alongside `telemetry.mode` and `telemetry.root`, and selecting it
  writes into the same `telemetry` parent object without disturbing the sibling keys

#### Scenario: A malformed port configuration falls back rather than stopping

- **WHEN** the only configuration file present sets `telemetry.port` to a non-integer or out-of-range
  value
- **THEN** the reader falls back to `4318` and no ptp command STOPs or errors

#### Scenario: An invalid project layer does not clear a valid global port

- **WHEN** the global config sets `telemetry.port` to `5000` and the project config sets it to a
  non-integer or out-of-range value
- **THEN** the resolved port is `5000` — the invalid layer is ignored rather than resetting the value
  to `4318` — matching how `telemetry.mode` and `telemetry.root` already resolve
