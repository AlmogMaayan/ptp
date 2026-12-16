## MODIFIED Requirements

### Requirement: `/ptp:plan-multiple` re-cuts a change that returned `NEEDS SPLIT`

`/ptp:plan-multiple` SHALL operate in three modes differing only in how slices are named and what the
parent-deletion step preserves; the beats, the fan-out contract, the join, and the report SHALL be
identical.

**Container mode**, selected by an epic container id and tested before a size halt, SHALL follow the
`change-selector` capability's container decomposition requirement, with the container id as the
branch-guard leaf and the container named as untouched in the step-6 report.

**Fresh decomposition**, selected by a free-text request or by a monolithic change id passed no opus
re-cut input, SHALL allocate a fresh epic and name slices `XXXX_01`, `XXXX_02`, … . **Re-cut**,
selected by a change **id** that halted for size — its plan returned `NEEDS SPLIT`, or its plan review
returned `ARTIFACT BUDGET EXCEEDED` — or by a planned change id passed the opus re-cut input, SHALL
allocate **no epic** and SHALL name the slices as children of that change per the `change-selector`
capability's sub-story allocation.

Re-cut mode SHALL be selected by a change **id** and never by free text: every recommendation issued
from a size halt SHALL pass the resolved id, a scope-shaped argument otherwise taking
fresh-decomposition mode and allocating a new epic instead of replacing the halted change. Where
re-cut is entered from `ARTIFACT BUDGET EXCEEDED` the parent carries no planner-supplied division, and
the command SHALL derive one as it does for a fresh decomposition.

**Opus re-cut input.** An orchestrating command MAY supply an explicit opus re-cut input beside the request, carried the same way as the pre-resolved parallel posture.  The command SHALL NOT parse it from the request text and SHALL NOT infer it from `effort.md`.  Without it, a planned change id that has not halted for size SHALL keep fresh-decomposition mode.

The command SHALL refuse the input in beat 1, right after the token parse and before epic allocation, the branch guard and any main run, writing nothing, when the argument names no existing `openspec/changes/<id>/` folder that is not an epic container, when the epic has no container `brainstorm.md`, or when `openspec/brainstorms/<id>-brainstorm.md` already exists.  The input SHALL NOT change the "implementation already started" STOP.

Under the input, the beat-2 prompt SHALL carry the marker line `opus re-cut: <id>`.  On a split, the parent's `brainstorm.md` SHALL move to `openspec/brainstorms/<parent-id>-brainstorm.md` and its `analysis.md` SHALL move to the first child.  On `PLAN-MULTIPLE-FALLBACK`, the outer session SHALL NOT invoke `/ptp:plan`, SHALL leave the change folder untouched, and the step-6 report SHALL name the id as "no split, plan kept".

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

#### Scenario: A typed run on a planned change keeps fresh decomposition

- **WHEN** a user types `/ptp:plan-multiple 0001_03_bulk-load-seam`, that folder holds a plan that did not halt for size, and its `effort.md` line 1 is `opus.medium`
- **THEN** it runs in fresh-decomposition mode and allocates a new epic

#### Scenario: The opus re-cut input re-cuts a planned change

- **WHEN** an orchestrating command supplies the opus re-cut input for `0001_03_bulk-load-seam`, whose epic container holds a `brainstorm.md`, and beat 2 splits it
- **THEN** no epic is allocated, the beat-2 prompt carries `opus re-cut: 0001_03_bulk-load-seam`, the children are named `0001_03_01_…` and `0001_03_02_…`, the parent's `brainstorm.md` is at `openspec/brainstorms/0001_03_bulk-load-seam-brainstorm.md`, and its `analysis.md` is in `0001_03_01_…`

#### Scenario: An opus re-cut fallback keeps the plan

- **WHEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK` under the opus re-cut input for `0001_03_bulk-load-seam`
- **THEN** no `/ptp:plan` runs, `openspec/changes/0001_03_bulk-load-seam/` holds the same files afterward, and the report names it "no split, plan kept"

#### Scenario: The opus re-cut input is refused without a container brainstorm

- **WHEN** the opus re-cut input is supplied for a planned change whose epic has no container `brainstorm.md`
- **THEN** the command refuses in beat 1 before the branch guard, starts no main run, and writes nothing
