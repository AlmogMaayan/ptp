## MODIFIED Requirements

### Requirement: Decomposition preserves the monolithic brainstorm before deletion

When `/ptp:plan-multiple` decomposes an existing monolithic change into slices in fresh-decomposition
mode, the system SHALL preserve that change's epic-level files before deleting the monolithic change
folder. Specifically, in plan-multiple step 4, after step 1 has confirmed an existing
`openspec/changes/<id>/` folder with no implementation started, the command SHALL — before deleting
the folder — move each of `prompt.md`, `brainstorm.md` and `analysis.md` that the folder holds into
the new epic's container `XXXX_00_<desc>`, per the `change-selector` capability's fresh-split
container requirement, and only then delete the monolithic folder. The command SHALL NOT delete a
monolithic folder whose `brainstorm.md` has not first been preserved. Other monolithic artifacts
(proposal/design/tasks/spec deltas/effort) are still discarded, since their thinking is folded into
the slices in step 2. In re-cut mode the parent's files SHALL instead move as the `change-selector`
capability's sub-story allocation states, and the epic container SHALL NOT be touched. In container
mode nothing is moved and nothing is deleted. This preservation behavior is inherited by `/ptp:full`
and `/ptp:full-plan`, which delegate to plan-multiple and do not restate the deletion.

#### Scenario: Monolithic change with a brainstorm is preserved then deleted

- **WHEN** plan-multiple step 4 runs in fresh-decomposition mode for an existing
  `openspec/changes/<id>/` (no implementation started) that contains `brainstorm.md`
- **THEN** the command moves `brainstorm.md` into the new epic's `XXXX_00_<desc>/` container, and
  only afterward deletes the `openspec/changes/<id>/` folder

#### Scenario: Monolithic change without a brainstorm is deleted unchanged

- **WHEN** plan-multiple step 4 runs in fresh-decomposition mode for an existing
  `openspec/changes/<id>/` (no implementation started) that does NOT contain `brainstorm.md`
- **THEN** the container's `brainstorm.md` is beat 2's decompose capsule, and the
  `openspec/changes/<id>/` folder is deleted

#### Scenario: No monolithic folder leaves step 4 a no-op

- **WHEN** plan-multiple splits a fresh request with no pre-existing `openspec/changes/<id>/`
  folder
- **THEN** step 4 moves and deletes nothing, and the new container's `brainstorm.md` is beat 2's capsule

#### Scenario: Destination directory differs from the brainstorm-only directory

- **WHEN** plan-multiple preserves a monolithic brainstorm in fresh-decomposition mode
- **THEN** it writes into the epic container, never under `openspec/brainstorms/`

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
