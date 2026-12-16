## ADDED Requirements

### Requirement: The contract defines the epic container's contents

The contract SHALL state what an epic container (`XXXX_00_<slug>`, defined by `ptp-change-selector`) may hold.  It MAY hold `prompt.md`, `brainstorm.md`, `analysis.md`, and review markers under `stages/`.  It SHALL NOT hold `proposal.md`, `design.md`, `tasks.md`, `specs/`, `effort.md`, or `.openspec.yaml`.

Each file a container holds SHALL follow the §4 prose rules, and the §1 ownership row of its file name where one exists.

#### Scenario: A container holds only epic-level files

- **WHEN** a ptp writer places files in `openspec/changes/0083_00_x/`
- **THEN** each file is one of `prompt.md`, `brainstorm.md`, `analysis.md`, or a `stages/` marker

#### Scenario: Planning artifacts never land in a container

- **WHEN** a planning run would write `proposal.md`, `tasks.md` or a spec delta
- **THEN** it writes into a story folder `XXXX_NN_<desc>` with `NN` of `01` or above, never into the container
