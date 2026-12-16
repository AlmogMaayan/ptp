## ADDED Requirements

### Requirement: The brainstorm scout spawn is a telemetry write point

The write-point table SHALL carry the outer-session brainstorm scout spawn as `agent_role=subagent`,
`cli=claude`, labelled `scout:<id>`, and the outcome table SHALL map a passed map check to
`completed` and a failed check, spawn error, or missing result to `refused`. The write SHALL reuse
the invocation's single `telemetry.mode` resolution and be fire-and-forget.

#### Scenario: Telemetry off writes nothing

- **WHEN** `telemetry.mode` is not `on` and the scout runs
- **THEN** no ledger file or directory is touched

#### Scenario: A failed scout closes as refused

- **WHEN** the map check exits non-zero with telemetry on
- **THEN** the scout run's close line carries `outcome=refused`
