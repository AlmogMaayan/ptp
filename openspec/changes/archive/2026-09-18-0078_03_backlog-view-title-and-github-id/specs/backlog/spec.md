# backlog Specification

## MODIFIED Requirements

### Requirement: `/ptp:backlog` renders a read-only view of the backlog store

The system SHALL provide a `/ptp:backlog` command that renders the backlog and computes nothing beyond
what the `ptp-backlog` skill defines.

The command SHALL be strictly read-only: it SHALL NOT create, modify, or delete any file; it SHALL NOT
create, modify, or delete anything in the backlog store; it SHALL run no git command, SHALL run no
`openspec validate`, and SHALL run no branch guard, in the same exemption `/ptp:status` and
`/ptp:version` hold. It SHALL NOT be wrapped in a `ptp-run-at-model` main run.

The command SHALL accept **no argument and no change selector**. An argument SHALL be reported as
unsupported in a single diagnostic line preceding the header; the view rendered below that line SHALL be
identical to the no-argument rendering, and nothing SHALL be written.

When the backlog carries no **fatal** problem, its output SHALL contain these sections: a **header**
identifying the resolved store, the `version`, and the entry count; an **entries** table in canonical
ascending-numeric-id order carrying each entry's id, title, status, its `changeEpics` links counted by
`attribution`, and a flags cell; a **ready set** section; an **attention** section; a **validation**
section listing one row per problem or an explicit statement that no problems were found; and a
**recommendation** line naming the next ptp command.

The entries table SHALL carry **no** `dependsOn` cell and **no** unsatisfied-blockers cell, and SHALL NOT
render an empty or placeholder cell in their place, a column implying a dependency notion the backlog no
longer has being worse than its absence.

**Each rendered entry SHALL surface its ticket `title` and its board item node `id`.** The `id` cell is
the entry's board item node id — the value `/ptp:backlog-edit` takes as a selector — and it SHALL be
labeled as the entry's GitHub board node id. The view SHALL NOT present that node id as
a human GitHub issue or pull-request number: a human issue/PR number or URL is not part of the entry
model and is not produced by the read path, so the view SHALL NOT display or imply one. The **ready set**
section SHALL carry each ready entry's `title` and that same board item node `id`, so a user can copy the
selector from the ready set without cross-referencing the entries table.

When a **fatal** problem is present, the view SHALL instead render the header, the validation section
naming that problem, and the recommendation line **only**. In that header the store's identity SHALL
always be shown, and any value that is uncomputable under the problem SHALL be rendered as `unavailable`
rather than guessed. It SHALL still write nothing.

The store identity SHALL be the only store-dependent part of the header, and this clause SHALL NOT close
the header: another capability MAY specify an additional header line, which is governed by that
capability.

The attention section SHALL surface every entry holding a `folder-diff-unconfirmed` `changeEpics` id and
every entry holding an undispositioned `attributionWarnings` prefix, and SHALL distinguish all three
`attribution` values, so a provisional or human-vouched link is never presented as an authoritative one.

#### Scenario: The view rejects an argument without changing its output

- **WHEN** `/ptp:backlog BK-0003` is invoked
- **THEN** the argument is reported as unsupported, the full backlog view is rendered unchanged, and
  nothing is written

#### Scenario: The entries table has no dependency columns

- **WHEN** the entries table is rendered for a backlog holding several entries
- **THEN** each row carries id, title, status, `changeEpics` counted by attribution, and flags, and no
  cell names a dependency or an unsatisfied blocker

#### Scenario: The view surfaces provisional change-epic links

- **WHEN** an entry holds a `changeEpics` element whose `attribution` is `folder-diff-unconfirmed`
- **THEN** the attention section names that entry and that link as provisional, distinctly from links
  attributed `terminal-report` or `user-confirmed-reconciliation`

#### Scenario: Each entry shows its title and board node id

- **WHEN** the entries table and the ready set are rendered for a backlog holding entries
- **THEN** each entry shows its `title` and its board item node `id`, the ready-set rows carry the same
  `title` and `id`, the `id` is labeled as the GitHub board node id usable as a `/ptp:backlog-edit`
  selector, and no cell presents it as a human GitHub issue/PR number or displays an
  issue/PR number or URL
