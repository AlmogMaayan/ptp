# status Specification (delta)

This delta adds a NEW `status` capability describing the per-step lifecycle status table rendered by the read-only `/ptp:status` command. The two review steps are rendered as inferred / not-tracked and tolerate the absence of any durable marker; sibling slice `0014_02_review-completion-markers` later supplies that marker.

## ADDED Requirements

### Requirement: Per-step lifecycle status table

`/ptp:status` SHALL render, for each resolved change, a per-step lifecycle status table with one row per lifecycle step in this order: analysis, brainstorm, brainstorm review, plan, plan review, apply, apply completed. Each row SHALL carry a status cell and a signal/notes cell. The table SHALL end with a next-step recommendation.

#### Scenario: Table lists all seven lifecycle steps in order

- **WHEN** `/ptp:status <change-id>` runs for an existing change folder
- **THEN** it renders a table with rows, in order, for analysis, brainstorm, brainstorm review, plan, plan review, apply, and apply completed, followed by a next-step recommendation

### Requirement: Each step's status is derived from artifacts and validation

For each non-review step, `/ptp:status` SHALL derive the status cell read-only from the change folder, as follows: analysis from the existence of `analysis.md` (an optional step whose absence is neutral, not a problem); brainstorm from the existence of `brainstorm.md`; plan from the presence of `proposal.md`, `design.md`, and `tasks.md` (plus `specs/` when the change has behavior deltas) AND a passing `npx -y openspec validate <change-id> --strict`; apply from at least one checked `tasks.md` checkbox; and apply completed from `tasks.md` containing at least one checkbox AND zero unchecked checkboxes remaining (an empty `tasks.md` with no checkboxes is NOT apply-completed).

#### Scenario: Analysis absence is neutral

- **WHEN** the change folder has no `analysis.md`
- **THEN** the analysis row renders as not-started/optional and is NOT reported as a problem

#### Scenario: Plan consumes the validate result

- **WHEN** `proposal.md`, `design.md`, and `tasks.md` are present but `npx -y openspec validate <change-id> --strict` fails
- **THEN** the plan row renders as incomplete/invalid (noting the validate failure) rather than done, and the report does not abort

#### Scenario: Apply and apply-completed reflect the checkbox tally

- **WHEN** some but not all `tasks.md` checkboxes are checked
- **THEN** the apply row renders as started/in-progress and the apply-completed row renders as not-yet-complete; **WHEN** at least one checkbox exists and all are checked, apply completed renders as done; **WHEN** `tasks.md` has no checkboxes at all, apply completed renders as not started (not done)

### Requirement: Review steps render as inferred and tolerate marker absence

`/ptp:status` SHALL render the brainstorm review and plan review steps as an inferred / not-tracked value when no durable review marker exists, and SHALL NOT error or treat a missing marker as a missing artifact. The two review rows SHALL always appear in the table so the column contract exists for the durable marker added by `0014_02_review-completion-markers`.

#### Scenario: Missing review marker renders inferred, not an error

- **WHEN** no durable review marker exists for the change
- **THEN** the brainstorm review and plan review rows render as inferred / not-tracked and the command does not error

### Requirement: Next-step recommendation

`/ptp:status` SHALL end each change's table with a recommendation for the next ptp command, derived from the per-step signals using the existing recommendation ladder (no change folder → brainstorm or plan-multiple; validation fails → plan; clearly too big and not started → plan-multiple; valid with no tasks done → review-plan then apply; some tasks done → apply; all tasks done → review; reviewed and clean → archive).

#### Scenario: Recommendation follows the per-step signals

- **WHEN** a change is valid with some `tasks.md` checkboxes checked
- **THEN** the recommendation row recommends `/ptp:apply <change-id>` as the next command

### Requirement: Read-only guarantee

`/ptp:status` SHALL remain strictly read-only: it SHALL only run `openspec list`, `openspec list --specs`, `openspec show`, `openspec validate`, and read files under `openspec/changes/<change-id>/`. It SHALL NOT edit any file, SHALL NOT run `openspec apply` or `openspec archive`, and SHALL NOT run a branch guard.

#### Scenario: Status edits nothing

- **WHEN** `/ptp:status` runs for any selector
- **THEN** no file is created or modified and no `openspec apply` / `openspec archive` is run

### Requirement: Change-selector resolution and multi-change rendering

`/ptp:status` SHALL resolve its argument via the `ptp-change-selector` skill (single id, `epic:XXXX`, `story:NN`, `epic:XXXX story:NN`, `epic:all`, or empty = all active changes) and, when the selector resolves to more than one change, SHALL render one table per change in story order. One change with thin or missing artifacts SHALL NOT abort rendering of the remaining changes.

#### Scenario: Multi-change selector renders one table per change

- **WHEN** `/ptp:status epic:0014` resolves to multiple changes
- **THEN** one per-step table is rendered for each change in story order

### Requirement: Graceful tolerance of missing artifacts

`/ptp:status` SHALL render a sensible table when artifacts are missing, mapping each absent artifact to a not-started cell for its step rather than erroring. A change folder containing only `brainstorm.md` SHALL render a complete table (brainstorm done, downstream steps not started, review steps inferred).

#### Scenario: Fresh folder with only brainstorm.md

- **WHEN** the change folder contains only `brainstorm.md`
- **THEN** the table renders with brainstorm done, plan/apply/apply-completed not started, and the review steps inferred / not-tracked — without error
