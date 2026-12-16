# plan-multiple Specification

## ADDED Requirements

### Requirement: Decomposition preserves the monolithic brainstorm before deletion

When `/ptp:plan-multiple` decomposes an existing monolithic change into slices, the system SHALL
preserve that change's `brainstorm.md` before deleting the monolithic change folder. Specifically, in
plan-multiple step 4, after step 1 has confirmed an existing `openspec/changes/<id>/` folder with no
implementation started, the command SHALL — before deleting the folder — check whether
`openspec/changes/<id>/brainstorm.md` exists; if it does, the command SHALL create
`openspec/brainstorm/` if it does not yet exist and SHALL move `brainstorm.md` to
`openspec/brainstorm/<id>-brainstorm.md`, and only then delete the monolithic folder. The command
SHALL NOT delete a monolithic folder whose `brainstorm.md` has not first been preserved. Other
monolithic artifacts (proposal/design/tasks/spec deltas) are still discarded, since their thinking is
folded into the slices in step 2. This preservation behavior is inherited by `/ptp:full` and
`/ptp:full-plan`, which delegate to plan-multiple and do not restate the deletion.

#### Scenario: Monolithic change with a brainstorm is preserved then deleted

- **WHEN** plan-multiple step 4 runs for an existing `openspec/changes/<id>/` (no implementation
  started) that contains `brainstorm.md`
- **THEN** the command creates `openspec/brainstorm/` if it does not yet exist, moves
  `brainstorm.md` to `openspec/brainstorm/<id>-brainstorm.md`, and only afterward deletes the
  `openspec/changes/<id>/` folder

#### Scenario: Monolithic change without a brainstorm is deleted unchanged

- **WHEN** plan-multiple step 4 runs for an existing `openspec/changes/<id>/` (no implementation
  started) that does NOT contain `brainstorm.md`
- **THEN** the command does not create `openspec/brainstorm/` and deletes the
  `openspec/changes/<id>/` folder exactly as before

#### Scenario: No monolithic folder leaves step 4 a no-op

- **WHEN** plan-multiple is run as a fresh request with no pre-existing `openspec/changes/<id>/`
  folder
- **THEN** step 4 is skipped entirely — nothing is moved, no `openspec/brainstorm/` directory is
  created, and nothing is deleted

#### Scenario: Destination directory differs from the brainstorm-only directory

- **WHEN** plan-multiple preserves a monolithic brainstorm
- **THEN** it writes to `openspec/brainstorm/` (singular), which is distinct from the
  `openspec/brainstorms/` (plural) directory used by `/ptp:brainstorm-only`, and the two directories
  coexist without one replacing the other
