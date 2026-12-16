# status delta — design.md becomes a disclosed, non-gating signal

## MODIFIED Requirements

### Requirement: Each step's status is derived from artifacts and validation

For each non-review step, `/ptp:status` SHALL derive the status cell read-only from the change folder, as follows: analysis from the existence of `analysis.md` (an optional step whose absence is neutral, not a problem); brainstorm from the existence of `brainstorm.md`; plan from the presence of `proposal.md` and `tasks.md` (plus `specs/` when the change has behavior deltas) AND a passing `npx -y openspec validate <change-id> --strict`; apply from at least one checked `tasks.md` checkbox; and apply completed from `tasks.md` containing at least one checkbox AND zero unchecked checkboxes remaining (an empty `tasks.md` with no checkboxes is NOT apply-completed).

`design.md` SHALL NOT be a required artifact for the plan cell. Under the compact artifact contract `design.md` exists only when a change carries non-obvious decisions, invariants, interfaces, data flow, or failure/migration behavior, so its absence is a legitimate shape rather than an incomplete plan. `/ptp:status` SHALL still inspect `design.md` and SHALL disclose its presence or absence in the plan row's Signal/Notes cell (for example `design: present` or `design: absent (conditional)`), but that disclosure SHALL NOT lower the plan status cell, SHALL NOT be rendered as a problem or a warning, and SHALL NOT change the Step E next-step recommendation. A change that does carry `design.md` SHALL render exactly as it does today.

This requirement changes no other cell's derivation, does not add or reorder a row in the nine-row lifecycle table, and does not weaken the read-only guarantee.

#### Scenario: Analysis absence is neutral

- **WHEN** the change folder has no `analysis.md`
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
