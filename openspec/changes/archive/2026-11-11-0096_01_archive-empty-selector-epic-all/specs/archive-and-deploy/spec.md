## REMOVED Requirements

### Requirement: Empty selector defers to archive's existing default

**Reason**: An empty archive-family selector now resolves exactly as `epic:all`, so there is no disambiguation left to defer to.

**Migration**: See the added requirement "Empty selector resolves as epic:all".

## MODIFIED Requirements

### Requirement: The archive family closes an epic container after its stories

`/ptp:archive` SHALL end each invocation with one closing step, run in the outer session after its story loop ends, whether that loop finished or stopped at a blocker.  `/ptp:archive-force` SHALL run the same step after its per-change work, and `/ptp:archive-and-deploy` SHALL run it at the end of Phase A, including a Phase A stopped at a blocker, before the archive-convergence gate.  A container SHALL never be a story target.

The step SHALL check every epic with a story this run archived, and every epic the selector covers that has a container and no active story.  For each checked epic that has a container, the step SHALL:

- keep the container when any folder of that epic with a story path other than exactly `00` remains under `openspec/changes/`;
- keep both and report them when the epic has two container folders;
- otherwise move the container, unchanged, to `openspec/epics_00/<YYYY-MM-DD>-<container-id>`, creating `openspec/epics_00/` when missing;
- fail that epic and leave the container in place when the target already exists.

The move SHALL be one rename that never nests the source inside an existing directory.  It SHALL run no spec sync and no `openspec archive` or `openspec validate`, and SHALL write no `stages/archive.json`.

The report SHALL carry one line per checked container: its target, or why it stayed or failed.  A failed move SHALL NOT undo an archived story, and SHALL NOT affect the archive-convergence gate, which keys only on story terminal states.

`/ptp:archive` SHALL ask no new question.  Its action summary SHALL list the planned container moves.  `/ptp:archive-force` SHALL name lone-container epics in its non-blocking scope line.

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

## ADDED Requirements

### Requirement: Empty selector resolves as epic:all

When invoked with an empty selector, `/ptp:archive-and-deploy` SHALL resolve it exactly as `epic:all`, per the archive-family resolution in `ptp-change-selector`.  It SHALL ask no question about which change to archive.

#### Scenario: empty selector resolves as epic:all

- **WHEN** `/ptp:archive-and-deploy` is invoked with no selector
- **THEN** the command resolves the same changes and covered epics that `epic:all` resolves, in `(epic, story)` ascending order, and asks no question about which change to archive

#### Scenario: an empty selector still deploys only if every change archives

- **WHEN** `/ptp:archive-and-deploy` is invoked with no selector and one resolved change still has unchecked tasks
- **THEN** the story loop stops at that change, the container closing step runs, and the command does NOT deploy

### Requirement: Force-archive prints its scope and asks no question

`/ptp:archive-force` SHALL resolve an empty selector exactly as `epic:all`.  Before its first archive it SHALL print one scope line listing the resolved change ids and every covered epic that has a container and no active story.  The line SHALL be information only: the command SHALL NOT stop, ask or wait, for any selector.

#### Scenario: A bare force-archive runs without a question

- **WHEN** `/ptp:archive-force` runs with no argument, `0083_01_a` is active and `0090_00_x` is a lone container
- **THEN** it prints a scope line naming `0083_01_a` and epic `0090`, then force-archives `0083_01_a` and runs the closing step, with no question asked

#### Scenario: An explicit selector also prints the scope line

- **WHEN** `/ptp:archive-force epic:0083` runs
- **THEN** it prints the scope line for epic `0083`'s resolved ids and proceeds without waiting
