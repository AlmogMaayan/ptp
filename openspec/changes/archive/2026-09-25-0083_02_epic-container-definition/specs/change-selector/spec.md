## ADDED Requirements

### Requirement: Story `00` is the epic container

A change folder whose id matches the §1 id grammar and whose story path is exactly `00` SHALL be the **epic container** of its epic.  Its name SHALL be `XXXX_00_<slug>`, where `<slug>` is the epic's kebab-case description and contains at least one letter.

A container SHALL hold epic-level files only.  It SHALL never be planned, applied, reviewed as code, or validated.  An epic's stories SHALL keep story paths `01` upward.

#### Scenario: A container id parses as story 00

- **WHEN** the id `0083_00_epic-container-remove-prd` is parsed
- **THEN** it yields epic `0083`, story path `00`, and description `epic-container-remove-prd`, and it is classified as that epic's container

#### Scenario: A deeper segment is not a container

- **WHEN** the id `0083_03_01_read-seam` is parsed
- **THEN** its story path is `03_01` and it is not a container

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

- **WHEN** a command's empty-selector default lists active changes and one of them is a container
- **THEN** the container is dropped from that list and is never offered as a choice

### Requirement: A consumer that needs planning artifacts refuses a container

A per-change step that needs planning artifacts SHALL STOP when a bare id resolves to an epic container.  That covers `openspec validate`, plan review, apply, code review, effort, full-apply, and the backlog run and continue flows.  The STOP SHALL name the container and point at `epic:XXXX` for the epic's stories.

A step that reads only `prompt.md`, `brainstorm.md`, `analysis.md` or `stages/` markers MAY run on a container.

#### Scenario: Apply refuses a container

- **WHEN** `/ptp:apply 0083_00_x` is run
- **THEN** it STOPs, naming `0083_00_x` as an epic container and suggesting `epic:0083`, and runs no `openspec validate`

#### Scenario: The backlog loops skip a container

- **WHEN** the backlog continue flow walks the change folders of epic `0083` and `0083_00_x` exists
- **THEN** `0083_00_x` is not archived or applied by that walk

## MODIFIED Requirements

### Requirement: Selector resolution and epic allocation scan the resolved workspace

The §3 resolution algorithm's folder listing and the §4 epic-allocation scan SHALL be anchored to the
resolved workspace root: resolution SHALL list folder names under
`<resolved workspace root>/openspec/changes/`, and allocation SHALL scan both that directory and
`<resolved workspace root>/openspec/changes/archive/` with each leading `YYYY-MM-DD-` prefix stripped.
The workspace root SHALL be resolved **once** per command invocation and reused, never re-derived per
resolved change.

Allocation SHALL also scan `<resolved workspace root>/openspec/epics_00/` with each leading `YYYY-MM-DD-` prefix stripped.  A missing `epics_00/` directory adds nothing.  An epic container folder SHALL count toward the epic numbers in use wherever it sits.

Because each workspace is scanned independently, epic counters SHALL be **per-workspace**: two
workspaces in one repository may allocate the same epic number, and this is intended. The
branch-naming consequence of that is owned by `ptp-branch-guard` and SHALL NOT be addressed here.

A resolution STOP SHALL name the resolved workspace root: the `no change <id>` STOP and the
`no active changes` STOP SHALL each state which root was scanned, so that a selector aimed at the wrong
workspace is distinguishable from a genuinely missing change.

#### Scenario: Resolution lists only the resolved workspace's changes

- **WHEN** a selector is resolved in a repository holding two workspaces, each with its own
  `openspec/changes/`
- **THEN** only the resolved workspace's folder listing is scanned, and a change existing solely in the
  other workspace does not resolve

#### Scenario: Epic allocation scans one workspace's active and archived folders

- **WHEN** a producer allocates a fresh epic
- **THEN** it scans the resolved workspace's `openspec/changes/` and `openspec/changes/archive/`, and
  an epic number already used in a different workspace does not prevent its allocation here

#### Scenario: Epic allocation counts an archived epic container

- **WHEN** the highest epic in use appears only as `openspec/epics_00/2026-09-25-0091_00_x`
- **THEN** the next allocated epic is `0092`

#### Scenario: A failed resolution names the workspace it searched

- **WHEN** a bare id matches no folder in the resolved workspace
- **THEN** the STOP message states both the id and the resolved workspace root that was scanned
