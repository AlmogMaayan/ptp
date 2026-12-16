## MODIFIED Requirements

### Requirement: Selectors skip the epic container

An epic container SHALL NOT count as an active change for any selector form other than an exact bare id.  `epic:all`, `epic:XXXX`, `epic:XXXX story:NN` and `story:NN` SHALL resolve as if no container existed.  Every command's empty-selector default SHALL drop containers before it orders, confirms or disambiguates, and SHALL never offer one as a choice.

An exact bare id equal to a container's folder name SHALL still resolve to that container.

The archive family's container handling and the status container row SHALL be extension points owned by later changes.  Until such a change lands, those consumers SHALL follow this requirement unchanged.

#### Scenario: epic:XXXX skips the container

- **WHEN** `epic:0083` is resolved and `0083_00_x`, `0083_01_a` and `0083_02_b` exist
- **THEN** it resolves to `0083_01_a` and `0083_02_b` in story order

#### Scenario: A lone container is not an active change

- **WHEN** `epic:0090` is resolved and the only folder of epic `0090` is `0090_00_x`
- **THEN** resolution STOPs with "no changes in epic 0090"

#### Scenario: epic:all over containers only STOPs

- **WHEN** `epic:all` is resolved and every folder under `openspec/changes/` is a container
- **THEN** resolution STOPs with the "no active changes" message

#### Scenario: A bare container id resolves

- **WHEN** the bare id `0083_00_x` is resolved and that folder exists
- **THEN** it resolves to `0083_00_x`

#### Scenario: Empty-selector disambiguation omits the container

- **WHEN** a command outside the archive family lists active changes for its empty-selector default and one of them is a container
- **THEN** the container is dropped from that list and is never offered as a choice

### Requirement: The archive family resolves epic containers for its closing step

The archive family is `/ptp:archive`, `/ptp:archive-force`, `/ptp:archive-and-deploy` and `/ptp:archive-and-merge-to-master`.  For the archive family only, selector resolution SHALL yield two things: the active stories to archive, which never include a container, and the epics the selector covers for the closing step.

- `epic:XXXX` SHALL cover epic `XXXX`.  It SHALL STOP with "no changes in epic XXXX" only when that epic has neither an active story nor a container.

- A bare container id SHALL resolve exactly as `epic:XXXX` for its epic.  It SHALL NOT reach the planning-artifact consumer guard, and no archive gate SHALL validate the container.

- `epic:all` SHALL cover every epic that has a container.  It SHALL STOP with "no active changes" only when there is neither an active story nor a container.

- `story:NN` and `epic:XXXX story:NN` SHALL cover no epic beyond those of the stories they resolve.

- An empty selector SHALL resolve exactly as `epic:all` for every archive-family command: the same stories, the same covered epics and the same STOP.  No archive-family command SHALL ask which change to archive or ask to confirm the resolved scope.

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

#### Scenario: An empty selector resolves as epic:all and asks nothing

- **WHEN** `/ptp:archive` runs with no argument, and `0083_01_a`, `0085_01_c` and a lone container `0090_00_x` exist
- **THEN** it resolves `0083_01_a` then `0085_01_c` as the stories to archive, epic `0090` is a closing-step candidate, and no question is asked

#### Scenario: An empty selector with nothing to archive STOPs

- **WHEN** `/ptp:archive-and-merge-to-master` runs with no argument and `openspec/changes/` holds neither an active story nor a container
- **THEN** resolution STOPs with "no active changes"
