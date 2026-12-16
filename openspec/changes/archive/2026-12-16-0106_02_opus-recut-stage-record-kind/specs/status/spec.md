## ADDED Requirements

### Requirement: The plan row notes the opus re-cut record

For a change that is not an epic container, `/ptp:status` SHALL read `stages/opus-recut.json` from the folder the table is rendered from, active or archived, through the stage-records tolerant-read rule.  It SHALL add exactly one note about it to the **plan** row's Signal/Notes cell.

When the record resolves to a terminal state, the note SHALL read `opus re-cut: <terminalState>`.  It SHALL add the record's `reason` and `opusParent` when they are present and usable, and MAY add `effortLine` and `timestamp` on the same terms.  An unusable optional field SHALL be dropped or best-effort-rendered and SHALL NOT cause unknown.

When the record resolves to **unknown**, the note SHALL read `opus re-cut: not checked`.  This SHALL NOT be an error or a warning, and `/ptp:status` SHALL NOT create, repair, or rewrite the record.

The note SHALL NOT change the plan row's status cell, any other row, or the next-step recommendation.  The table SHALL keep exactly its nine rows.

An epic container SHALL show no such note.  Its single informational row SHALL stay as specified, and `/ptp:status` SHALL NOT read the container's `stages/opus-recut.json`.

#### Scenario: A declined record renders as a plan-row note

- **WHEN** `stages/opus-recut.json` is well-formed with `kind: "opus-recut"`, `terminalState: "declined"`, and `reason: "opus.xhigh"`
- **THEN** the plan row's notes carry `opus re-cut: declined` with the reason `opus.xhigh`, and the plan status cell is the one the existing derivation gives

#### Scenario: A split record names its opus parent

- **WHEN** `stages/opus-recut.json` resolves to `split` and carries `opusParent: "0106_01_big"`
- **THEN** the plan row's notes carry `opus re-cut: split` and name `0106_01_big`

#### Scenario: An absent or unusable record shows not checked

- **WHEN** `stages/opus-recut.json` is absent, unreadable, not valid JSON, lacks `terminalState`, carries a value outside the `opus-recut` vocabulary, or carries a `kind` other than `"opus-recut"`
- **THEN** the plan row's notes carry `opus re-cut: not checked`, the command does not error, and no file is created or changed

#### Scenario: The note changes no row count and no recommendation

- **WHEN** any `opus-recut` record state is present or absent for a change
- **THEN** the table has the same nine rows in the same order, and the recommendation is the one the existing ladder gives

#### Scenario: A container shows no opus re-cut note

- **WHEN** `/ptp:status 0106_00_x` runs for an epic container whose `stages/` folder holds `opus-recut.json`
- **THEN** the file is not read, and the container's single row carries no opus re-cut note
