## ADDED Requirements

### Requirement: The status command lists epic containers

For `/ptp:status` only, selector resolution SHALL keep epic containers that the selector covers.

- The empty selector and `epic:all` SHALL cover every epic's container.  They SHALL STOP with "no active changes" only when there is neither an active story nor a container.

- `epic:XXXX` SHALL cover epic `XXXX`'s container.  It SHALL STOP with "no changes in epic XXXX" only when that epic has neither an active story nor a container.

- `story:NN` and `epic:XXXX story:NN` SHALL never resolve to a container.

- An exact bare container id SHALL resolve to that container, and SHALL NOT STOP when no active folder has that name, so that `/ptp:status` can look in `openspec/epics_00/`.  It SHALL NOT reach the planning-artifact consumer guard.

A container SHALL order as story `00`, before its epic's stories.  Every other selector consumer outside the archive family SHALL keep skipping containers.

#### Scenario: epic:XXXX over a lone container renders it

- **WHEN** `/ptp:status epic:0090` runs and the only folder of epic `0090` is `0090_00_x`
- **THEN** resolution does not STOP and yields `0090_00_x`

#### Scenario: Bare status lists containers

- **WHEN** `/ptp:status` runs with no argument and `0092_00_y` is the only folder
- **THEN** resolution yields `0092_00_y` and does not STOP

#### Scenario: story:00 still names no change

- **WHEN** `/ptp:status story:00` runs and `0083_00_x` exists
- **THEN** resolution STOPs with "no active change with story 00"
