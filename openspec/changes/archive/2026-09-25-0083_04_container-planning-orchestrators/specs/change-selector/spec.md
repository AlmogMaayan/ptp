## ADDED Requirements

### Requirement: A decomposer handed an epic container plans its slices into that epic

When `/ptp:plan-multiple` or `/ptp:brainstorm-decompose` is given a bare epic container id, it SHALL allocate no epic.  It SHALL number its slices consecutively from the epic's next story number, per §4c.

It SHALL read the container's files in place.  It SHALL NOT write, move or delete the container.

On fallback, `/ptp:plan-multiple` SHALL hand the container id to `/ptp:plan`.  `/ptp:brainstorm-decompose` SHALL hand `/ptp:brainstorm` a fresh story id, never the container id.

#### Scenario: A fresh container is split into its first stories

- **WHEN** `/ptp:plan-multiple 0091_00_add-export` splits into two slices and epic `0091` has no story folder
- **THEN** the slices are `0091_01_*` and `0091_02_*`, and `0091_00_add-export` is unchanged

### Requirement: A fresh decomposition that splits gives its epic a container

On the split path, a fresh decomposition SHALL create its new epic's container `XXXX_00_<desc>` before any member starts.

`/ptp:plan-multiple` SHALL move the input folder's `prompt.md`, `brainstorm.md` and `analysis.md` into it.  When no `brainstorm.md` was moved, it SHALL write its decompose capsule there.  `/ptp:brainstorm-decompose` SHALL write its capsule there and copy nothing from its input.

The capsule SHALL carry no slice list.  No member SHALL write into the container.  A fallback SHALL create no container.

#### Scenario: A monolith's epic-level files move into the new container

- **WHEN** `/ptp:plan-multiple 0090_01_big` splits in fresh mode under new epic `0092`, and `0090_01_big` holds `prompt.md` and `brainstorm.md`
- **THEN** both files move into `0092_00_big/`, not into a slice

### Requirement: A re-cut never touches the epic container

A `NEEDS SPLIT` re-cut SHALL NOT create, write, move or delete its epic's container.

#### Scenario: Re-cutting a story leaves the container alone

- **WHEN** `/ptp:plan-multiple 0091_02_x` re-cuts a story and `0091_00_add-export` exists
- **THEN** `0091_00_add-export` holds the same files afterward
