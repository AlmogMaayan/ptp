## MODIFIED Requirements

### Requirement: The scout is spawned only by an outer session at its configured Claude model

The reference SHALL own a *Brainstorm scout pre-step* run only by an outer session: it SHALL resolve
`models.brainstorm-scout` through the layered configuration (a layer counts only when it matches the
`model:` grammar, else `sonnet.medium`, never STOPping, under either `roles.main`), spawn
`ptp:ptp-brainstorm-scout` in the foreground at that model with the effort directive, and run the
map check. A failed check, spawn error, or empty result SHALL omit part (i) with one line and SHALL
NOT STOP or retry. A check that passes after stripping uncited lines or truncating tail lines SHALL
hand down the rewritten map, and is not a failed check. With `stripped` above 0 it SHALL print the
single line `scout map stripped: <n> uncited lines`, and with `truncated` above 0 the single line
`scout map truncated: <n> lines`; a zero count SHALL print no such line. A main run SHALL NOT spawn
the scout, and a caller-side `model:` token SHALL NOT retarget it. The reference SHALL record the
scout's spawn-site audit verdict.

#### Scenario: A failed check omits the hand-down

- **WHEN** the check exits non-zero
- **THEN** the main run is spawned without part (i) and the command continues

#### Scenario: A stripped map is handed down with a notice

- **WHEN** the check exits 0 with `stripped` 3
- **THEN** the outer session prints `scout map stripped: 3 uncited lines` and part (i) carries the rewritten map

#### Scenario: A truncated map is handed down with a notice

- **WHEN** the check exits 0 with `truncated` 4
- **THEN** the outer session prints `scout map truncated: 4 lines` and part (i) carries the rewritten map
