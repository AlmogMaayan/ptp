## ADDED Requirements

### Requirement: The archive family resolves epic containers for its closing step

The archive family is `/ptp:archive`, `/ptp:archive-force`, `/ptp:archive-and-deploy` and `/ptp:archive-and-merge-to-master`.  For the archive family only, selector resolution SHALL yield two things: the active stories to archive, which never include a container, and the epics the selector covers for the closing step.

- `epic:XXXX` SHALL cover epic `XXXX`.  It SHALL STOP with "no changes in epic XXXX" only when that epic has neither an active story nor a container.

- A bare container id SHALL resolve exactly as `epic:XXXX` for its epic.  It SHALL NOT reach the planning-artifact consumer guard, and no archive gate SHALL validate the container.

- `epic:all`, and `/ptp:archive-force`'s empty/all default, SHALL cover every epic that has a container.  `epic:all` SHALL STOP with "no active changes" only when there is neither an active story nor a container.

- `story:NN` and `epic:XXXX story:NN` SHALL cover no epic beyond those of the stories they resolve.

- An empty-selector disambiguation SHALL never offer a container.

Every other selector consumer, except `/ptp:status`, SHALL keep skipping containers.

#### Scenario: epic:XXXX over a lone container is matched

- **WHEN** `/ptp:archive epic:0090` runs and the only folder of epic `0090` is `0090_00_x`
- **THEN** resolution does not STOP, no story is archived, and epic `0090` is a closing-step candidate

#### Scenario: epic:XXXX with neither stories nor a container still STOPs

- **WHEN** `/ptp:archive epic:0091` runs and no folder of epic `0091` exists under `openspec/changes/`
- **THEN** resolution STOPs with "no changes in epic 0091"

#### Scenario: A bare container id archives the epic's stories

- **WHEN** `/ptp:archive 0083_00_x` runs and `0083_01_a` is active
- **THEN** `0083_01_a` goes through the archive gates, and no `openspec validate` runs on `0083_00_x`

#### Scenario: epic:all reaches an unplanned analysis container

- **WHEN** `/ptp:archive epic:all` runs and `0092_00_y` holds only `analysis.md`
- **THEN** epic `0092` is a closing-step candidate

#### Scenario: story:NN closes only the epic it touches

- **WHEN** `/ptp:archive epic:0083 story:02` runs and a lone container `0090_00_x` also exists
- **THEN** epic `0090` is not a closing-step candidate
