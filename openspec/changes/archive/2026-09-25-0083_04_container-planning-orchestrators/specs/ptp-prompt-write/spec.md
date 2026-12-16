## ADDED Requirements

### Requirement: A container's report also suggests `/ptp:full`

When `/ptp:prompt-write` writes into an epic container, its report SHALL suggest `/ptp:full <container-id>` beside `/ptp:plan <container-id>`.  It SHALL still invoke neither.

#### Scenario: A fresh container suggests both next commands

- **WHEN** `/ptp:prompt-write` allocates `0091_00_add-export` and writes `prompt.md` there
- **THEN** the report suggests `/ptp:full 0091_00_add-export` and `/ptp:plan 0091_00_add-export`, and runs neither
