## ADDED Requirements

### Requirement: `/ptp:full` plans an epic container's slices into its epic

When `/ptp:full` or `/ptp:full-plan` is given a bare epic container id, the `prompt.md` check SHALL read and write inside the container.  The command SHALL then invoke `ptp:plan-multiple` with the container id.

The slice set SHALL be the story ids that `ptp:plan-multiple` reports.  The container SHALL NOT be plan-reviewed, applied, or handed to the apply phase.

For a legacy story id holding `prompt.md`, the check SHALL behave as before.

#### Scenario: A prompt-only container is planned as an epic

- **WHEN** `/ptp:full 0091_00_add-export` is invoked and the container holds only `prompt.md`
- **THEN** `0091_00_add-export/brainstorm.md` is materialized from it, `ptp:plan-multiple 0091_00_add-export` plans `0091_01_*` onward, and only those story ids are plan-reviewed and applied
