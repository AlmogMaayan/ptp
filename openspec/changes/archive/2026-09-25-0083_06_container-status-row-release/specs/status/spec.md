## ADDED Requirements

### Requirement: An epic container renders as one informational row

When a resolved folder is an epic container `XXXX_00_<slug>`, `/ptp:status` SHALL render a section heading naming it as an epic container, followed by exactly one row.  The row's step SHALL be `container`, its status SHALL be `container, not plannable`, and its notes SHALL list which of `prompt.md`, `brainstorm.md`, `analysis.md` and `stages/` are present.

When the container's `stages/brainstorm.json` is well-formed under the brainstorm-review marker rule, the notes SHALL add that marker's rendering.  Any other marker state SHALL add nothing and SHALL never be an error.

For a container, `/ptp:status` SHALL NOT run `openspec validate`, tally checkboxes, read `stages/code.json`, `stages/apply.json` or `stages/archive.json`, render the nine-row table, or compute a recommendation.  The row SHALL carry no archive-readiness verdict.

When an explicit bare container id has no active folder, `/ptp:status` SHALL render the row from the matching `openspec/epics_00/<YYYY-MM-DD>-<id>/` folder and SHALL say so in the notes.  When neither exists, it SHALL emit the existing "no change folder yet" note.

#### Scenario: A container renders one row

- **WHEN** `/ptp:status 0083_00_x` runs and the folder holds `prompt.md` and `brainstorm.md`
- **THEN** one row renders with status `container, not plannable` and notes naming `prompt.md` and `brainstorm.md`, and no `openspec validate` runs

#### Scenario: A container gets no archive verdict

- **WHEN** a container folder holds a `stages/archive.json` file
- **THEN** the file is not read, and no archive row or recommendation is rendered

#### Scenario: A moved container is read from epics_00

- **WHEN** `/ptp:status 0083_00_x` runs, no active `0083_00_x` exists, and `openspec/epics_00/2026-09-25-0083_00_x/` exists
- **THEN** the container row renders from that folder, and its notes name the `epics_00` location

## MODIFIED Requirements

### Requirement: Each step's status is derived from artifacts and validation

For each non-review step of a change that is not an epic container, `/ptp:status` SHALL derive the status cell read-only from the change folder, as follows: analysis from the existence of `analysis.md` (an optional step whose absence is neutral, not a problem); brainstorm from the existence of `brainstorm.md`; for these two rows only, a file absent from the change folder SHALL be looked up in the epic's active container per the `ptp-change-selector` story-then-container rule, and one found there SHALL render as present with notes naming the container, while the brainstorm review row still reads only the change's own `stages/brainstorm.json`; plan from the presence of `proposal.md` and `tasks.md` (plus `specs/` when the change has behavior deltas) AND a passing `npx -y openspec validate <change-id> --strict`; apply from at least one checked `tasks.md` checkbox; and apply completed from `tasks.md` containing at least one checkbox AND zero unchecked checkboxes remaining (an empty `tasks.md` with no checkboxes is NOT apply-completed).

`design.md` SHALL NOT be a required artifact for the plan cell. Under the compact artifact contract `design.md` exists only when a change carries non-obvious decisions, invariants, interfaces, data flow, or failure/migration behavior, so its absence is a legitimate shape rather than an incomplete plan. `/ptp:status` SHALL still inspect `design.md` and SHALL disclose its presence or absence in the plan row's Signal/Notes cell (for example `design: present` or `design: absent (conditional)`), but that disclosure SHALL NOT lower the plan status cell, SHALL NOT be rendered as a problem or a warning, and SHALL NOT change the Step E next-step recommendation. A change that does carry `design.md` SHALL render exactly as it does today.

This requirement changes no other cell's derivation, does not add or reorder a row in the nine-row lifecycle table, and does not weaken the read-only guarantee.

#### Scenario: Analysis absence is neutral

- **WHEN** neither the change folder nor its epic's container has `analysis.md`
- **THEN** the analysis row renders as not-started/optional and is NOT reported as a problem

#### Scenario: A change with no design.md still renders plan-done

- **WHEN** the change folder contains `proposal.md`, `tasks.md`, and `specs/` but no `design.md`, and `npx -y openspec validate <change-id> --strict` passes
- **THEN** the plan row renders as done, its Signal/Notes cell discloses that `design.md` is absent by design, no problem or warning is emitted for the absence, and the next-step recommendation is the same one a change carrying `design.md` would receive

#### Scenario: Plan consumes the validate result

- **WHEN** `proposal.md` and `tasks.md` are present but `npx -y openspec validate <change-id> --strict` fails
- **THEN** the plan row renders as incomplete/invalid (noting the validate failure) rather than done, and the report does not abort

#### Scenario: Apply and apply-completed reflect the checkbox tally

- **WHEN** some but not all `tasks.md` checkboxes are checked
- **THEN** the apply row renders as started/in-progress and the apply-completed row renders as not-yet-complete; **WHEN** at least one checkbox exists and all are checked, apply completed renders as done; **WHEN** `tasks.md` has no checkboxes at all, apply completed renders as not started (not done)

#### Scenario: A story planned from a container shows its brainstorm

- **WHEN** `/ptp:status 0091_01_a` runs, `0091_01_a` has no `brainstorm.md`, and `0091_00_x` holds one
- **THEN** the brainstorm row renders as present, and its notes name `0091_00_x`

### Requirement: Per-step lifecycle status table

`/ptp:status` SHALL render, for each resolved change that is not an epic container, a per-step lifecycle status table with one row per
lifecycle step in this order: analysis, brainstorm, brainstorm review, plan, plan review, apply, apply
completed, **code review**, **archive**. Each row SHALL carry a status cell and a signal/notes cell. The
table SHALL end with a next-step recommendation.  An epic container SHALL render as its single informational row instead.

The two rows added here are read from stage records — **code review** from
`openspec/changes/<change-id>/stages/code.json` and **archive** from
`openspec/changes/<change-id>/stages/archive.json` — through the stage-records tolerant-read rule, and
SHALL always appear in the table even when both records are absent.

#### Scenario: Table lists all nine lifecycle steps in order

- **WHEN** `/ptp:status <change-id>` runs for an existing change folder that is not an epic container
- **THEN** it renders a table with rows, in order, for analysis, brainstorm, brainstorm review, plan, plan
  review, apply, apply completed, code review, and archive, followed by a next-step recommendation

#### Scenario: The two new rows appear even with no stage records

- **WHEN** a non-container change folder has no `stages/code.json` and no `stages/archive.json`
- **THEN** the code-review and archive rows still appear, each rendering as unknown / not tracked, and the
  command does not error

### Requirement: Read-only guarantee

`/ptp:status` SHALL remain strictly read-only: it SHALL only run `openspec list`, `openspec list --specs`, `openspec show`, `openspec validate`, read files under `openspec/changes/<change-id>/` and its epic's container folder, and, for an explicit container id with no active folder, read files under `openspec/epics_00/<YYYY-MM-DD>-<change-id>/`. It SHALL NOT edit any file, SHALL NOT run `openspec apply` or `openspec archive`, and SHALL NOT run a branch guard.

#### Scenario: Status edits nothing

- **WHEN** `/ptp:status` runs for any selector
- **THEN** no file is created or modified and no `openspec apply` / `openspec archive` is run

### Requirement: Change-selector resolution and multi-change rendering

`/ptp:status` SHALL resolve its argument via the `ptp-change-selector` skill (single id, `epic:XXXX`, `story:NN`, `epic:XXXX story:NN`, `epic:all`, or empty = all active changes) and, when the selector resolves to more than one change, SHALL render one table per change in story order. One change with thin or missing artifacts SHALL NOT abort rendering of the remaining changes.

The empty selector, `epic:all` and `epic:XXXX` SHALL also list each covered epic's container, first within its epic.  `story:NN` and `epic:XXXX story:NN` SHALL never list a container.

#### Scenario: Multi-change selector renders one table per change

- **WHEN** `/ptp:status epic:0014` resolves to multiple changes
- **THEN** one per-step table is rendered for each change in story order

#### Scenario: An epic's container renders before its stories

- **WHEN** `/ptp:status epic:0083` runs and `0083_00_x` and `0083_01_a` exist
- **THEN** the container row for `0083_00_x` renders first, then the table for `0083_01_a`

### Requirement: Next-step recommendation

`/ptp:status` SHALL end each change's table with a recommendation for the next ptp command, derived from the per-step signals using the existing recommendation ladder (no change folder → brainstorm or plan-multiple; validation fails → plan; clearly too big and not started → plan-multiple; valid with no tasks done → review-plan then apply; some tasks done → apply; all tasks done → review; reviewed and clean → archive).  An epic container's row SHALL carry no recommendation.

#### Scenario: Recommendation follows the per-step signals

- **WHEN** a change is valid with some `tasks.md` checkboxes checked
- **THEN** the recommendation row recommends `/ptp:apply <change-id>` as the next command

### Requirement: Graceful tolerance of missing artifacts

`/ptp:status` SHALL render a sensible table when artifacts are missing, mapping each absent artifact to a not-started cell for its step rather than erroring. A change folder that is not an epic container and contains only `brainstorm.md` SHALL render a complete table (brainstorm done, downstream steps not started, review steps inferred).

#### Scenario: Fresh folder with only brainstorm.md

- **WHEN** a change folder that is not an epic container contains only `brainstorm.md`
- **THEN** the table renders with brainstorm done, plan/apply/apply-completed not started, and the review steps inferred / not-tracked — without error
