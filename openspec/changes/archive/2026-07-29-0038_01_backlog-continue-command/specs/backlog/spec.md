# backlog Specification (delta)

This delta MODIFIES the existing `### Requirement: The backlog status transition table is enforced
on every edit` requirement (landed by `0036_03_backlog-edit-and-recovery`) to add one new row (row 8,
`blocked` → `done`) and to state, from `/ptp:backlog-edit`'s own point of view, that row 8 grants it
no new capability — `blocked` → `done` stays refused there in every case. The requirement's header
and its existing scope (what `/ptp:backlog-edit` itself permits and refuses) are preserved verbatim;
nothing outside that scope is restated here. No other part of the `backlog` capability changes.

## MODIFIED Requirements

### Requirement: The backlog status transition table is enforced on every edit

`/ptp:backlog-edit` SHALL permit only the user-performed rows of the status transition table:
`in-progress` → `blocked` | `pending` via the recovery gate, `blocked` → `pending`, any →
`cancelled`, and `cancelled` → `pending`.

It SHALL refuse every runner-only row — `pending` → `in-progress`, `in-progress` → `done`, and
`in-progress` → `blocked` other than as a recovery disposition — naming the row and its performer.
It SHALL refuse every transition absent from the table, including `done` → `pending`, `done` →
`in-progress`, `cancelled` → `done`, `cancelled` → `blocked`, and `pending` → `done`.

The table now additionally contains row 8, `blocked` → `done`, performed only by
`/ptp:backlog-continue` and only as the direct, same-invocation result of that command's own
bare-flow `/ptp:review-full` → `/ptp:archive` sequence converging for every change-epic prefix
recorded in the entry's `changeEpics`. Row 8 grants `/ptp:backlog-edit` **no new capability**:
`/ptp:backlog-edit` SHALL continue to refuse `blocked` → `done` unconditionally in every case, since
it has no review-full/archive machinery of its own capable of satisfying row 8's condition — it can
never be the performer of that row. `/ptp:backlog-edit` SHALL therefore keep `blocked` → `done` in
its own refusal enumeration above, naming it as row 8 (owned by `/ptp:backlog-continue`) rather than
as a transition absent from the table.

`done` → `cancelled` SHALL be permitted and unconditional: the table's "any → `cancelled`" row names
`blocked` and stale `in-progress` as its only gated sources.

A requested status write that would leave the status unchanged SHALL be refused as a no-op rather
than reported as success.

#### Scenario: A runner-only transition is refused

- **WHEN** an edit requests `pending` → `in-progress` or `in-progress` → `done`
- **THEN** the command refuses, naming the transition table row and stating that `/ptp:backlog-run`
  performs it

#### Scenario: Transition legality is checked before the recovery gate

- **WHEN** an edit asks to mark a **stale** `in-progress` entry `done`
- **THEN** the refusal names the illegal transition and the never-`done` rule, and does **not**
  instead print the availability table, because no disposition could satisfy the request

#### Scenario: A transition absent from the table is refused

- **WHEN** an edit requests `done` → `pending`
- **THEN** the command refuses, because no such row exists

#### Scenario: `/ptp:backlog-edit` still refuses `blocked → done` after row 8 lands

- **WHEN** a user instructs `/ptp:backlog-edit <id>` to set a `blocked` entry's status to `done`,
  even after `/ptp:backlog-continue` (row 8) exists
- **THEN** the command refuses, naming the transition as row 8, owned exclusively by
  `/ptp:backlog-continue` — `/ptp:backlog-edit` itself can never satisfy row 8's condition and grants
  itself no new capability from its addition
