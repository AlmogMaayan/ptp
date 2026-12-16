## ADDED Requirements

### Requirement: A fresh epic-level writer creates the epic container

When `/ptp:prompt-write`, `/ptp:analyze`, `/ptp:brainstorm` or `/ptp:brainstorm-full` allocates a fresh epic per §4, it SHALL name the new folder `XXXX_00_<desc>` and write its epic-level file there.  It SHALL NOT create a story folder.

`/ptp:prompt-write`, `/ptp:brainstorm` or `/ptp:brainstorm-full` handed an existing change id, an epic container included, SHALL write into that folder.  `/ptp:brainstorm` or `/ptp:brainstorm-full` handed a `_00` id that does not exist SHALL STOP when its epic already has another container, and SHALL name that container.

`/ptp:plan` given free text SHALL still allocate `XXXX_01_<desc>` and SHALL create no container.

#### Scenario: A fresh brainstorm lands in the container

- **WHEN** `/ptp:brainstorm "add export"` runs, no id is given, and epic `0091` is allocated
- **THEN** it writes `openspec/changes/0091_00_add-export/brainstorm.md` and creates no `0091_01_*` folder

#### Scenario: A story brainstorm stays in its story

- **WHEN** `/ptp:brainstorm 0091_02_read-seam` runs and that folder exists
- **THEN** it writes `openspec/changes/0091_02_read-seam/brainstorm.md` and does not touch `0091_00_*`

#### Scenario: A plain plan creates no container

- **WHEN** `/ptp:plan "add export"` runs with no id and no brainstorm exists
- **THEN** it allocates `XXXX_01_add-export` and no `XXXX_00_*` folder is created

### Requirement: A planner handed a container id plans the epic's next story

`/ptp:plan` given a bare container id SHALL allocate no epic.  It SHALL name its change `XXXX_NN_<slug>`, where `<slug>` is the container's slug and `NN` is one above the highest story segment of epic `XXXX` among active and archived folders.  A container id that names no folder SHALL STOP.

It SHALL use the container's `brainstorm.md`, when present, as the decision source, read in place.  It SHALL read the container's `prompt.md` and `analysis.md` as request context.  It SHALL NOT copy any of them and SHALL write nothing into the container.

#### Scenario: The first story of a fresh epic

- **WHEN** `/ptp:plan 0091_00_add-export` runs and epic `0091` has no story folder, active or archived
- **THEN** it plans `0091_01_add-export` from `0091_00_add-export/brainstorm.md`, and `0091_01_add-export` holds no copy of that file

#### Scenario: A later story continues the numbering

- **WHEN** `/ptp:plan 0091_00_add-export` runs and `0091_01_*` is archived
- **THEN** it plans `0091_02_add-export`

### Requirement: Epic-level files are looked up in the story first, then the container

A reader looking for a story's `brainstorm.md`, `prompt.md` or `analysis.md` SHALL read the story folder's file first.  When that file is absent it SHALL read the epic container's file of the same name.  Existing epics that keep these files in a story folder SHALL need no migration.

`/ptp:plan` given a full story id SHALL treat a container `brainstorm.md` found this way as context only.  It SHALL still write that story's own `brainstorm.md`.

#### Scenario: An older epic's story file is still found

- **WHEN** a reader looks up `brainstorm.md` for `0060_01_x`, which holds one, and epic `0060` has no container
- **THEN** it reads `0060_01_x/brainstorm.md`

#### Scenario: A story without its own file falls back to the container

- **WHEN** a reader looks up `brainstorm.md` for `0091_01_add-export`, which has none, and `0091_00_add-export/brainstorm.md` exists
- **THEN** it reads the container's `brainstorm.md`
