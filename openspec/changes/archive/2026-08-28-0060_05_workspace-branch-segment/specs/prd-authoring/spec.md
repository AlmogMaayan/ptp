# prd-authoring — spec delta

## MODIFIED Requirements

### Requirement: prd command

The system SHALL provide a `/ptp:prd` command that authors an epic-scoped Product Requirements
Document co-located in the change folder (`openspec/changes/<id>/prd.md`, where `<id>` is the epic's
lowest-numbered story). The command SHALL be a thin entry point that runs the `ptp-branch-guard`
preamble before any file write (on `master` it SHALL derive a branch per the branch-name shape the
`workspace` capability owns and launch the minimal `ptp-branch-prep` workflow; on a feature branch it
SHALL be a no-op), then delegates selector
resolution, epic projection (an additive layer over the `ptp-change-selector` grammar, owned by
`ptp-prd`), and PRD authoring to the `ptp-prd` skill. The command SHALL be non-interactive (no
`AskUserQuestion`). The command SHALL NOT emit `proposal.md`, `design.md`, `tasks.md`, spec deltas,
or code, and SHALL recommend `/ptp:plan` as the next step. The command SHALL NOT modify the
`ptp-change-selector` grammar — the epic projection is an additive layer inside `ptp-prd`. The command
SHALL NOT create a standalone `openspec/prds/` folder.

#### Scenario: Happy path — author a PRD for a targeted epic

- **WHEN** the user runs `/ptp:prd <changeid | epic:XXXX | story:XX>` on a feature branch
- **THEN** the command runs the branch guard (no-op on a feature branch), resolves the selector,
  projects it to the target epic(s), and the `ptp-prd` skill writes `openspec/changes/<id>/prd.md`
  for each targeted epic (where `<id>` is the epic's lowest-numbered story), then recommends `/ptp:plan`

#### Scenario: Command writes a file, so the branch guard runs first

- **WHEN** `/ptp:prd` is invoked while HEAD is `master`
- **THEN** the command derives a feature branch per the branch-name shape the `workspace` capability
  owns and launches `ptp-branch-prep` before writing any PRD file (it is not branch-exempt, unlike
  read-only commands such as `/ptp:status`)

#### Scenario: Command emits only a PRD

- **WHEN** `/ptp:prd` completes
- **THEN** the only persistent PRD output it has authored is `openspec/changes/<id>/prd.md` (one
  per targeted epic; no standalone `openspec/prds/` folder is created); the fresh `prd:generate`
  staging file is moved out of `.taskmaster/docs/` (absent after relocation), with at most a renamed
  pre-existing stale backup left behind, plus ordinary branch/directory setup — and it has NOT written
  any `proposal.md`, `design.md`, `tasks.md`, spec delta, or source code, and it recommends `/ptp:plan`
  as the next step

#### Scenario: Selector grammar is unchanged

- **WHEN** `/ptp:prd` resolves `epic:XXXX`, a bare change id, `story:NN`, multiple targets,
  `epic:all`, or an omitted selector
- **THEN** it uses the existing `ptp-change-selector` grammar unchanged and projects the result to a
  set of epics inside `ptp-prd` (the compound `epic:XXXX story:NN` binds as one selector; multiple
  whitespace-separated selectors are each projected to their epic and unioned, order/grouping-
  independently), producing one PRD per epic

#### Scenario: Empty selection — nothing to do

- **WHEN** the selector is omitted (or resolves to all active epics) and no epics are active
- **THEN** the command reports nothing-to-do and exits normally without writing any PRD and without
  erroring
