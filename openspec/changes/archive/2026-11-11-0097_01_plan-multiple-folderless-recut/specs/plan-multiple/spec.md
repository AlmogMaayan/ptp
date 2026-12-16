## MODIFIED Requirements

### Requirement: `/ptp:plan-multiple` re-cuts a change that returned `NEEDS SPLIT`

`/ptp:plan-multiple` SHALL operate in three modes differing only in how slices are named and what the
parent-deletion step preserves; the beats, the fan-out contract, the join, and the report SHALL be
identical.

**Container mode**, selected by an epic container id and tested before a size halt, SHALL follow the
`change-selector` capability's container decomposition requirement, with the container id as the
branch-guard leaf and the container named as untouched in the step-6 report.

**Fresh decomposition**, selected by a free-text request or a monolithic change id, SHALL allocate a
fresh epic and name slices `XXXX_01`, `XXXX_02`, … . **Re-cut**, selected by a change **id** that
halted for size — its plan returned `NEEDS SPLIT`, or its plan review returned
`ARTIFACT BUDGET EXCEEDED` — SHALL allocate **no epic** and SHALL name the slices as children of that
change per the `change-selector` capability's sub-story allocation.

Re-cut mode SHALL be selected by a change **id** and never by free text: every recommendation issued
from a size halt SHALL pass the resolved id, a scope-shaped argument otherwise taking
fresh-decomposition mode and allocating a new epic instead of replacing the halted change. Where
re-cut is entered from `ARTIFACT BUDGET EXCEEDED` the parent carries no planner-supplied division, and
the command SHALL derive one as it does for a fresh decomposition.

**Folderless re-cut.** A full story id (story path not `00`) that names no `openspec/changes/<id>/` folder and no archived change (date prefix stripped), and whose epic has an active container `XXXX_00_*` under `openspec/changes/`, SHALL select re-cut mode.  This reading SHALL be tested after the existing-folder reading and before the fresh-request reading.

Such a re-cut SHALL read the container's `prompt.md`, `brainstorm.md` and `analysis.md` in place as the parent's input.  It SHALL allocate no epic, SHALL name its children per the `change-selector` capability's sub-story allocation, SHALL move and delete nothing, and SHALL NOT write the container.

Its member prompts SHALL name the container id as read-only context.  Its terminal report SHALL name the parent as folderless, with nothing moved.

A folderless full story id whose epic has no active container, or that names an archived change, SHALL keep the fresh-decomposition reading.

In re-cut mode the command SHALL move every artifact the children do not re-author —
`analysis.md`, `brainstorm.md` — out of the parent before deleting it, and SHALL repoint every active
sibling's dependency on the parent onto the split's last child. Both the artifact moves and the
dependency edits SHALL be named in the terminal report.

A member returning `NEEDS SPLIT` SHALL be recorded as **not planned but successful**, its proposed
child ids and scopes carried into the report with the recommended re-cut of that slice. It SHALL NOT
be recorded as failed, refused, or cross-reference-unverified, SHALL NOT be re-run unchanged, and
SHALL NOT permit an apply command to be offered.

#### Scenario: A re-cut allocates no epic

- **WHEN** `/ptp:plan-multiple 0001_03_bulk-load-seam` is invoked for a slice that returned
  `NEEDS SPLIT`
- **THEN** no fresh epic is allocated and the slices are named `0001_03_01_…` and `0001_03_02_…`

#### Scenario: The report names the artifact moves and dependency edits

- **WHEN** a re-cut moves an `analysis.md` into the first child and repoints one sibling's dependency
- **THEN** the terminal report names the replaced parent, where each artifact moved, and every
  repointed reference

#### Scenario: A NEEDS SPLIT member does not fail the run

- **WHEN** one member of a decomposition returns `NEEDS SPLIT`
- **THEN** it is reported as a success with its proposed child ids, no apply command is offered, and
  the member is not recorded as a failure

#### Scenario: A container id is not re-cut

- **WHEN** `/ptp:plan-multiple 0091_00_add-export` is invoked
- **THEN** it runs in container mode, allocates no epic, and deletes no folder

#### Scenario: A folderless story under an active container is re-cut

- **WHEN** `/ptp:plan-multiple 0091_01_add-export` is invoked, no `0091_01_add-export` folder exists
  active or archived, and `0091_00_add-export` is active
- **THEN** no epic is allocated, the slices are named `0091_01_01_…` and `0091_01_02_…`, the
  container's files are read in place, nothing is moved or deleted, and `0091_00_add-export` holds the
  same files afterward

#### Scenario: A folderless story with no active container stays a fresh request

- **WHEN** `/ptp:plan-multiple 0091_01_add-export` is invoked and neither `0091_01_add-export` nor any
  `0091_00_*` folder exists under `openspec/changes/`
- **THEN** it runs in fresh-decomposition mode and allocates a new epic

#### Scenario: An archived story id is not re-cut

- **WHEN** `/ptp:plan-multiple 0091_01_add-export` is invoked, `0091_01_add-export` exists only under
  `openspec/changes/archive/`, and `0091_00_add-export` is active
- **THEN** it runs in fresh-decomposition mode and allocates a new epic
