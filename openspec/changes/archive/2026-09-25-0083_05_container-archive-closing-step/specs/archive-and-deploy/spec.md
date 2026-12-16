## ADDED Requirements

### Requirement: The archive family closes an epic container after its stories

`/ptp:archive` SHALL end each invocation with one closing step, run in the outer session after its story loop ends, whether that loop finished or stopped at a blocker.  `/ptp:archive-force` SHALL run the same step after its per-change work, and `/ptp:archive-and-deploy` SHALL run it at the end of Phase A, including a Phase A stopped at a blocker, before the archive-convergence gate.  A container SHALL never be a story target.

The step SHALL check every epic with a story this run archived, and every epic the selector covers that has a container and no active story.  For each checked epic that has a container, the step SHALL:

- keep the container when any folder of that epic with a story path other than exactly `00` remains under `openspec/changes/`;
- keep both and report them when the epic has two container folders;
- otherwise move the container, unchanged, to `openspec/epics_00/<YYYY-MM-DD>-<container-id>`, creating `openspec/epics_00/` when missing;
- fail that epic and leave the container in place when the target already exists.

The move SHALL be one rename that never nests the source inside an existing directory.  It SHALL run no spec sync and no `openspec archive` or `openspec validate`, and SHALL write no `stages/archive.json`.

The report SHALL carry one line per checked container: its target, or why it stayed or failed.  A failed move SHALL NOT undo an archived story, and SHALL NOT affect the archive-convergence gate, which keys only on story terminal states.

`/ptp:archive` SHALL ask no new question.  Its action summary SHALL list the planned container moves.  `/ptp:archive-force` SHALL list lone-container epics in its one-time empty/all confirmation.

#### Scenario: The last story's archive closes the epic

- **WHEN** `/ptp:archive epic:0083` archives `0083_01_a` and `0083_02_b`, and `0083_00_x` exists
- **THEN** `0083_00_x` moves unchanged to `openspec/epics_00/<today>-0083_00_x`, and the report names that target

#### Scenario: An active story keeps the container

- **WHEN** `/ptp:archive epic:0083 story:01` archives `0083_01_a` while `0083_02_b` is still active
- **THEN** `0083_00_x` stays, and the report names `0083_02_b` as the reason

#### Scenario: A refused story keeps the container

- **WHEN** `/ptp:archive epic:0083` refuses `0083_02_b` on unchecked tasks
- **THEN** `0083_00_x` stays in `openspec/changes/`

#### Scenario: An existing target fails clearly

- **WHEN** the closing step would move `0083_00_x` and `openspec/epics_00/<today>-0083_00_x` already exists
- **THEN** `0083_00_x` stays, nothing is nested or overwritten, and the report names the existing target

#### Scenario: A failed move does not block the deploy

- **WHEN** `/ptp:archive-and-deploy epic:0083` archives every story and the container move fails
- **THEN** the archived stories stay archived, the failure is reported, and Phase B runs

#### Scenario: No archive stage record for a container

- **WHEN** a container is moved to `openspec/epics_00/`
- **THEN** no `stages/archive.json` is written into it, and any existing `stages/` markers move with it unchanged

## MODIFIED Requirements

### Requirement: The archive gates are artifact-shape agnostic and rewrite nothing

The archive flow SHALL gate on exactly three conditions — every `tasks.md` checkbox checked, a passing
`npx -y openspec validate <change-id> --strict`, and the interactive review-clean confirmation at the
resolved `review.minSeverity` — and SHALL NOT add any artifact-presence gate. In particular the
absence of `design.md`, `TLDR.md`, `brainstorm.md`, `analysis.md`, or `effort.md` SHALL NOT refuse,
warn about, or delay an archive: under the compact artifact contract `design.md` is conditional and
`TLDR.md` is never created.

The flow SHALL be equally tolerant in the other direction. A change folder created under the older
contract — carrying `TLDR.md`, a multi-line `effort.md`, or a `design.md` written for mechanical work
— SHALL archive unchanged. The archive flow SHALL NOT rewrite, compact, trim, reformat, or delete any
artifact of the change it is archiving, and SHALL NOT rewrite any artifact already under
`openspec/changes/archive/`. Its only writes remain the folder move, the delta-spec sync into
`openspec/specs/`, `<archive-location>/stages/archive.json`, and the closing step's unchanged move of
an epic container into `openspec/epics_00/`.

#### Scenario: A compact change with no design.md archives normally

- **WHEN** a change whose folder contains `proposal.md`, `tasks.md`, and `specs/` but no `design.md`
  and no `TLDR.md` passes the tasks-complete, validation, and review-clean gates
- **THEN** the archive proceeds, no warning about a missing artifact is emitted, and the archive
  report and `stages/archive.json` are exactly what an equivalent change carrying `design.md` would
  produce

#### Scenario: A legacy change keeps its artifacts through the archive

- **WHEN** a change folder created under the older contract carries `TLDR.md` and a multi-line
  `effort.md` and passes all three gates
- **THEN** the archive moves the folder with those files intact, neither file is rewritten, trimmed,
  or deleted, and no artifact already under `openspec/changes/archive/` is modified
