## ADDED Requirements

### Requirement: The brainstorm and plan rows note their authoring run

`/ptp:status` SHALL read `stages/brainstorm-run.json` beside the `brainstorm.md` its brainstorm row shows, and `stages/plan-run.json` in the folder the table is rendered from.

A record that resolves SHALL add one note to its row, `brainstorm run: completed` or `plan run: completed`, followed by `, ran at <model>/<effort>` when it carries a usable `dispatch`.  Unknown SHALL add nothing.

A note SHALL change no status cell, other row or recommendation.

#### Scenario: Both notes render

- **WHEN** both records resolve and carry `dispatch` `opus` / `high`
- **THEN** the two rows' notes carry `brainstorm run: completed, ran at opus/high` and `plan run: completed, ran at opus/high`, and the table keeps its nine rows

#### Scenario: A record without usable values still shows its state

- **WHEN** `stages/plan-run.json` resolves but its `dispatch` is absent or unusable
- **THEN** the plan row's notes carry `plan run: completed` with no `ran at` part and no error

#### Scenario: A container brainstorm's note comes from the container

- **WHEN** a story has no `brainstorm.md` and its brainstorm row shows the container's
- **THEN** the note is read from the container's `stages/brainstorm-run.json`

#### Scenario: A story's own brainstorm never borrows the container's record

- **WHEN** a story holds its own `brainstorm.md` without a `brainstorm-run` record, and its container holds one
- **THEN** the brainstorm row carries no `brainstorm run:` note

#### Scenario: An older change shows no note

- **WHEN** neither record exists, or one is malformed
- **THEN** that row renders with no such note and no error

## MODIFIED Requirements

### Requirement: An epic container renders as one informational row

When a resolved folder is an epic container `XXXX_00_<slug>`, `/ptp:status` SHALL render a section heading naming it as an epic container, with exactly one row.  Its step SHALL be `container`, its status SHALL be `container, not plannable`, and its notes SHALL list which of `prompt.md`, `brainstorm.md`, `analysis.md` and `stages/` are present.

When the container's `stages/brainstorm.json` is well-formed under the brainstorm-review marker rule, the notes SHALL add its rendering.  When its `stages/brainstorm-run.json` resolves, they SHALL add its `brainstorm run:` note.  Any other state SHALL add nothing, without error.

For a container, `/ptp:status` SHALL NOT run `openspec validate`, tally checkboxes, read any other stage record, render the nine-row table, or compute a recommendation.  The row SHALL carry no archive-readiness verdict.

When an explicit bare container id has no active folder, `/ptp:status` SHALL render it from the matching `openspec/epics_00/<YYYY-MM-DD>-<id>/` folder and say so in the notes.  When neither exists, it SHALL emit the existing "no change folder yet" note.

#### Scenario: A container renders one row

- **WHEN** `/ptp:status 0083_00_x` runs and the folder holds `prompt.md` and `brainstorm.md`
- **THEN** one row renders with status `container, not plannable` and notes naming `prompt.md` and `brainstorm.md`, and no `openspec validate` runs

#### Scenario: A container gets no archive verdict

- **WHEN** a container folder holds a `stages/archive.json` file
- **THEN** the file is not read, and no archive row or recommendation is rendered

#### Scenario: A moved container is read from epics_00

- **WHEN** `/ptp:status 0083_00_x` runs, no active `0083_00_x` exists, and `openspec/epics_00/2026-09-25-0083_00_x/` exists
- **THEN** the container row renders from that folder, and its notes name the `epics_00` location

#### Scenario: A container shows who wrote its brainstorm

- **WHEN** a container holds a `stages/brainstorm-run.json` whose `dispatch` is `opus` / `high`
- **THEN** its single row's notes include `brainstorm run: completed, ran at opus/high`, and a `stages/plan-run.json` in that folder is not read
