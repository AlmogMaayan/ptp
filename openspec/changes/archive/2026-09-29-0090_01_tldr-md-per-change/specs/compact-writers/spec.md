## REMOVED Requirements

### Requirement: /ptp:plan emits the compact artifact set and never creates TLDR.md

**Reason**: `/ptp:plan` now writes `tldr.md`.

**Migration**: See the added requirement "/ptp:plan emits the compact artifact set including tldr.md", which keeps the other rules.

## ADDED Requirements

### Requirement: /ptp:plan emits the compact artifact set including tldr.md

`commands/plan.md` SHALL write each artifact in the compact artifact contract's shapes without
restating them, and SHALL keep OpenSpec's `## Why` and `## What Changes` headers verbatim. Step 3 SHALL
write `tldr.md` right after `proposal.md`, derived from it. A re-plan SHALL rewrite an existing
`tldr.md` or `TLDR.md` in place. `tldr.md` SHALL be an input to no other artifact and SHALL NOT be
written into an epic container. `commands/plan.md` SHALL point at `commands/effort.md` as the effort
rubric's only owner, with no copy. An empty `proposal.md` section SHALL be omitted, never filled with
"None".

#### Scenario: A newly planned story has a tldr.md

- **WHEN** `/ptp:plan` completes for a story
- **THEN** its folder holds `tldr.md` agreeing with `proposal.md`, and its epic container holds none

#### Scenario: A legacy TLDR.md is rewritten in place

- **WHEN** `/ptp:plan` re-plans a folder holding `TLDR.md`
- **THEN** that file is rewritten to match the current `proposal.md`, and no second summary file appears

## MODIFIED Requirements

### Requirement: design.md is written only for non-obvious content and stale copies are removed

`commands/plan.md` SHALL make `openspec/changes/<id>/design.md` **conditional**. It SHALL be created only
when the change carries at least one **non-obvious decision, invariant, interface, or failure/migration
behavior** that no other artifact owns. A mechanical change SHALL receive no `design.md`.

When `/ptp:plan` writes artifacts into a change folder that already contains a `design.md` and that
condition no longer holds, the writer SHALL delete the file. When the condition does hold, the writer SHALL
rewrite the file in place to current truth rather than appending to it.

#### Scenario: A mechanical change gets no design.md

- **WHEN** `/ptp:plan` plans a change whose every decision is obvious from the proposal, the spec deltas, and
  the tasks
- **THEN** no `design.md` is written, and `npx -y openspec validate <id> --strict` still passes

#### Scenario: A change with a non-obvious invariant gets a design.md

- **WHEN** a change turns on an ordering invariant that no requirement or task states on its own
- **THEN** `design.md` is written and records that invariant, and it contains no restatement of the proposal
  and no copy of the task list

#### Scenario: A stale design.md is deleted on re-plan

- **WHEN** `/ptp:plan` re-plans a change whose folder holds a `design.md` from an earlier direction, and the
  new plan has no non-obvious decision, invariant, interface, or failure/migration behavior left
- **THEN** the writer deletes `design.md` rather than leaving the superseded file in place
